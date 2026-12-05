import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { Shipment, Tenant } from '../data/supplyChainData';

export const SCOPES = ['https://www.googleapis.com/auth/gmail.send'];

// Reuse existing Firebase app if already initialized
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({
  prompt: 'select_account',
});

// In-memory only OAuth access token cache (never stored in localStorage/sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;
let cachedUser: User | null = null;

export const initGmailAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      cachedUser = user;
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedUser = null;
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleSignInForGmail = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Impossible d'obtenir le jeton d'accès Gmail. Veuillez réessayer.");
    }
    cachedAccessToken = credential.accessToken;
    cachedUser = result.user;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getGmailAccessToken = (): string | null => cachedAccessToken;

export const getGmailUser = (): User | null => cachedUser;

export const clearGmailToken = () => {
  cachedAccessToken = null;
};

export const logoutGmail = async (): Promise<void> => {
  await auth.signOut();
  cachedAccessToken = null;
  cachedUser = null;
};

// RFC 2047 UTF-8 Base64 encoding for email headers (supports French accents cleanly)
function encodeHeaderUtf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return `=?UTF-8?B?${btoa(binary)}?=`;
}

// Base64URL encoding for Gmail API raw MIME message
function base64UrlEncodeUtf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface GmailSendParams {
  to: string;
  cc?: string[];
  subject: string;
  htmlBody: string;
  accessToken?: string | null;
}

export interface GmailSendResult {
  id: string;
  threadId?: string;
}

export const sendRealGmailEmail = async ({
  to,
  cc = [],
  subject,
  htmlBody,
  accessToken,
}: GmailSendParams): Promise<GmailSendResult> => {
  const token = accessToken || cachedAccessToken;
  if (!token) {
    throw new Error('AUTH_REQUIRED');
  }

  const sanitizedTo = to.trim();
  if (!sanitizedTo || !sanitizedTo.includes('@')) {
    throw new Error('Adresse e-mail destinataire invalide.');
  }

  const cleanCc = cc.map((e) => e.trim()).filter((e) => e && e.includes('@') && e !== sanitizedTo);

  const headers: string[] = [
    `To: ${sanitizedTo}`,
    ...(cleanCc.length > 0 ? [`Cc: ${cleanCc.join(', ')}`] : []),
    `Subject: ${encodeHeaderUtf8(subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
  ];

  // Encode HTML body as standard base64 wrapped at 76 chars per RFC 2045
  const bodyBytes = new TextEncoder().encode(htmlBody);
  let bodyBinary = '';
  bodyBytes.forEach((b) => {
    bodyBinary += String.fromCharCode(b);
  });
  const base64Body = btoa(bodyBinary).replace(/.{1,76}/g, '$&\r\n');

  const rawMime = `${headers.join('\r\n')}\r\n\r\n${base64Body}`;
  const raw = base64UrlEncodeUtf8(rawMime);

  const response = await fetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    }
  );

  if (response.status === 401 || response.status === 403) {
    cachedAccessToken = null;
    throw new Error('AUTH_EXPIRED');
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Erreur Gmail API (${response.status}) : ${errText || 'Échec de l’envoi'}`);
  }

  const data = await response.json();
  return { id: data.id, threadId: data.threadId };
};

export interface EmailDraftPayload {
  tenantId: string;
  to: string;
  cc: string[];
  subject: string;
  alertType: string;
  shipmentId: string;
  summaryText: string;
  htmlBody: string;
}

export function buildShipmentAlertEmailDraft(params: {
  tenant: Tenant;
  shipment?: Shipment | null;
  to: string;
  cc?: string[];
  customSubject?: string;
  customMessage?: string;
  alertType?: string;
}): EmailDraftPayload {
  const { tenant, shipment, to, cc = [], customSubject, customMessage, alertType } = params;
  const resolvedAlertType =
    alertType ||
    (shipment?.alertSeverity === 'critical'
      ? `Retard Critique (+${shipment.delayHours}h)`
      : shipment?.delayHours
      ? `Avertissement Retard (+${shipment.delayHours}h)`
      : 'Notification Opérationnelle');

  const subject =
    customSubject?.trim() ||
    `[ATLAS ALERTE] ${resolvedAlertType} — Expédition ${shipment?.id || 'Suivi'} (${tenant.name})`;

  const timestamp = new Date().toLocaleString('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const reasonBlock = shipment?.alertReason || customMessage || 'Notification de suivi logistique déclenchée depuis la tour de contrôle ATLAS.';
  const contingency = shipment?.contingencyPlans?.[0];

  const htmlBody = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:24px;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
    <div style="background:#0f172a;color:#ffffff;padding:20px 24px;">
      <div style="font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#38bdf8;font-weight:700;">ATLAS · Tour de Contrôle Supply Chain</div>
      <h1 style="margin:6px 0 0 0;font-size:18px;line-height:1.35;color:#ffffff;">${escapeHtml(subject)}</h1>
      <div style="margin-top:6px;font-size:12px;color:#94a3b8;">Compte : ${escapeHtml(tenant.name)} · Émis le ${escapeHtml(timestamp)}</div>
    </div>

    <div style="padding:24px;">
      <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:14px 16px;margin-bottom:18px;">
        <div style="font-size:13px;font-weight:700;color:#991b1b;">${escapeHtml(resolvedAlertType)}</div>
        <div style="font-size:13px;color:#7f1d1d;margin-top:4px;line-height:1.5;">${escapeHtml(reasonBlock)}</div>
      </div>

      ${
        customMessage && shipment?.alertReason
          ? `<p style="font-size:14px;line-height:1.6;color:#334155;margin:0 0 16px 0;"><strong>Note opérateur :</strong> ${escapeHtml(customMessage)}</p>`
          : ''
      }

      ${
        shipment
          ? `
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin-bottom:18px;">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#0284c7;margin-bottom:10px;">Détails & Jalons de l’expédition ${escapeHtml(shipment.id)}</div>
        <table style="width:100%;border-collapse:collapse;font-size:13px;color:#1e293b;">
          <tr><td style="padding:5px 0;color:#64748b;width:42%;">Référence client</td><td style="padding:5px 0;font-weight:600;">${escapeHtml(shipment.referenceClient)}</td></tr>
          <tr><td style="padding:5px 0;color:#64748b;">Transporteur</td><td style="padding:5px 0;font-weight:600;">${escapeHtml(shipment.carrier.name)}${shipment.carrier.vesselOrFlight ? ` (${escapeHtml(shipment.carrier.vesselOrFlight)})` : ''}</td></tr>
          <tr><td style="padding:5px 0;color:#64748b;">Origine</td><td style="padding:5px 0;">${escapeHtml(shipment.origin.name)}, ${escapeHtml(shipment.origin.country)}</td></tr>
          <tr><td style="padding:5px 0;color:#64748b;">Destination</td><td style="padding:5px 0;">${escapeHtml(shipment.destination.name)}, ${escapeHtml(shipment.destination.country)}</td></tr>
          <tr><td style="padding:5px 0;color:#64748b;">Statut actuel</td><td style="padding:5px 0;font-weight:600;">${escapeHtml(shipment.statusLabel)}</td></tr>
          <tr><td style="padding:5px 0;color:#64748b;">Position actuelle</td><td style="padding:5px 0;">${escapeHtml(shipment.currentLocation.name)}</td></tr>
          ${
            shipment.gpsTelematics
              ? `<tr><td style="padding:5px 0;color:#64748b;">Coordonnées GPS</td><td style="padding:5px 0;font-family:monospace;">${escapeHtml(shipment.gpsTelematics.dmsFormat)} (${escapeHtml(shipment.gpsTelematics.speed)})</td></tr>`
              : ''
          }
          <tr><td style="padding:5px 0;color:#64748b;">ETA estimée</td><td style="padding:5px 0;font-weight:600;">${escapeHtml(shipment.estimatedEta)}${shipment.delayHours > 0 ? ` (+${shipment.delayHours}h)` : ''}</td></tr>
        </table>
      </div>
      `
          : ''
      }

      ${
        contingency
          ? `
      <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:14px 16px;margin-bottom:18px;">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#047857;">Plan de contournement proposé</div>
        <div style="font-size:13px;font-weight:600;color:#065f46;margin-top:4px;">${escapeHtml(contingency.title)}</div>
        <div style="font-size:13px;color:#064e3b;margin-top:4px;">${escapeHtml(contingency.description)} — <strong>${escapeHtml(contingency.impact)}</strong></div>
      </div>
      `
          : ''
      }

      <p style="font-size:12px;color:#64748b;margin:18px 0 0 0;border-top:1px solid #e2e8f0;padding-top:12px;">
        Message envoyé directement depuis votre logiciel <strong>ATLAS Supply Chain Control</strong> vers votre boîte de réception (${escapeHtml(to)}).
      </p>
    </div>
  </div>
</body>
</html>`.trim();

  return {
    tenantId: tenant.id,
    to,
    cc,
    subject,
    alertType: resolvedAlertType,
    shipmentId: shipment?.id || 'ATLAS-NOTIF',
    summaryText: shipment
      ? `${shipment.id} · ${shipment.origin.name} → ${shipment.destination.name} · ${resolvedAlertType}`
      : reasonBlock,
    htmlBody,
  };
}

export function buildOrderConfirmationEmailDraft(params: {
  tenant: Tenant;
  shipment: Shipment;
  to: string;
  launchedBy: string;
}): EmailDraftPayload {
  const { tenant, shipment, to, launchedBy } = params;
  const subject = `[ATLAS CONFIRMATION] Nouvel ordre de transport ${shipment.id} (${shipment.referenceClient})`;
  return buildShipmentAlertEmailDraft({
    tenant,
    shipment,
    to,
    customSubject: subject,
    alertType: 'Confirmation Nouvel Ordre',
    customMessage: `Votre ordre de transport ${shipment.id} a été créé par ${launchedBy} pour le compte ${tenant.name}.`,
  });
}

export function buildRerouteNotificationEmailDraft(params: {
  tenant: Tenant;
  shipment: Shipment;
  to: string;
}): EmailDraftPayload {
  const { tenant, shipment, to } = params;
  const reroute = shipment.activeAiReroute;
  const subject = `[ATLAS TRAJET IA] Nouvel itinéraire validé pour ${shipment.id}`;
  const customMessage = reroute
    ? `Itinéraire recalculé : ${reroute.summary}. Nouvelle ETA : ${reroute.newEta}. ${reroute.aiRationale}`
    : `L’itinéraire du conteneur ${shipment.id} a été mis à jour dans votre tour de contrôle.`;

  return buildShipmentAlertEmailDraft({
    tenant,
    shipment,
    to,
    customSubject: subject,
    alertType: 'Modification Itinéraire IA',
    customMessage,
  });
}
