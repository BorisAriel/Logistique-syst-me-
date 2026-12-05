import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Send,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  EmailDraftPayload,
  sendRealGmailEmail,
} from '../services/gmailService';
import { GoogleSignInButton } from './GoogleSignInButton';
import { DispatchedAlertEmail } from '../data/supplyChainData';

interface EmailConfirmModalProps {
  draft: EmailDraftPayload | null;
  gmailUser: User | null;
  gmailToken: string | null;
  isSigningIn: boolean;
  onSignInGmail: () => Promise<{ user: User; accessToken: string } | null>;
  onClose: () => void;
  onEmailSent: (record: DispatchedAlertEmail) => void;
}

export const EmailConfirmModal: React.FC<EmailConfirmModalProps> = ({
  draft,
  gmailUser,
  gmailToken,
  isSigningIn,
  onSignInGmail,
  onClose,
  onEmailSent,
}) => {
  const [recipientEmail, setRecipientEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentInfo, setSentInfo] = useState<{ gmailId: string; to: string } | null>(null);

  useEffect(() => {
    if (draft) {
      // Always default to the user's own connected Gmail inbox when available
      setRecipientEmail(gmailUser?.email || draft.to);
      setSubject(draft.subject);
      setErrorMsg(null);
      setSentInfo(null);
    }
  }, [draft, gmailUser?.email]);

  if (!draft) return null;

  const isConnected = Boolean(gmailUser && gmailToken);

  const handleConfirmSend = async () => {
    setErrorMsg(null);
    setIsSending(true);
    try {
      let activeToken = gmailToken;
      let activeEmail = recipientEmail.trim();

      if (!activeToken) {
        const authRes = await onSignInGmail();
        if (!authRes) {
          setErrorMsg('Connexion Google requise pour envoyer cet e-mail dans votre boîte de réception.');
          setIsSending(false);
          return;
        }
        activeToken = authRes.accessToken;
        if (!activeEmail && authRes.user.email) {
          activeEmail = authRes.user.email;
          setRecipientEmail(activeEmail);
        }
      }

      const result = await sendRealGmailEmail({
        to: activeEmail,
        cc: draft.cc,
        subject: subject.trim() || draft.subject,
        htmlBody: draft.htmlBody,
        accessToken: activeToken,
      });

      // Record delivery in backend audit log
      let recorded: DispatchedAlertEmail = {
        id: `gmail-${Date.now()}`,
        timestamp: new Date().toLocaleString('fr-FR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        recipient: activeEmail,
        shipmentId: draft.shipmentId,
        alertType: draft.alertType,
        subject: subject.trim() || draft.subject,
        status: 'delivered',
        deliveryChannel: 'gmail_live',
        gmailMessageId: result.id,
      };

      try {
        const logRes = await fetch(`/api/alerts/${draft.tenantId}/test-send`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipientEmail: activeEmail,
            shipmentId: draft.shipmentId,
            alertType: draft.alertType,
            subject: subject.trim() || draft.subject,
            deliveryChannel: 'gmail_live',
            gmailMessageId: result.id,
          }),
        });
        if (logRes.ok) {
          const data = await logRes.json();
          if (data.dispatchedEmail) recorded = data.dispatchedEmail;
        }
      } catch {
        // Keep local record if backend log call fails
      }

      setSentInfo({ gmailId: result.id, to: activeEmail });
      onEmailSent(recorded);
    } catch (err: any) {
      if (err?.message === 'AUTH_REQUIRED' || err?.message === 'AUTH_EXPIRED') {
        setErrorMsg('Votre session Gmail a expiré. Cliquez sur « Sign in with Google » pour vous reconnecter.');
      } else {
        setErrorMsg(err?.message || "Une erreur est survenue lors de l'envoi via Gmail.");
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Confirmer l’envoi dans votre boîte mail
              </h3>
              <p className="text-xs text-slate-400">
                Vérifiez les informations avant expédition réelle via Gmail
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs">
          {sentInfo ? (
            <div className="p-4 rounded-xl bg-emerald-950/50 border border-emerald-500/40 space-y-2">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>E-mail envoyé dans votre boîte mail !</span>
              </div>
              <p className="text-slate-200 leading-relaxed">
                L’alerte a bien été expédiée via Gmail vers{' '}
                <strong className="font-mono text-white">{sentInfo.to}</strong>. Vous pouvez dès maintenant consulter votre boîte de réception.
              </p>
              <p className="text-[11px] text-slate-400 font-mono">
                Référence Gmail : {sentInfo.gmailId}
              </p>
            </div>
          ) : (
            <>
              {/* Connection check */}
              {!isConnected ? (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-semibold text-white">
                        Connectez votre compte Gmail pour recevoir l’e-mail
                      </p>
                      <p className="text-slate-400 leading-relaxed">
                        Pour que les alertes et notifications arrivent directement dans votre propre boîte de réception, connectez-vous avec votre compte Google.
                      </p>
                    </div>
                  </div>
                  <GoogleSignInButton
                    onClick={() => {
                      onSignInGmail();
                    }}
                    loading={isSigningIn}
                    label="Sign in with Google"
                    className="w-full"
                  />
                </div>
              ) : (
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      Compte Gmail connecté :{' '}
                      <strong className="font-mono text-white">{gmailUser?.email}</strong>
                    </span>
                  </div>
                </div>
              )}

              {/* Editable Recipient & Subject */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Boîte mail destinataire (À)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="email"
                      value={recipientEmail}
                      onChange={(e) => setRecipientEmail(e.target.value)}
                      placeholder="votre-email@gmail.com"
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                    />
                    {gmailUser?.email && recipientEmail !== gmailUser.email && (
                      <button
                        type="button"
                        onClick={() => setRecipientEmail(gmailUser.email || '')}
                        className="px-2.5 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0"
                      >
                        Ma boîte mail
                      </button>
                    )}
                  </div>
                </div>

                {draft.cc.length > 0 && (
                  <div className="text-[11px] text-slate-400">
                    Copie (Cc) : <span className="font-mono text-slate-300">{draft.cc.join(', ')}</span>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Objet de l’e-mail
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="text-[11px] text-slate-400">
                    Type : <strong className="text-amber-300">{draft.alertType}</strong> · Expédition :{' '}
                    <strong className="font-mono text-white">{draft.shipmentId}</strong>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{draft.summaryText}</p>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/40 text-red-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-end gap-2">
          {sentInfo ? (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition"
            >
              Fermer
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={isSending}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium transition disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmSend}
                disabled={isSending || !isConnected || !recipientEmail.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-lg text-xs font-semibold transition flex items-center gap-2 whitespace-nowrap"
              >
                {isSending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>{isSending ? 'Envoi en cours...' : 'Confirmer et envoyer par Gmail'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
