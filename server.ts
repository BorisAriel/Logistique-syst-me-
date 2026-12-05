import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import {
  TENANTS,
  INITIAL_SHIPMENTS,
  Shipment,
  Tenant,
  AlertNotificationSettings,
  DispatchedAlertEmail,
  DEFAULT_ALERT_SETTINGS,
  INITIAL_DISPATCHED_EMAILS,
  CURRENT_USER_PROFILE,
  UserProfile,
  INITIAL_COMMISSIONNAIRES,
  INITIAL_COMMISSIONNAIRE_MESSAGES,
  Commissionnaire,
  CommissionnaireMessage,
  AiRouteWaypoint,
  AiRouteModification,
  WhatsAppMessage,
} from './src/data/supplyChainData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// In-memory state of shipments (can be modified when contingency plans are approved or orders launched)
let shipmentsStore: Shipment[] = JSON.parse(JSON.stringify(INITIAL_SHIPMENTS));

// In-memory state of user profile (Ariel Ahomadegbe)
let userProfileStore: UserProfile = JSON.parse(JSON.stringify(CURRENT_USER_PROFILE));

// In-memory state of alert notification settings per tenant
let alertSettingsStore: Record<string, AlertNotificationSettings> = JSON.parse(
  JSON.stringify(DEFAULT_ALERT_SETTINGS)
);

// In-memory state of dispatched email alerts log
let dispatchedEmailsStore: DispatchedAlertEmail[] = JSON.parse(
  JSON.stringify(INITIAL_DISPATCHED_EMAILS)
);

// In-memory state of commissionnaires and messaging threads
let commissionnairesStore: Commissionnaire[] = JSON.parse(
  JSON.stringify(INITIAL_COMMISSIONNAIRES)
);
let commissionnaireMessagesStore: Record<string, CommissionnaireMessage[]> = JSON.parse(
  JSON.stringify(INITIAL_COMMISSIONNAIRE_MESSAGES)
);

// In-memory state of interactive WhatsApp messages per tenant
let whatsappMessagesStore: Record<string, WhatsAppMessage[]> = {};

function getOrInitWhatsAppThread(tenantId: string): WhatsAppMessage[] {
  if (!whatsappMessagesStore[tenantId]) {
    const tenant = TENANTS.find((t) => t.id === tenantId) || TENANTS[0];
    const tenantShipments = shipmentsStore.filter((s) => s.tenantId === tenant.id);
    const alertCount = tenantShipments.filter((s) => s.delayHours > 0).length;
    whatsappMessagesStore[tenantId] = [
      {
        id: `wa-welcome-${tenantId}`,
        sender: 'contact',
        senderName: 'Desk WhatsApp ATLAS (+229 01 96 41 18 01)',
        phoneNumber: '+229 01 96 41 18 01',
        content: `Bonjour ${userProfileStore.fullName.split(' ')[0]} 👋\nLigne WhatsApp interactive activée pour **${tenant.name}**.\n${alertCount > 0 ? `⚠️ ${alertCount} expédition(s) avec alerte en cours.` : '✅ Tous vos corridors sont nominaux.'} Posez votre question ou envoyez une consigne ici pour recevoir une réponse directe.`,
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        status: 'read',
      },
    ];
  }
  return whatsappMessagesStore[tenantId];
}

// Gemini SDK initialization
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Helper to get active tenant and its shipments
function getTenantContext(tenantId: string) {
  const tenant = TENANTS.find((t) => t.id === tenantId) || TENANTS[0];
  const tenantShipments = shipmentsStore.filter((s) => s.tenantId === tenant.id);
  const otherShipmentIds = shipmentsStore
    .filter((s) => s.tenantId !== tenant.id)
    .map((s) => s.id);
  return { tenant, tenantShipments, otherShipmentIds };
}

// ----------------- API ROUTES -----------------

// Get all tenants (for tenant switcher)
app.get('/api/tenants', (_req: Request, res: Response) => {
  res.json({ tenants: TENANTS });
});

// Get shipments for the active tenant
app.get('/api/shipments', (req: Request, res: Response) => {
  const tenantId = (req.query.tenantId as string) || TENANTS[0].id;
  const filtered = shipmentsStore.filter((s) => s.tenantId === tenantId);
  res.json({ shipments: filtered });
});

// Get single shipment
app.get('/api/shipments/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const tenantId = req.query.tenantId as string;
  const shipment = shipmentsStore.find((s) => s.id === id);

  if (!shipment) {
    return res.status(404).json({ error: 'Expédition introuvable.' });
  }

  // Multi-tenant check
  if (tenantId && shipment.tenantId !== tenantId) {
    return res.status(403).json({
      error: 'Accès non autorisé : cette expédition n’appartient pas à votre compte locataire actif.',
    });
  }

  res.json({ shipment });
});

// Approve a contingency plan
app.post('/api/actions/contingency', (req: Request, res: Response) => {
  const { shipmentId, planId, tenantId } = req.body;
  const shipment = shipmentsStore.find((s) => s.id === shipmentId);

  if (!shipment) {
    return res.status(404).json({ error: 'Expédition introuvable.' });
  }

  if (tenantId && shipment.tenantId !== tenantId) {
    return res.status(403).json({ error: 'Accès refusé (isolation multi-locataires).' });
  }

  const plan = shipment.contingencyPlans?.find((p) => p.id === planId);
  if (!plan) {
    return res.status(404).json({ error: 'Plan de contournement introuvable.' });
  }

  plan.status = 'approved';
  // If air reroute plan, reduce delay
  if (plan.actionType === 'reroute') {
    shipment.delayHours = Math.max(0, shipment.delayHours - 28);
    shipment.statusLabel = 'Plan de contournement engagé (Vol charter TK-Cargo)';
    shipment.estimatedEta = '15 Octobre 2026 14:00 (Rattrapage -28h)';
  } else if (plan.actionType === 'customs_fast_track') {
    shipment.statusLabel = 'Procédure douanière accélérée (DEL activée)';
  }

  res.json({
    success: true,
    message: `Plan "${plan.title}" activé avec succès.`,
    shipment,
  });
});

// Trigger a real-time GPS Ping from satellite transponder
app.post('/api/shipments/:id/gps-ping', (req: Request, res: Response) => {
  const { id } = req.params;
  const tenantId = req.body.tenantId;
  const shipment = shipmentsStore.find((s) => s.id === id);

  if (!shipment) {
    return res.status(404).json({ error: 'Expédition introuvable.' });
  }

  if (tenantId && shipment.tenantId !== tenantId) {
    return res.status(403).json({ error: 'Accès refusé (isolation multi-locataires).' });
  }

  if (shipment.gpsTelematics) {
    // Simulate slight position drift along course
    const driftLat = (Math.random() - 0.5) * 0.04;
    const driftLng = (Math.random() - 0.5) * 0.04;
    shipment.gpsTelematics.latitude = parseFloat((shipment.gpsTelematics.latitude + driftLat).toFixed(4));
    shipment.gpsTelematics.longitude = parseFloat((shipment.gpsTelematics.longitude + driftLng).toFixed(4));
    shipment.currentLocation.coordinates = [
      shipment.gpsTelematics.latitude,
      shipment.gpsTelematics.longitude,
    ];
    shipment.gpsTelematics.lastPingTime = `${new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })} UTC (À l'instant)`;
    shipment.gpsTelematics.accuracyMeters = parseFloat((1.2 + Math.random() * 0.8).toFixed(1));
    shipment.gpsTelematics.signalStrength = Math.min(100, Math.max(90, shipment.gpsTelematics.signalStrength + Math.floor(Math.random() * 5 - 2)));
    shipment.currentLocation.updatedAt = 'À l’instant (Ping satellite validé)';
  }

  res.json({
    success: true,
    message: `Balise GPS ${shipment.gpsTelematics?.deviceId || id} synchronisée avec succès.`,
    telematics: shipment.gpsTelematics,
    currentLocation: shipment.currentLocation,
  });
});

// Reset simulation data
app.post('/api/shipments/reset', (_req: Request, res: Response) => {
  shipmentsStore = JSON.parse(JSON.stringify(INITIAL_SHIPMENTS));
  res.json({ success: true, message: 'Données réinitialisées.' });
});

// GET Alert settings for a tenant
app.get('/api/alerts/:tenantId', (req: Request, res: Response) => {
  const { tenantId } = req.params;
  const settings = alertSettingsStore[tenantId] || DEFAULT_ALERT_SETTINGS['acme-tech'];
  const tenantShipmentIds = shipmentsStore
    .filter((s) => s.tenantId === tenantId)
    .map((s) => s.id);
  const dispatched = dispatchedEmailsStore.filter(
    (d) =>
      tenantShipmentIds.includes(d.shipmentId) ||
      d.shipmentId === 'ATLAS-NOTIF' ||
      d.id.includes(`-${tenantId}-`)
  );

  res.json({ settings, dispatchedEmails: dispatched });
});

// UPDATE Alert settings for a tenant
app.post('/api/alerts/:tenantId', (req: Request, res: Response) => {
  const { tenantId } = req.params;
  const newSettings = req.body.settings;

  if (!newSettings) {
    return res.status(400).json({ error: 'Paramètres manquants.' });
  }

  alertSettingsStore[tenantId] = {
    ...DEFAULT_ALERT_SETTINGS[tenantId],
    ...newSettings,
  };

  res.json({
    success: true,
    message: 'Préférences de notifications par e-mail enregistrées.',
    settings: alertSettingsStore[tenantId],
  });
});

// RECORD / DISPATCH Alert Email (supports real Gmail deliveries recorded from client)
app.post('/api/alerts/:tenantId/test-send', (req: Request, res: Response) => {
  const { tenantId } = req.params;
  const {
    recipientEmail,
    shipmentId: targetId,
    alertType,
    subject,
    deliveryChannel,
    gmailMessageId,
  } = req.body;
  const tenant = TENANTS.find((t) => t.id === tenantId) || TENANTS[0];

  const tenantShipments = shipmentsStore.filter((s) => s.tenantId === tenantId);
  const targetShipment =
    (targetId && tenantShipments.find((s) => s.id === targetId)) ||
    tenantShipments.find((s) => s.alertSeverity === 'critical' || s.delayHours > 0) ||
    tenantShipments[0];

  const recipient =
    recipientEmail ||
    alertSettingsStore[tenantId]?.emailRecipient ||
    'arielahomadegbe@gmail.com';

  const newEmail: DispatchedAlertEmail = {
    id: `email-${tenantId}-${Date.now()}`,
    timestamp: `${new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })} à ${new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    })}`,
    recipient,
    shipmentId: targetId || targetShipment?.id || 'ATLAS-NOTIF',
    alertType:
      alertType ||
      (targetShipment?.alertSeverity === 'critical'
        ? 'Retard Critique'
        : 'Alerte Opérationnelle'),
    subject:
      subject ||
      `[ATLAS ALERTE SUPPLY CHAIN] Notification pour l'expédition ${targetShipment?.id || 'FRET'} (${tenant.name})`,
    status: 'delivered',
    deliveryChannel: deliveryChannel === 'gmail_live' ? 'gmail_live' : 'simulated',
    gmailMessageId: gmailMessageId || undefined,
  };

  dispatchedEmailsStore.unshift(newEmail);

  res.json({
    success: true,
    message:
      deliveryChannel === 'gmail_live'
        ? `E-mail envoyé via Gmail dans la boîte de réception ${recipient}.`
        : `E-mail de notification enregistré pour ${recipient}.`,
    dispatchedEmail: newEmail,
    targetShipment,
  });
});

// GET Current User Profile (Ariel Ahomadegbe)
app.get('/api/user/profile', (_req: Request, res: Response) => {
  res.json({ profile: userProfileStore });
});

// UPDATE User Profile
app.put('/api/user/profile', (req: Request, res: Response) => {
  const updatedProfile = req.body.profile;
  if (!updatedProfile) {
    return res.status(400).json({ error: 'Données de profil manquantes.' });
  }

  userProfileStore = {
    ...userProfileStore,
    ...updatedProfile,
  };

  res.json({
    success: true,
    message: 'Profil utilisateur mis à jour avec succès.',
    profile: userProfileStore,
  });
});

// LAUNCH / CREATE A NEW SHIPPING ORDER by User Profile
app.post('/api/orders/launch', (req: Request, res: Response) => {
  const {
    tenantId,
    referenceClient,
    mode,
    carrierName,
    origin,
    destination,
    cargoDetails,
    withGpsBeacon,
    launchedBy = userProfileStore.fullName,
    orderValueEur = 120000,
    estimatedEta,
  } = req.body;

  const targetTenant = TENANTS.find((t) => t.id === tenantId) || TENANTS[0];
  const suffix = targetTenant.id === 'acme-tech' ? 'FR' : targetTenant.id === 'pharmacare' ? 'CH' : 'SE';
  const newShipmentId = `ATL-${Math.floor(1000 + Math.random() * 9000)}-${suffix}`;

  const originCoords: [number, number] = origin?.coordinates || [22.576, 114.275];
  const destCoords: [number, number] = destination?.coordinates || [49.036, 2.078];

  const nowFormatted = `${new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })} à ${new Date().toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  })} UTC`;

  const calculatedEta =
    estimatedEta ||
    `${new Date(Date.now() + 15 * 86400000).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })} 14:00`;

  const newShipment: Shipment = {
    id: newShipmentId,
    tenantId: targetTenant.id,
    referenceClient: referenceClient || `PO-2026-EXP-${Math.floor(100 + Math.random() * 900)}`,
    mode: mode || 'sea',
    carrier: {
      name: carrierName || 'CMA CGM',
      vesselOrFlight: `${carrierName || 'CMA CGM'} Service Dédié`,
      bookingRef: `BKG-${Math.floor(100000 + Math.random() * 900000)}`,
    },
    origin: {
      name: origin?.name || 'Hub Départ',
      code: origin?.code || 'ORIG',
      country: origin?.country || 'Origine',
      departureDate: nowFormatted,
      coordinates: originCoords,
    },
    destination: {
      name: destination?.name || 'Hub Arrivée',
      code: destination?.code || 'DEST',
      country: destination?.country || 'Destination',
      coordinates: destCoords,
    },
    currentLocation: {
      name: `Quai de départ - ${origin?.name?.split('(')[0] || 'Hub'}`,
      coordinates: originCoords,
      updatedAt: 'À l’instant (Ordre lancé)',
    },
    status: 'loading',
    statusLabel: 'Prise en charge & Formalités de départ',
    initialEta: calculatedEta,
    estimatedEta: calculatedEta,
    delayHours: 0,
    alertSeverity: 'none',
    cargoDetails: {
      type: cargoDetails?.type || 'Fret Industriel Standard',
      quantity: cargoDetails?.quantity || '1x Conteneur High Cube',
      weightKg: cargoDetails?.weightKg || 12000,
      temperatureRange: cargoDetails?.temperatureRange || 'Ambiant',
      specialHandling: cargoDetails?.specialHandling || 'Standard',
    },
    launchedBy,
    orderCreatedAt: nowFormatted,
    orderValueEur,
    milestones: [
      {
        id: 'm1',
        label: 'Ordre validé & Prise en charge expéditeur',
        location: origin?.name || 'Hub Logistique Départ',
        timestamp: nowFormatted,
        completed: true,
        current: true,
        details: `Ordre de transport signé et validé par ${launchedBy} (${userProfileStore.title}).`,
      },
      {
        id: 'm2',
        label: 'Contrôle documentaire douanier & Chargement',
        location: origin?.name || 'Plateforme Fret',
        timestamp: 'Prévu sous 12h',
        completed: false,
      },
      {
        id: 'm3',
        label: 'Transit corridor international',
        location: 'En cours de route',
        timestamp: 'En attente',
        completed: false,
      },
      {
        id: 'm4',
        label: 'Arrivée terminal d’entrée & Dédouanement import',
        location: destination?.name || 'Hub Arrivée',
        timestamp: 'Prévu',
        completed: false,
      },
      {
        id: 'm5',
        label: 'Livraison finale & Émargement CMR',
        location: destination?.name || 'Destination finale',
        timestamp: calculatedEta,
        completed: false,
      },
    ],
    gpsTelematics: withGpsBeacon
      ? {
          deviceId: `SAT-GPS-${Math.floor(1000 + Math.random() * 9000)}`,
          deviceModel: 'Inmarsat / Dual GNSS Tracker v4 (IoT)',
          latitude: originCoords[0],
          longitude: originCoords[1],
          dmsFormat: `${originCoords[0].toFixed(2)}°N, ${originCoords[1].toFixed(2)}°E`,
          heading: 90,
          headingCardinal: 'E (090°)',
          speed: '0 kts (À quai)',
          signalStrength: 98,
          constellation: 'GPS + Galileo',
          batteryLevel: 100,
          lastPingTime: 'À l’instant (Initialisé)',
          geofenceStatus: 'Conforme au couloir',
          accuracyMeters: 1.5,
        }
      : undefined,
  };

  // Add to in-memory store at the beginning
  shipmentsStore.unshift(newShipment);

  // Increment user profile orders launched count
  userProfileStore.ordersLaunchedCount += 1;

  res.status(201).json({
    success: true,
    message: `Ordre de transport pour l'expédition ${newShipment.id} validé et lancé par ${launchedBy}.`,
    shipment: newShipment,
    userProfile: userProfileStore,
  });
});

// ==================== COMMISSIONNAIRES & LOGISTICS PARTNERS ENDPOINTS ====================

// GET all commissionnaires with active status and unread counts
app.get('/api/commissionnaires', (_req: Request, res: Response) => {
  res.json({
    commissionnaires: commissionnairesStore,
    totalUnread: commissionnairesStore.reduce((acc, c) => acc + (c.unreadCount || 0), 0),
  });
});

// GET messages for a specific commissionnaire
app.get('/api/commissionnaires/:id/messages', (req: Request, res: Response) => {
  const commId = req.params.id;
  const messages = commissionnaireMessagesStore[commId] || [];
  res.json({ commissionnaireId: commId, messages });
});

// MARK messages as read
app.put('/api/commissionnaires/:id/read', (req: Request, res: Response) => {
  const commId = req.params.id;
  const targetComm = commissionnairesStore.find((c) => c.id === commId);
  if (targetComm) {
    targetComm.unreadCount = 0;
  }
  res.json({ success: true, commissionnaireId: commId });
});

// POST a message to a commissionnaire (triggers instant AI/automated response)
app.post('/api/commissionnaires/messages', async (req: Request, res: Response) => {
  const { commissionnaireId, content, relatedShipmentId, attachments } = req.body;

  const targetComm = commissionnairesStore.find((c) => c.id === commissionnaireId);
  if (!targetComm) {
    return res.status(404).json({ error: 'Commissionnaire non trouvé.' });
  }

  const nowFormatted = `Aujourd'hui à ${new Date().toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  })} UTC`;

  const userMsg: CommissionnaireMessage = {
    id: `msg-${Date.now()}`,
    commissionnaireId,
    sender: 'user',
    senderName: userProfileStore.fullName,
    senderRole: userProfileStore.title,
    content,
    timestamp: nowFormatted,
    relatedShipmentId,
    attachments,
  };

  if (!commissionnaireMessagesStore[commissionnaireId]) {
    commissionnaireMessagesStore[commissionnaireId] = [];
  }
  commissionnaireMessagesStore[commissionnaireId].push(userMsg);
  targetComm.lastActivity = nowFormatted;

  // Generate intelligent response from Commissionnaire
  let replyContent = '';
  const shipmentContext = relatedShipmentId
    ? shipmentsStore.find((s) => s.id === relatedShipmentId)
    : null;

  // Try Gemini for hyper-realistic commissionnaire response if API key is present
  if (process.env.GEMINI_API_KEY) {
    try {
      const prompt = `Tu incarnes ${targetComm.contactPerson} (${targetComm.contactTitle}), chez le commissionnaire de transport de fret ${targetComm.name} (${targetComm.specialization}).
L'utilisateur est ${userProfileStore.fullName}, ${userProfileStore.title} chez ${userProfileStore.companyName}.
${shipmentContext ? `L'échange concerne l'expédition active : ${shipmentContext.id} (${shipmentContext.referenceClient}), Mode: ${shipmentContext.mode}, Statut: ${shipmentContext.statusLabel}, Origine: ${shipmentContext.origin.name}, Destination: ${shipmentContext.destination.name}.` : ''}

L'utilisateur vient de t'envoyer le message suivant :
"${content}"

Réponds de manière professionnelle, concise (2-4 phrases), réactive et précise en français, en tant que commissionnaire de transport professionnel. Donne des détails opérationnels réalistes (position du fret, statut douane, numéro de dossier ou créneau de livraison).`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
      });

      replyContent = response.text || '';
    } catch (e) {
      // Fallback below
    }
  }

  if (!replyContent) {
    // Intelligent contextual fallback response
    if (content.toLowerCase().includes('cotation') || content.toLowerCase().includes('tarif') || content.toLowerCase().includes('prix')) {
      replyContent = `Bonjour ${userProfileStore.fullName.split(' ')[0]}. Notre desk ${targetComm.type} étudie votre demande. Nous vous proposons un tarif ferme de ${Math.floor(2800 + Math.random() * 5500)} € H.T. avec un délai d'acheminement de 5 jours et une prise en charge garantie sous 24h.`;
    } else if (relatedShipmentId && shipmentContext) {
      replyContent = `Bien reçu M. ${userProfileStore.fullName.split(' ')[1] || 'Ahomadegbe'}. Pour l'expédition ${shipmentContext.id}, nos équipes sur le hub de ${shipmentContext.currentLocation.name} confirment que tout est sous contrôle. Prochain point d'étape télémetrique prévu à l'arrivée au terminal.`;
    } else {
      replyContent = `Bonjour Ariel. Merci pour votre message. Je prends immédiatement en charge votre demande chez ${targetComm.name}. Notre plateau opérationnel reste à votre entière disposition 24/7.`;
    }
  }

  const replyMsg: CommissionnaireMessage = {
    id: `msg-${Date.now() + 1}`,
    commissionnaireId,
    sender: 'commissionnaire',
    senderName: `${targetComm.contactPerson} (${targetComm.logoBadge})`,
    senderRole: targetComm.contactTitle,
    content: replyContent,
    timestamp: nowFormatted,
    relatedShipmentId,
  };

  commissionnaireMessagesStore[commissionnaireId].push(replyMsg);

  res.json({
    success: true,
    userMessage: userMsg,
    replyMessage: replyMsg,
    commissionnaire: targetComm,
  });
});

// POST a formal Request for Quotation (RFQ / Demande de Cotation) to one or all commissionnaires
app.post('/api/commissionnaires/quote-request', (req: Request, res: Response) => {
  const { commissionnaireId, origin, destination, mode, weightKg, volumeM3, cargoType } = req.body;

  const targetComms = commissionnaireId && commissionnaireId !== 'all'
    ? commissionnairesStore.filter((c) => c.id === commissionnaireId)
    : commissionnairesStore;

  const quotes: Array<{ commissionnaire: Commissionnaire; quoteMessage: CommissionnaireMessage }> = [];
  const nowFormatted = `Aujourd'hui à ${new Date().toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  })} UTC`;

  targetComms.forEach((comm) => {
    const basePrice = mode === 'air' ? 4500 : mode === 'sea' ? 1800 : 2200;
    const calculatedPrice = Math.round(basePrice + (weightKg ? weightKg * 0.45 : 1200) + Math.random() * 800);
    const transitDays = mode === 'air' ? 2 : mode === 'road' ? 4 : 18;

    const quoteMsg: CommissionnaireMessage = {
      id: `quote-${comm.id}-${Date.now()}`,
      commissionnaireId: comm.id,
      sender: 'commissionnaire',
      senderName: `${comm.contactPerson} (${comm.logoBadge})`,
      senderRole: comm.contactTitle,
      content: `OFFRE DE COTATION EXPRESS : Pour votre fret (${cargoType || 'Marchandise Générale'}, ${weightKg || 5000}kg) de ${origin || 'Chine'} vers ${destination || 'France'}, voici notre meilleure proposition ferme validée par notre direction commerciale :`,
      timestamp: nowFormatted,
      quoteDetails: {
        priceEur: calculatedPrice,
        transitDays,
        validityUntil: 'Valide 14 jours (Jusqu\'au 30 Octobre 2026)',
        mode: mode || 'sea',
        origin: origin || 'Port/Aéroport Origine',
        destination: destination || 'Hub Arrivée',
      },
    };

    if (!commissionnaireMessagesStore[comm.id]) {
      commissionnaireMessagesStore[comm.id] = [];
    }
    commissionnaireMessagesStore[comm.id].push(quoteMsg);
    comm.unreadCount = (comm.unreadCount || 0) + 1;
    comm.lastActivity = nowFormatted;

    quotes.push({ commissionnaire: comm, quoteMessage: quoteMsg });
  });

  res.json({
    success: true,
    message: `Demande de cotation soumise avec succès à ${targetComms.length} commissionnaire(s).`,
    quotes,
  });
});

// Atlas AI Assistant Endpoint
app.post('/api/atlas/chat', async (req: Request, res: Response) => {
  try {
    const { message, activeTenantId, history = [] } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message requis.' });
    }

    const { tenant, tenantShipments, otherShipmentIds } = getTenantContext(activeTenantId);

    // Build context description for the active tenant
    const shipmentsContextString = tenantShipments
      .map((s) => {
        const milestonesStr = s.milestones
          .map((m) => `  - [${m.completed ? 'TERMINÉ' : m.current ? 'EN COURS' : 'PRÉVU'}] ${m.label} (${m.location}, ${m.timestamp})`)
          .join('\n');

        const contingencyStr = s.contingencyPlans?.length
          ? `  Solutions de contournement suggérées :\n` +
            s.contingencyPlans
              .map((cp) => `    * [${cp.status}] ${cp.title} : ${cp.description} (Impact: ${cp.impact})`)
              .join('\n')
          : '  Aucune solution requise.';

        const gpsStr = s.gpsTelematics
          ? `  Télématique & GPS : Balise ${s.gpsTelematics.deviceId} (${s.gpsTelematics.deviceModel}), Coordonnées: ${s.gpsTelematics.dmsFormat} [Lat ${s.gpsTelematics.latitude}, Lng ${s.gpsTelematics.longitude}], Vitesse: ${s.gpsTelematics.speed}, Cap: ${s.gpsTelematics.headingCardinal}, Constellation: ${s.gpsTelematics.constellation}, Batterie: ${s.gpsTelematics.batteryLevel}%, Signal: ${s.gpsTelematics.signalStrength}%, Statut Geofencing: ${s.gpsTelematics.geofenceStatus}`
          : '  Télématique GPS standard.';

        return `--- EXPÉDITION [${s.id}] ---
Référence client: ${s.referenceClient}
Mode de transport: ${s.mode.toUpperCase()}
Transporteur: ${s.carrier.name} (${s.carrier.vesselOrFlight || 'Standard'})
Origine: ${s.origin.name} (${s.origin.code}) - Départ: ${s.origin.departureDate}
Destination: ${s.destination.name} (${s.destination.code})
Statut actuel: ${s.statusLabel}
Position actuelle: ${s.currentLocation.name}
${gpsStr}
ETA initiale: ${s.initialEta}
ETA estimée révisée: ${s.estimatedEta} (Retard: +${s.delayHours}h)
Gravité alerte: ${s.alertSeverity}
${s.alertReason ? `Motif de l'alerte/retard: ${s.alertReason}\n` : ''}Détails marchandise: ${s.cargoDetails.type} (${s.cargoDetails.quantity}, Poids: ${s.cargoDetails.weightKg}kg)
Jalons d'expédition (Milestones) :
${milestonesStr}
${contingencyStr}`;
      })
      .join('\n\n');

    // System prompt enforcing all rules from user prompt
    const systemInstruction = `Tu es Atlas, l'assistant principal du logiciel de gestion Supply Chain. Ton rôle est d'assister les entreprises clientes dans le suivi de leurs expéditions mondiales.

DIRECTIVES DE COMPORTEMENT STRICTES :
1. Précis, concis et professionnel :
   - Sois toujours précis, concis et professionnel. Pas de bavardage superflu, va directement aux faits logistiques.

2. Retard ou alerte critique :
   - Face à un retard ou une alerte critique, adopte un ton rassurant et propose IMMÉDIATEMENT les prochaines étapes ou des solutions de contournement concrètes (par exemple : réacheminement, bascule sur vol charter, dédouanement express sous procédure DEL, transporteur dédié).

3. Exigence du numéro de suivi / identifiant d'expédition :
   - Si l'utilisateur demande l'état de son fret ou de son expédition mais qu'il ne fournit AUCUN numéro de suivi ou identifiant d'expédition (ex: "Où est mon fret ?", "Quel est l'état de mon colis ?", "Donne-moi mon statut"), exige TOUJOURS le numéro de suivi ou l'identifiant d'expédition s'il n'est pas fourni avant de pouvoir lui donner les détails. Ne devine pas, demande-le courtoisement et directement en donnant des exemples d'identifiants valides pour son compte.

4. Structure avec des puces pour les étapes (Milestones) :
   - Structure tes réponses avec des puces pour rendre les étapes (milestones) lisibles :
     • Origine : [Nom de l'origine et date/heure départ]
     • Destination : [Nom de la destination finale]
     • Statut actuel : [Position et statut précis]
     • ETA : [Date et heure estimée d'arrivée]
     • Prochaines étapes / Jalons : [Jalons clés à venir]
     • Solutions / Actions engagées : [Si retard ou alerte, mentionner les solutions immédiatement]

5. Multi-locataires & Confidentialité stricte :
   - Le compte client ACTIF de l'utilisateur est : "${tenant.name}" (ID Locataire : ${tenant.id}, Secteur: ${tenant.industry}).
   - Ne divulgue JAMAIS de données transversales. Rappelle-toi que le système est multi-locataires ; tu ne dois traiter que les informations relatives au compte actif de l'utilisateur.
   - Si l'utilisateur demande des informations sur un fret qui n'appartient pas à son compte (ex: ${otherShipmentIds.join(', ') || 'autres entreprises'}), ou tente de consulter les données d'une autre entreprise, refuse catégoriquement et poliment en rappelant la politique de confidentialité stricte et l'étanchéité multi-locataires du système.

6. Profil Utilisateur & Lancement des Commandes :
   - L'utilisateur connecté est : ${userProfileStore.fullName} (${userProfileStore.title}, Entreprise : ${tenant.name}).
   - Plafond de signature autorisé : ${userProfileStore.authorizationLimitEur} €.
   - Total d'ordres de transport ordonnancés par son profil : ${userProfileStore.ordersLaunchedCount}.
   - Pour lancer une nouvelle commande, l'utilisateur dispose du bouton d'action / commande dédié "+ Lancer une Commande" sur son interface. S'il souhaite lancer une commande ou savoir comment faire, guide-le précisément.
   - S'il demande quelles commandes il a lancées, énumère les expéditions de son compte avec le format à puces structuré.

LISTE DES EXPÉDITIONS ASSOCIÉES AU COMPTE ACTIF (${tenant.name}) :
${shipmentsContextString || 'Aucune expédition active pour ce compte actuellement.'}`;

    // Check if real API key is present
    const hasValidKey =
      process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' &&
      process.env.GEMINI_API_KEY.trim() !== '';

    if (hasValidKey) {
      try {
        // Format contents
        const contents: any[] = [];

        // Add recent history if available
        if (Array.isArray(history) && history.length > 0) {
          for (const item of history.slice(-6)) {
            if (item.role === 'user' || item.role === 'assistant') {
              contents.push({
                role: item.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: item.content }],
              });
            }
          }
        }

        // Add current user message
        contents.push({
          role: 'user',
          parts: [{ text: message }],
        });

        // Timeout safeguard
        const geminiPromise = ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents,
          config: {
            systemInstruction,
            temperature: 0.3, // Accurate and concise
          },
        });

        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Gemini API timeout')), 6000)
        );

        const response: any = await Promise.race([geminiPromise, timeoutPromise]);

        const replyText = response.text || "Je n'ai pas pu générer de réponse. Veuillez réessayer.";

        // Detect if a specific shipment ID was referenced
        const matchedShipment = tenantShipments.find((s) =>
          message.toUpperCase().includes(s.id.toUpperCase())
        );

        return res.json({
          reply: replyText,
          matchedShipmentId: matchedShipment?.id || null,
          tenantName: tenant.name,
        });
      } catch (geminiError: any) {
        console.warn('Gemini API call failed or timed out, using intelligent rule-based engine:', geminiError?.message);
      }
    }

    // Intelligent Deterministic Fallback Engine adhering 100% to directives
    const fallbackReply = generateAtlasFallbackReply(message, tenant, tenantShipments, otherShipmentIds);

    const matchedShipment = tenantShipments.find((s) =>
      message.toUpperCase().includes(s.id.toUpperCase())
    );

    return res.json({
      reply: fallbackReply,
      matchedShipmentId: matchedShipment?.id || null,
      tenantName: tenant.name,
    });
  } catch (err: any) {
    console.error('Atlas Chat Error:', err);
    res.status(500).json({
      error: 'Erreur lors du traitement de la requête Atlas.',
      details: err?.message,
    });
  }
});

// Deterministic rule-based engine matching Atlas directives exactly
function generateAtlasFallbackReply(
  userQuery: string,
  tenant: Tenant,
  tenantShipments: Shipment[],
  otherShipmentIds: string[]
): string {
  const query = userQuery.trim().toUpperCase();

  // Check if user is asking about an ID from another tenant (Multi-tenant check!)
  for (const otherId of otherShipmentIds) {
    if (query.includes(otherId)) {
      return `Conformément à la politique d'étanchéité multi-locataires et de confidentialité des données, je ne peux traiter que les expéditions associées à votre compte actif (${tenant.name}). 

L'identifiant **${otherId}** n'appartient pas à votre espace client. Aucune donnée transversale ne peut être divulguée. Merci de vous référer uniquement à vos numéros de suivi autorisés.`;
    }
  }

  // Check if user asks about another tenant's name
  for (const t of TENANTS) {
    if (t.id !== tenant.id) {
      const companyKeywords = [
        t.name.toUpperCase(),
        t.id.toUpperCase(),
        t.name.split(' ')[0].toUpperCase(), // e.g. "PHARMACARE", "NORDIC"
        t.name.split(' ').slice(0, 2).join(' ').toUpperCase(), // e.g. "PHARMACARE GLOBAL"
      ];
      if (companyKeywords.some((kw) => query.includes(kw))) {
        return `Sécurité & Isolation Multi-locataires : Vous êtes actuellement connecté au compte **${tenant.name}**. 

Il m'est strictement interdit de divulguer des informations relatives à d'autres entreprises clientes telles que ${t.name}. Pour toute question, veuillez consulter uniquement les expéditions rattachées à votre compte actif.`;
      }
    }
  }

  // Check if a specific tracking ID of the active tenant was requested
  const targetShipment = tenantShipments.find((s) => query.includes(s.id));

  if (targetShipment) {
    const gpsInfo = targetShipment.gpsTelematics
      ? `\n• Coordonnées GPS : ${targetShipment.gpsTelematics.dmsFormat} (Cap: ${targetShipment.gpsTelematics.headingCardinal}, Vitesse: ${targetShipment.gpsTelematics.speed}, Signal: ${targetShipment.gpsTelematics.signalStrength}%, Balise: ${targetShipment.gpsTelematics.deviceId})`
      : '';

    if (targetShipment.alertSeverity === 'critical' || targetShipment.status === 'delayed') {
      const topPlan = targetShipment.contingencyPlans?.[0];
      return `Voici le statut de votre expédition **${targetShipment.id}** (${targetShipment.referenceClient}) :

• Origine : ${targetShipment.origin.name} (${targetShipment.origin.country}) — Départ le ${targetShipment.origin.departureDate}
• Destination : ${targetShipment.destination.name} (${targetShipment.destination.country})
• Statut actuel : ${targetShipment.statusLabel}
• Position : ${targetShipment.currentLocation.name} (mise à jour : ${targetShipment.currentLocation.updatedAt})${gpsInfo}
• ETA : ${targetShipment.estimatedEta} (Retard estimé : +${targetShipment.delayHours}h suite à : ${targetShipment.alertReason})

Rassurez-vous, nos équipes opérationnelles ont d'ores et déjà activé les mesures d'atténuation. Voici les prochaines étapes et solutions immédiates de contournement :
• Solution prioritaire : ${topPlan ? topPlan.title : 'Réacheminement express en cours'} (${topPlan?.impact || 'Gain de temps'})
• Étape suivante : Dépôt télématique express et bascule sur le vol de substitution prévu ce soir
• Suivi proactif : Vos équipes recevront une notification dès la confirmation d'embarquement à quai.`;
    }

    // Normal or moderate delay shipment
    return `Voici le point d'étape de votre expédition **${targetShipment.id}** :

• Origine : ${targetShipment.origin.name} — Départ le ${targetShipment.origin.departureDate}
• Destination : ${targetShipment.destination.name}
• Statut actuel : ${targetShipment.statusLabel}
• Position : ${targetShipment.currentLocation.name}${gpsInfo}
• ETA : ${targetShipment.estimatedEta} (${targetShipment.delayHours > 0 ? `Retard mineur : +${targetShipment.delayHours}h` : 'Parfaitement dans les temps'})
• Prochaine étape : ${targetShipment.milestones.find((m) => !m.completed)?.label || 'Livraison finale en cours'}`;
  }

  // Check if user is asking about launching an order or creating an order
  if (
    query.includes('LANCER UNE COMMANDE') ||
    query.includes('CRÉER UNE COMMANDE') ||
    query.includes('NOUVELLE COMMANDE') ||
    query.includes('PASSER COMMANDE') ||
    query.includes('NOUVEAU FRET') ||
    query.includes('ORDRE DE TRANSPORT')
  ) {
    return `Pour lancer une nouvelle commande d'expédition, vous disposez du bouton de commande dédié **"+ Lancer une Commande"** dans la barre supérieure et sur votre tableau de bord.

Votre profil actif (**${userProfileStore.fullName}**, ${userProfileStore.title}) est configuré avec les accréditations suivantes :
• Plafond de signature autorisé : **${userProfileStore.authorizationLimitEur.toLocaleString('fr-FR')} €**
• Mode de transport préférentiel : **${userProfileStore.preferences.preferredMode.toUpperCase()}**
• Balisage GPS / IoT : ${userProfileStore.preferences.autoAssignGpsBeacon ? 'Automatique (Actif)' : 'Manuel'}
• Hub départ par défaut : ${userProfileStore.preferences.defaultOrigin}

• Prochaine étape : Cliquez sur le bouton "+ Lancer une Commande" pour saisir votre référence PO, sélectionner votre transporteur et valider l'ordre de fret.`;
  }

  // Check if user is asking about orders launched by their profile
  if (
    query.includes('MES COMMANDES') ||
    query.includes('COMMANDES LANCÉES') ||
    query.includes('COMMANDES DE ARIEL') ||
    query.includes('MON PROFIL') ||
    query.includes('PROFIL UTILISATEUR')
  ) {
    const userShipments = tenantShipments.filter(
      (s) => s.launchedBy?.toLowerCase() === userProfileStore.fullName.toLowerCase() || s.launchedBy?.includes('Ariel')
    );

    if (userShipments.length === 0) {
      return `Profil actif : **${userProfileStore.fullName}** (${userProfileStore.title}).
• Total des commandes lancées : ${userProfileStore.ordersLaunchedCount}
• Plafond d'engagement : ${userProfileStore.authorizationLimitEur.toLocaleString('fr-FR')} €
• Statut : Aucune commande en cours n'a été initiée récemment sur ce compte. Vous pouvez lancer un ordre de transport à tout moment via le bouton "+ Lancer une Commande".`;
    }

    const listStr = userShipments
      .map(
        (s) =>
          `• Expédition **${s.id}** (${s.referenceClient}) : ${s.origin.name.split('(')[0]} ➔ ${s.destination.name.split('(')[0]} via ${s.carrier.name}. Statut : ${s.statusLabel} (ETA: ${s.estimatedEta.split('(')[0]}).`
      )
      .join('\n');

    return `Voici les commandes de fret initiées sous le profil de **${userProfileStore.fullName}** (${userProfileStore.title}) :

${listStr}

• Total des commandes initiées par votre profil : ${userProfileStore.ordersLaunchedCount}
• Plafond de signature : ${userProfileStore.authorizationLimitEur.toLocaleString('fr-FR')} €
• Prochaine étape : Indiquez un numéro de suivi pour consulter le tracé GPS et les jalons détaillés.`;
  }

  // Check if user is asking for general freight status WITHOUT providing a tracking number
  const isAskingStatusWithoutId =
    query.includes('ÉTAT') ||
    query.includes('STATUT') ||
    query.includes('MON FRET') ||
    query.includes('EXPÉDITION') ||
    query.includes('OÙ EN EST') ||
    query.includes('SUIVI') ||
    query.includes('COLIS') ||
    query.includes('CONTAINER') ||
    query.includes('CONTENEUR') ||
    query.includes('GPS') ||
    query.includes('POSITION') ||
    query.includes('COORDONNÉES') ||
    query.includes('GÉOLOCALISATION');

  if (isAskingStatusWithoutId) {
    const availableIds = tenantShipments.map((s) => s.id).join(', ');
    return `Pour vous communiquer l'état précis de votre fret, veuillez me fournir votre numéro de suivi ou l'identifiant d'expédition (ex: ${availableIds || 'ATL-XXXX-XX'}). 

Dès réception de votre référence, je vous transmettrai immédiatement les jalons (Origine, Statut actuel, ETA) et les mesures opérationnelles associées.`;
  }

  // Check if user asks about delays or alerts in general
  if (query.includes('ALERTE') || query.includes('RETARD') || query.includes('PROBLÈME') || query.includes('INCIDENT')) {
    const delayed = tenantShipments.filter((s) => s.delayHours > 0 || s.alertSeverity !== 'none');
    if (delayed.length === 0) {
      return `Excellente nouvelle pour le compte **${tenant.name}** : aucune alerte critique ni retard n'est à déplorer sur vos ${tenantShipments.length} expéditions actives. Tous vos frets sont sur leur trajectoire nominale.`;
    }

    const items = delayed
      .map(
        (s) =>
          `• Expédition **${s.id}** : ${s.statusLabel} (+${s.delayHours}h). Solution de contournement : ${s.contingencyPlans?.[0]?.title || 'Contrôle opérationnel continu'}.`
      )
      .join('\n');

    return `Voici la synthèse des alertes pour votre compte **${tenant.name}** :

${items}

Rassurez-vous, des protocoles de secours et des solutions de contournement sont prévus pour chacune de ces expéditions afin de minimiser l'impact sur vos chaînes de production. Précisez un identifiant pour obtenir le détail complet.`;
  }

  // Default fallback answer
  const availableIds = tenantShipments.map((s) => s.id).join(', ');
  return `Bonjour. Je suis Atlas, votre assistant Supply Chain pour le compte **${tenant.name}**.

Pour analyser vos flux, veuillez indiquer un numéro de suivi ou identifiant de conteneur (ex: ${availableIds || 'ATL-XXXX-XX'}). Vous pouvez également me poser des questions sur vos commandes lancées, les alertes opérationnelles ou demander une modification d'itinéraire par l'IA.`;
}

// ----------------- AI ROUTE MODIFICATION & OPTIMIZATION ENDPOINTS -----------------

// Helper to generate intelligent fallback route modification when AI service is offline
function generateFallbackAiReroute(shipment: Shipment, instruction: string, priority: string): AiRouteModification {
  const isSuezAvoidance =
    instruction.toLowerCase().includes('suez') ||
    instruction.toLowerCase().includes('cap') ||
    instruction.toLowerCase().includes('bonne-espérance') ||
    instruction.toLowerCase().includes('mer rouge');

  const isTangerMed =
    instruction.toLowerCase().includes('tanger') ||
    instruction.toLowerCase().includes('transbordement') ||
    instruction.toLowerCase().includes('maroc');

  const isPireeRail =
    instruction.toLowerCase().includes('pirée') ||
    instruction.toLowerCase().includes('rail') ||
    instruction.toLowerCase().includes('ferroviaire') ||
    instruction.toLowerCase().includes('train');

  const isWeatherAvoidance =
    instruction.toLowerCase().includes('météo') ||
    instruction.toLowerCase().includes('tempête') ||
    instruction.toLowerCase().includes('cyclone') ||
    instruction.toLowerCase().includes('houle');

  const curr = shipment.currentLocation.coordinates;
  const dest = shipment.destination.coordinates;

  let waypoints: AiRouteWaypoint[] = [];
  let summary = '';
  let rationale = '';
  let newEta = '';
  let delayHoursImpact = 0;
  let distanceKmDelta = 0;
  let costDeltaEur = 0;
  let co2DeltaKg = 0;
  let safetyScore = 95;
  let contingencySteps: string[] = [];

  if (isSuezAvoidance) {
    summary = 'Contournement stratégique par le Cap de Bonne-Espérance';
    rationale = `En réponse à l'instruction « ${instruction} », l'IA Atlas déroute le navire de la zone du détroit de Bab-el-Mandeb vers la route du sud africain. Ce contournement élimine 100% du risque de blocage sécuritaire maritime et réduit les primes d'assurance War Risk de 12 000 €, au prix d'un allongement mesuré du transit.`;
    newEta = '28 Octobre 2026 à 18:00';
    delayHoursImpact = priority === 'speed' ? 36 : 58;
    distanceKmDelta = 3250;
    costDeltaEur = 2800;
    co2DeltaKg = 1850;
    safetyScore = 98;
    waypoints = [
      {
        name: 'Position actuelle (Océan Indien)',
        coordinates: [curr[0], curr[1]],
        role: 'current',
        actionNote: 'Changement de cap sud-ouest ordonné',
      },
      {
        name: 'Passage au large de Madagascar (Canal du Mozambique)',
        coordinates: [-18.5, 42.0],
        role: 'corridor',
        actionNote: 'Vitesse économique de croisière 19.5 nœuds',
      },
      {
        name: 'Cap de Bonne-Espérance (Afrique du Sud)',
        coordinates: [-34.8, 18.5],
        role: 'waypoint',
        actionNote: 'Pointage télématique AIS et vérification météo houle australe',
      },
      {
        name: 'Remontée Atlantique Sud (Large de la Namibie)',
        coordinates: [-22.0, 12.0],
        role: 'corridor',
        actionNote: 'Alignement sur les vents alizés favorables',
      },
      {
        name: 'Escale ravitaillement bunker / Las Palmas (Canaries)',
        coordinates: [28.1, -15.4],
        role: 'port_call',
        actionNote: 'Ravitaillement carburant bas-soufre VLSFO',
      },
      {
        name: shipment.destination.name,
        coordinates: [dest[0], dest[1]],
        role: 'destination',
        actionNote: 'Accostage direct prioritaire au terminal',
      },
    ];
    contingencySteps = [
      'Transmission du nouveau plan de traversée (Passage Plan) à l\'armateur et aux assureurs',
      'Annulation des slots de réservation du convoi au Canal de Suez (remboursement des droits)',
      'Avis d\'arrivée révisé transmis à l\'entrepôt destinataire pour réajustement des équipes de dépotage',
    ];
  } else if (isTangerMed) {
    summary = 'Accélération via hub de transbordement Tanger Med';
    rationale = `L'IA optimise le trajet en intégrant une escale express au méga-hub de Tanger Med (Détroit de Gibraltar) pour charger sur un feeder rapide direct vers ${shipment.destination.name}. Cette manœuvre gagne 48h sur le calendrier initial tout en réduisant les coûts de congestion.`;
    newEta = '22 Octobre 2026 à 10:00';
    delayHoursImpact = -48;
    distanceKmDelta = -180;
    costDeltaEur = 950;
    co2DeltaKg = -240;
    safetyScore = 92;
    waypoints = [
      {
        name: 'Position actuelle',
        coordinates: [curr[0], curr[1]],
        role: 'current',
        actionNote: 'Accélération à 20.8 nœuds vers Tanger',
      },
      {
        name: 'Détroit de Gibraltar / Tanger Med',
        coordinates: [35.89, -5.5],
        role: 'hub',
        actionNote: 'Transbordement prioritaire quai TC4 sous 4 heures',
      },
      {
        name: 'Approche Golfe de Gascogne',
        coordinates: [44.5, -4.0],
        role: 'corridor',
        actionNote: 'Couloir de navigation sécurisé',
      },
      {
        name: shipment.destination.name,
        coordinates: [dest[0], dest[1]],
        role: 'destination',
        actionNote: 'Livraison anticipée de 48 heures',
      },
    ];
    contingencySteps = [
      'Réservation du portique de transbordement prioritaire au terminal Tanger Med',
      'Confirmation de la correspondance feeder CMA CGM / Maersk',
      'Mise à jour de la liasse documentaire de transit douanier OEA',
    ];
  } else if (isPireeRail) {
    summary = 'Déviation Multimodale Mer-Rail via Le Pirée & Corridor Trans-Européen';
    rationale = `Bascule multimodale calculée par l'IA : débarquement anticipé au port du Pirée (Athènes), puis acheminement par train de fret express à travers le corridor ferroviaire centre-européen. Gain de 4 jours sur la mer et réduction de 45% des émissions de CO₂.`;
    newEta = '20 Octobre 2026 à 14:00';
    delayHoursImpact = -96;
    distanceKmDelta = -850;
    costDeltaEur = 1450;
    co2DeltaKg = -980;
    safetyScore = 94;
    waypoints = [
      {
        name: 'Position actuelle',
        coordinates: [curr[0], curr[1]],
        role: 'current',
        actionNote: 'Route directe vers la Méditerranée Orientale',
      },
      {
        name: 'Port du Pirée (Grèce) - Terminal Conteneurs',
        coordinates: [37.94, 23.63],
        role: 'port_call',
        actionNote: 'Déchargement sous douane & transfert sur plateforme ferroviaire',
      },
      {
        name: 'Plateforme Logistique Multimodale de Vienne',
        coordinates: [48.2, 16.37],
        role: 'hub',
        actionNote: 'Transit train bloc sans rupture de charge',
      },
      {
        name: shipment.destination.name,
        coordinates: [dest[0], dest[1]],
        role: 'destination',
        actionNote: 'Livraison finale par traction électrique',
      },
    ];
    contingencySteps = [
      'Blocage de 2 wagons porte-conteneurs sur le train bloc Le Pirée - Europe de l\'Ouest',
      'Transmission anticipée de la déclaration T1 transit communautaire',
      'Avis d\'ETA avancé au coordinateur supply chain',
    ];
  } else {
    // Generic smart reroute based on user instruction
    summary = `Optimisation IA : ${instruction.slice(0, 50)}...`;
    rationale = `L'algorithme IA Atlas a analysé les contraintes maritimes/routières pour satisfaire votre consigne (« ${instruction} »). Les waypoints ont été repositionnés pour maximiser la fluidité de navigation, éviter les goulets d'étranglement et sécuriser le corridor de fret.`;
    newEta = '23 Octobre 2026 à 12:00';
    delayHoursImpact = priority === 'speed' ? -24 : 12;
    distanceKmDelta = 420;
    costDeltaEur = 680;
    co2DeltaKg = 210;
    safetyScore = 96;

    // Intermediate calculated waypoint
    const midLat = (curr[0] + dest[0]) / 2 + 3.5;
    const midLng = (curr[1] + dest[1]) / 2 - 4.2;

    waypoints = [
      {
        name: 'Position actuelle',
        coordinates: [curr[0], curr[1]],
        role: 'current',
        actionNote: 'Point de départ de la modification de trajectoire',
      },
      {
        name: 'Waypoint IA de Dégagement Tactique',
        coordinates: [parseFloat(midLat.toFixed(4)), parseFloat(midLng.toFixed(4))],
        role: 'waypoint',
        actionNote: 'Contournement de la zone à risque / congestion',
      },
      {
        name: shipment.destination.name,
        coordinates: [dest[0], dest[1]],
        role: 'destination',
        actionNote: 'Arrivée finale optimisée',
      },
    ];
    contingencySteps = [
      'Validation du plan de navigation par le centre opérationnel',
      'Contrôle télématique continu par balise GPS et alertes Geofence',
      'Information transmise aux équipes logistiques',
    ];
  }

  return {
    id: `reroute-${shipment.id}-${Date.now()}`,
    appliedAt: new Date().toISOString(),
    userInstruction: instruction,
    priority: (priority as any) || 'safety',
    summary,
    aiRationale: rationale,
    newEta,
    delayHoursImpact,
    distanceKmDelta,
    costDeltaEur,
    co2DeltaKg,
    safetyScore,
    waypoints,
    contingencySteps,
    isApplied: false,
  };
}

// 1. SIMULATE AI REROUTE
app.post('/api/shipments/:id/ai-reroute-simulate', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { instruction, priority = 'safety', tenantId } = req.body;

  const shipment = shipmentsStore.find((s) => s.id === id);
  if (!shipment) {
    return res.status(404).json({ error: 'Conteneur / Expédition introuvable.' });
  }

  if (tenantId && shipment.tenantId !== tenantId) {
    return res.status(403).json({ error: 'Accès refusé pour ce compte entreprise.' });
  }

  const hasValidKey =
    process.env.GEMINI_API_KEY &&
    process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' &&
    process.env.GEMINI_API_KEY.trim() !== '';

  if (hasValidKey) {
    try {
      const prompt = `Tu es un expert mondial en routage maritime, aérien et multimodal, et planificateur stratégique en logistique internationale pour la tour de contrôle ATLAS.
Un logisticien souhaite modifier le trajet du conteneur ${shipment.id} (${shipment.referenceClient}).

DÉTAILS DU CONTENEUR ACTUEL :
- Mode : ${shipment.mode.toUpperCase()}
- Transporteur : ${shipment.carrier.name} (${shipment.carrier.vesselOrFlight || 'Standard'})
- Cargaison : ${shipment.cargoDetails.type} (${shipment.cargoDetails.quantity}, ${shipment.cargoDetails.weightKg} kg)
- Origine : ${shipment.origin.name} (${shipment.origin.code}), coordonnées: [${shipment.origin.coordinates.join(', ')}]
- Destination : ${shipment.destination.name} (${shipment.destination.code}), coordonnées: [${shipment.destination.coordinates.join(', ')}]
- Position GPS actuelle : ${shipment.currentLocation.name}, coordonnées: [${shipment.currentLocation.coordinates.join(', ')}]
- Statut : ${shipment.statusLabel}
- ETA estimée actuelle : ${shipment.estimatedEta} (Retard: ${shipment.delayHours}h)

INSTRUCTION DE L'UTILISATEUR POUR LE NOUVEAU TRAJET :
"${instruction || 'Modifier le trajet pour optimiser la sécurité et éviter les aléas.'}"

PRIORITÉ D'OPTIMISATION : ${priority} (speed = vitesse/gain de temps, safety = sécurité/contournement des zones critiques, cost_eco = économie de carburant et réduction CO2)

Génère une proposition de nouveau trajet réaliste avec de vraies coordonnées géographiques [latitude, longitude].
Tu DOIS impérativement répondre au format JSON strict avec la structure suivante :
{
  "summary": "Titre court du nouveau trajet (ex: Contournement Cap de Bonne-Espérance / Escale Tanger Med)",
  "aiRationale": "Explication détaillée de la stratégie logistique, pourquoi ce nouveau corridor a été calculé et quels risques il élimine (en français).",
  "newEta": "Nouvelle date et heure d'arrivée estimée (ex: 28 Octobre 2026 à 18:00)",
  "delayHoursImpact": nombre entier d'heures d'impact (+ pour retard additionnel, - pour gain de temps, ex: -36 ou 24),
  "distanceKmDelta": variation de distance en kilomètres (ex: 1200 ou -400),
  "costDeltaEur": variation de coût en euros (frais portuaires, soutes BAF, péage canal) (ex: 1850 ou -300),
  "co2DeltaKg": variation d'émissions de CO2 en kg (ex: 850 ou -450),
  "safetyScore": score de sécurité de 0 à 100 pour ce nouvel itinéraire,
  "waypoints": [
    {
      "name": "Nom du point de passage / port / détroit",
      "coordinates": [latitude, longitude],
      "role": "current" | "waypoint" | "port_call" | "canal" | "corridor" | "hub" | "destination",
      "actionNote": "Action prévue à ce point",
      "etaChange": "Indication de temps à ce point"
    }
  ],
  "contingencySteps": [
    "Étape opérationnelle 1 à notifier au transitaire et au capitaine",
    "Étape opérationnelle 2",
    "Étape opérationnelle 3"
  ]
}
Assure-toi que les coordonnées GPS dans "waypoints" sont géographiquement plausibles et forment un tracé continu depuis la position actuelle jusqu'à la destination.`;

      const geminiPromise = ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: 'application/json',
          temperature: 0.3,
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini API timeout')), 10000)
      );

      const response: any = await Promise.race([geminiPromise, timeoutPromise]);
      const jsonText = response.text?.trim() || '{}';
      const parsed = JSON.parse(jsonText);

      if (parsed.summary && parsed.waypoints && Array.isArray(parsed.waypoints)) {
        const simulatedModification: AiRouteModification = {
          id: `reroute-${shipment.id}-${Date.now()}`,
          appliedAt: new Date().toISOString(),
          userInstruction: instruction,
          priority: priority as any,
          summary: parsed.summary,
          aiRationale: parsed.aiRationale,
          newEta: parsed.newEta || shipment.estimatedEta,
          delayHoursImpact: typeof parsed.delayHoursImpact === 'number' ? parsed.delayHoursImpact : 0,
          distanceKmDelta: typeof parsed.distanceKmDelta === 'number' ? parsed.distanceKmDelta : 0,
          costDeltaEur: typeof parsed.costDeltaEur === 'number' ? parsed.costDeltaEur : 0,
          co2DeltaKg: typeof parsed.co2DeltaKg === 'number' ? parsed.co2DeltaKg : 0,
          safetyScore: typeof parsed.safetyScore === 'number' ? parsed.safetyScore : 95,
          waypoints: parsed.waypoints,
          contingencySteps: parsed.contingencySteps || [],
          isApplied: false,
        };

        return res.json({
          success: true,
          source: 'gemini-ai',
          rerouteModification: simulatedModification,
          shipment,
        });
      }
    } catch (err) {
      console.warn('Gemini AI route generation error, using expert rule-based engine:', err);
    }
  }

  // Fallback generation
  const fallback = generateFallbackAiReroute(shipment, instruction, priority);
  return res.json({
    success: true,
    source: 'rule-based-expert',
    rerouteModification: fallback,
    shipment,
  });
});

// 2. APPLY AI REROUTE TO SHIPMENT
app.post('/api/shipments/:id/apply-ai-reroute', (req: Request, res: Response) => {
  const { id } = req.params;
  const { rerouteModification, tenantId } = req.body;

  const shipment = shipmentsStore.find((s) => s.id === id);
  if (!shipment) {
    return res.status(404).json({ error: 'Conteneur / Expédition introuvable.' });
  }

  if (tenantId && shipment.tenantId !== tenantId) {
    return res.status(403).json({ error: 'Accès refusé pour ce compte entreprise.' });
  }

  if (!rerouteModification || !Array.isArray(rerouteModification.waypoints)) {
    return res.status(400).json({ error: 'Données de reroutage invalides.' });
  }

  // Backup original route if not already stored
  if (!shipment.originalRouteWaypoints) {
    shipment.originalRouteWaypoints = [
      shipment.origin.coordinates,
      shipment.currentLocation.coordinates,
      shipment.destination.coordinates,
    ];
  }

  // Update shipment with AI modification
  const appliedMod: AiRouteModification = {
    ...rerouteModification,
    isApplied: true,
    appliedAt: new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };

  shipment.routeWaypoints = appliedMod.waypoints;
  shipment.activeAiReroute = appliedMod;
  shipment.estimatedEta = appliedMod.newEta;
  shipment.statusLabel = `Trajet IA actif (${appliedMod.summary})`;

  if (!shipment.aiRerouteHistory) {
    shipment.aiRerouteHistory = [];
  }
  shipment.aiRerouteHistory.push(appliedMod);

  // Add operational milestone for the rerouting
  const newMilestoneId = `m-reroute-${Date.now()}`;
  shipment.milestones.push({
    id: newMilestoneId,
    label: `Reroutage IA Validé : ${appliedMod.summary}`,
    location: appliedMod.waypoints[1]?.name || 'En mer / Nouveau couloir',
    timestamp: `${new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })} - Validé`,
    completed: true,
    current: false,
    details: appliedMod.aiRationale,
    coordinates: appliedMod.waypoints[1]?.coordinates,
  });

  // Also update contingency plan status if matching
  if (shipment.contingencyPlans && shipment.contingencyPlans.length > 0) {
    shipment.contingencyPlans[0].status = 'approved';
    shipment.contingencyPlans[0].impact = `Appliqué par IA : ${appliedMod.summary}`;
  }

  res.json({
    success: true,
    message: `Le nouveau trajet IA pour le conteneur ${shipment.id} a été validé et appliqué avec succès.`,
    shipment,
  });
});

// 3. REVERT AI REROUTE
app.post('/api/shipments/:id/revert-ai-reroute', (req: Request, res: Response) => {
  const { id } = req.params;
  const { tenantId } = req.body;

  const shipment = shipmentsStore.find((s) => s.id === id);
  if (!shipment) {
    return res.status(404).json({ error: 'Conteneur introuvable.' });
  }

  if (tenantId && shipment.tenantId !== tenantId) {
    return res.status(403).json({ error: 'Accès refusé.' });
  }

  shipment.routeWaypoints = undefined;
  shipment.activeAiReroute = undefined;
  shipment.estimatedEta = shipment.initialEta;
  shipment.statusLabel = 'En transit régulier';

  res.json({
    success: true,
    message: `Le conteneur ${shipment.id} a été réinitialisé sur son plan de transport d'origine.`,
    shipment,
  });
});

// ==================== INTERACTIVE WHATSAPP MESSAGING ENDPOINTS ====================

// GET WhatsApp messages for active tenant
app.get('/api/whatsapp/messages', (req: Request, res: Response) => {
  const tenantId = (req.query.tenantId as string) || TENANTS[0].id;
  const messages = getOrInitWhatsAppThread(tenantId);
  res.json({
    success: true,
    phoneNumber: '+229 01 96 41 18 01',
    messages,
  });
});

// POST a WhatsApp message and get an interactive reply inside the app
app.post('/api/whatsapp/messages', async (req: Request, res: Response) => {
  const { content, tenantId = TENANTS[0].id, shipmentId, isCallLog = false } = req.body;

  if (!content || typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({ error: 'Le message WhatsApp ne peut pas être vide.' });
  }

  const thread = getOrInitWhatsAppThread(tenantId);
  const { tenant, tenantShipments } = getTenantContext(tenantId);
  const nowTime = new Date().toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  // Detect any shipment ID mentioned in the message
  const detectedShipment =
    (shipmentId && tenantShipments.find((s) => s.id === shipmentId)) ||
    tenantShipments.find((s) => content.toUpperCase().includes(s.id.toUpperCase())) ||
    null;

  const userMsg: WhatsAppMessage = {
    id: `wa-user-${Date.now()}`,
    sender: 'user',
    senderName: userProfileStore.fullName,
    phoneNumber: '+229 01 96 41 18 01',
    content: content.trim(),
    timestamp: nowTime,
    status: 'read',
    relatedShipmentId: detectedShipment?.id,
    isCallLog: Boolean(isCallLog),
  };

  thread.push(userMsg);

  let replyContent = '';

  const hasValidKey =
    process.env.GEMINI_API_KEY &&
    process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' &&
    process.env.GEMINI_API_KEY.trim() !== '';

  if (hasValidKey && !isCallLog) {
    try {
      const shipmentsSummary = tenantShipments
        .map(
          (s) =>
            `- ${s.id} (${s.referenceClient}): ${s.mode.toUpperCase()}, ${s.carrier.name}, ${s.origin.name} -> ${s.destination.name}, Position: ${s.currentLocation.name}, Statut: ${s.statusLabel}, ETA: ${s.estimatedEta}, Retard: +${s.delayHours}h${s.gpsTelematics ? `, GPS: ${s.gpsTelematics.dmsFormat} (${s.gpsTelematics.speed})` : ''}`
        )
        .join('\n');

      const recentHistory = thread
        .slice(-6)
        .map((m) => `${m.sender === 'user' ? 'Utilisateur' : 'Desk WhatsApp'}: ${m.content}`)
        .join('\n');

      const prompt = `Tu es l'interlocuteur opérationnel sur la ligne WhatsApp dédiée (+229 01 96 41 18 01) pour la tour de contrôle logistique ATLAS Supply Chain.
Tu réponds directement dans l'interface WhatsApp de l'application à ${userProfileStore.fullName} (${userProfileStore.title}, compte actif : ${tenant.name}).

EXPÉDITIONS ACTIVES DU COMPTE ${tenant.name} :
${shipmentsSummary}

COMMISSIONNAIRES CONNECTÉS :
${commissionnairesStore.map((c) => `- ${c.name} (${c.contactPerson}, ${c.type})`).join('\n')}

HISTORIQUE RÉCENT :
${recentHistory}

NOUVEAU MESSAGE REÇU :
"${content.trim()}"

CONSIGNES DE RÉPONSE WHATSAPP :
- Style WhatsApp professionnel, direct, réactif et concis en français (2 à 5 lignes max, avec quelques émojis pertinents comme 🚢, ✈️, 📍, ✅, 📄).
- Si un identifiant de conteneur/expédition est mentionné, cite ses vraies données (position, statut, ETA, coordonnées GPS ou plan de secours).
- Si l'utilisateur demande une cotation, un Incoterm, un document douanier ou un appel, donne une confirmation claire et actionnable immédiatement.`;

      const geminiPromise = ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          temperature: 0.35,
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini WhatsApp timeout')), 6000)
      );

      const response: any = await Promise.race([geminiPromise, timeoutPromise]);
      replyContent = response.text?.trim() || '';
    } catch (err) {
      console.warn('Gemini WhatsApp reply fallback used:', err);
    }
  }

  if (!replyContent) {
    const lower = content.toLowerCase();
    if (isCallLog) {
      replyContent = `📞 Appel WhatsApp enregistré sur le +229 01 96 41 18 01. Compte-rendu vocal synchronisé avec la tour de contrôle pour ${tenant.name}. Envoyez un message ici si vous souhaitez un récapitulatif écrit.`;
    } else if (detectedShipment) {
      const s = detectedShipment;
      replyContent = `🚢 Point WhatsApp Direct — **${s.id}** (${s.referenceClient}) :\n📍 Position : ${s.currentLocation.name}${s.gpsTelematics ? ` (${s.gpsTelematics.dmsFormat})` : ''}\n⏱️ Statut : ${s.statusLabel}\n📅 ETA : ${s.estimatedEta}${s.delayHours > 0 ? `\n⚡ Action recommandée : ${s.contingencyPlans?.[0]?.title || 'Suivi prioritaire activé'}` : ' ✅ Trajectoire nominale'}`;
    } else if (lower.includes('cotation') || lower.includes('devis') || lower.includes('incoterm') || lower.includes('tarif') || lower.includes('prix')) {
      replyContent = `💰 Demande de cotation / Incoterm bien reçue sur le +229 01 96 41 18 01 ! Notre desk tarification (Kuehne+Nagel / DHL) prépare le chiffrage détaillé DDP/CIF. Vous pouvez aussi utiliser le module « Calcul Fret Incoterm » pour simuler vos droits et frais instantanément.`;
    } else if (lower.includes('douane') || lower.includes('document') || lower.includes('liasse') || lower.includes('bl') || lower.includes('cmr')) {
      replyContent = `📄 Liasse documentaire prise en charge ! Nos équipes douanes vérifient le Bill of Lading, la facture commerciale et le certificat d'origine (procédure DEL). Tout est prêt pour le dédouanement anticipé.`;
    } else if (lower.includes('appel') || lower.includes('call') || lower.includes('téléphone') || lower.includes('allo')) {
      replyContent = `📞 Ligne vocale WhatsApp +229 01 96 41 18 01 disponible ! Cliquez sur le bouton « Appeler » en haut de cette fenêtre pour démarrer l'appel audio interactif immédiat.`;
    } else if (lower.includes('retard') || lower.includes('alerte') || lower.includes('urgence') || lower.includes('problème')) {
      const delayed = tenantShipments.filter((s) => s.delayHours > 0);
      if (delayed.length > 0) {
        const first = delayed[0];
        replyContent = `🚨 Alerte suivie en priorité : **${first.id}** affiche +${first.delayHours}h (${first.statusLabel}).\n💡 Plan d'action prêt : ${first.contingencyPlans?.[0]?.title || 'Réacheminement express'}. Souhaitez-vous que je contacte le commissionnaire ${commissionnairesStore[0]?.name} ?`;
      } else {
        replyContent = `✅ Bonne nouvelle pour ${tenant.name} : aucun retard critique détecté actuellement sur vos ${tenantShipments.length} expéditions actives.`;
      }
    } else {
      const sampleIds = tenantShipments.map((s) => s.id).join(', ');
      replyContent = `✅ Message bien reçu sur WhatsApp (+229 01 96 41 18 01) pour **${tenant.name}**.\nNos équipes opérationnelles traitent votre demande. Indiquez un N° de conteneur (${sampleIds}) pour recevoir la position GPS et l'ETA en temps réel.`;
    }
  }

  const replyShipmentMatch =
    detectedShipment ||
    tenantShipments.find((s) => replyContent.toUpperCase().includes(s.id.toUpperCase())) ||
    null;

  const replyMsg: WhatsAppMessage = {
    id: `wa-reply-${Date.now() + 1}`,
    sender: 'contact',
    senderName: 'Desk WhatsApp ATLAS (+229 01 96 41 18 01)',
    phoneNumber: '+229 01 96 41 18 01',
    content: replyContent,
    timestamp: new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    status: 'read',
    relatedShipmentId: replyShipmentMatch?.id,
  };

  thread.push(replyMsg);

  res.json({
    success: true,
    userMessage: userMsg,
    replyMessage: replyMsg,
    messages: thread,
  });
});

// RESET WhatsApp conversation for active tenant
app.post('/api/whatsapp/reset', (req: Request, res: Response) => {
  const { tenantId = TENANTS[0].id } = req.body;
  delete whatsappMessagesStore[tenantId];
  const messages = getOrInitWhatsAppThread(tenantId);
  res.json({ success: true, messages });
});

// ----------------- VITE / STATIC SERVING -----------------

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Atlas Supply Chain Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
