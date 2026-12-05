import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Bell,
  AlertTriangle,
  Thermometer,
  ShieldAlert,
  Compass,
  Check,
  Send,
  Plus,
  Trash2,
  Loader2,
  CheckCircle2,
  LogOut,
  Inbox,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  Tenant,
  Shipment,
  AlertNotificationSettings,
  DispatchedAlertEmail,
  DEFAULT_ALERT_SETTINGS,
} from '../data/supplyChainData';
import {
  buildShipmentAlertEmailDraft,
  EmailDraftPayload,
} from '../services/gmailService';
import { GoogleSignInButton } from './GoogleSignInButton';

interface AlertConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTenant: Tenant;
  shipments: Shipment[];
  gmailUser: User | null;
  gmailToken: string | null;
  isSigningInGmail: boolean;
  onSignInGmail: () => Promise<{ user: User; accessToken: string } | null>;
  onSignOutGmail: () => Promise<void>;
  onRequestSendEmail: (draft: EmailDraftPayload) => void;
  lastDispatchedEmail?: DispatchedAlertEmail | null;
}

export const AlertConfigModal: React.FC<AlertConfigModalProps> = ({
  isOpen,
  onClose,
  activeTenant,
  shipments,
  gmailUser,
  gmailToken,
  isSigningInGmail,
  onSignInGmail,
  onSignOutGmail,
  onRequestSendEmail,
  lastDispatchedEmail,
}) => {
  const [settings, setSettings] = useState<AlertNotificationSettings>(
    DEFAULT_ALERT_SETTINGS[activeTenant.id] || DEFAULT_ALERT_SETTINGS['acme-tech']
  );
  const [dispatchedEmails, setDispatchedEmails] = useState<DispatchedAlertEmail[]>([]);
  const [newCcEmail, setNewCcEmail] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [selectedPreviewTab, setSelectedPreviewTab] = useState<'config' | 'preview' | 'logs'>('config');

  // Targeted shipment & custom note for live alert sending
  const [selectedShipmentId, setSelectedShipmentId] = useState<string>('');
  const [customSubject, setCustomSubject] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const isGmailConnected = Boolean(gmailUser && gmailToken);

  // Load alert settings from server
  useEffect(() => {
    if (isOpen) {
      fetchAlertSettings();
    }
  }, [isOpen, activeTenant.id]);

  // Pre-select critical shipment when shipments change
  useEffect(() => {
    const critical = shipments.find((s) => s.alertSeverity === 'critical') || shipments[0];
    if (critical && !selectedShipmentId) {
      setSelectedShipmentId(critical.id);
    }
  }, [shipments, selectedShipmentId]);

  // Automatically sync recipient email with the user's connected Gmail address
  useEffect(() => {
    if (gmailUser?.email) {
      setSettings((prev) => ({
        ...prev,
        emailRecipient: gmailUser.email || prev.emailRecipient,
      }));
    }
  }, [gmailUser?.email]);

  // Append newly sent live Gmail records immediately to the audit log
  useEffect(() => {
    if (lastDispatchedEmail) {
      setDispatchedEmails((prev) => {
        if (prev.some((e) => e.id === lastDispatchedEmail.id)) return prev;
        return [lastDispatchedEmail, ...prev];
      });
    }
  }, [lastDispatchedEmail]);

  const fetchAlertSettings = async () => {
    try {
      const res = await fetch(`/api/alerts/${activeTenant.id}`);
      if (res.ok) {
        const data = await res.json();
        if (data.settings) {
          setSettings({
            ...data.settings,
            emailRecipient: gmailUser?.email || data.settings.emailRecipient,
          });
        }
        if (data.dispatchedEmails) setDispatchedEmails(data.dispatchedEmails);
      }
    } catch (e) {
      console.warn('Could not fetch alert settings:', e);
    }
  };

  const handleConnectGoogle = async () => {
    setAuthError(null);
    try {
      const result = await onSignInGmail();
      if (result?.user.email) {
        const syncedSettings = {
          ...settings,
          emailRecipient: result.user.email,
        };
        setSettings(syncedSettings);
        // Save synced email to backend immediately
        await fetch(`/api/alerts/${activeTenant.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ settings: syncedSettings }),
        }).catch(() => {});
      }
    } catch (err: any) {
      setAuthError(err?.message || 'La connexion avec Google a été annulée ou a échoué.');
    }
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const res = await fetch(`/api/alerts/${activeTenant.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (e) {
      console.error('Failed to save settings:', e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTriggerRealAlertEmail = () => {
    const targetShipment =
      shipments.find((s) => s.id === selectedShipmentId) ||
      shipments.find((s) => s.alertSeverity === 'critical') ||
      shipments[0] ||
      null;

    const targetEmail = (gmailUser?.email || settings.emailRecipient || '').trim();

    const draft = buildShipmentAlertEmailDraft({
      tenant: activeTenant,
      shipment: targetShipment,
      to: targetEmail,
      cc: settings.secondaryEmails,
      customSubject: customSubject.trim() || undefined,
      customMessage: customMessage.trim() || undefined,
    });

    onRequestSendEmail(draft);
  };

  const handleAddCcEmail = () => {
    if (!newCcEmail || !newCcEmail.includes('@')) return;
    if (!settings.secondaryEmails.includes(newCcEmail.trim())) {
      setSettings({
        ...settings,
        secondaryEmails: [...settings.secondaryEmails, newCcEmail.trim()],
      });
    }
    setNewCcEmail('');
  };

  const handleRemoveCcEmail = (email: string) => {
    setSettings({
      ...settings,
      secondaryEmails: settings.secondaryEmails.filter((e) => e !== email),
    });
  };

  if (!isOpen) return null;

  const activePreviewShipment =
    shipments.find((s) => s.id === selectedShipmentId) ||
    shipments.find((s) => s.alertSeverity === 'critical') ||
    shipments[0];

  const effectiveRecipient = gmailUser?.email || settings.emailRecipient;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl text-slate-100 flex flex-col">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900/95 backdrop-blur z-20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Alertes & Notifications vers votre Boîte Mail (Gmail)
              </h3>
              <p className="text-xs text-slate-400">
                {activeTenant.name} · Réception directe des avertissements et notifications dans votre messagerie
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Gmail Connection Banner (Always visible at top of modal) */}
        <div className="px-5 py-4 bg-slate-950/90 border-b border-slate-800">
          {isGmailConnected ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <Inbox className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Boîte Gmail connectée pour l’envoi réel</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Les e-mails d’avertissement seront reçus directement sur{' '}
                    <strong className="font-mono text-white">{gmailUser?.email}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleTriggerRealAlertEmail}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Envoyer un test dans ma boîte mail</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOutGmail}
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition"
                  title="Déconnecter le compte Gmail"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-bold text-white flex items-center gap-2">
                  <Mail className="w-4 h-4 text-cyan-400" />
                  <span>Connectez votre compte Gmail pour recevoir les vrais e-mails</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Une fois connecté, chaque avertissement ou notification déclenché depuis le logiciel arrivera directement dans votre propre boîte de réception Gmail (après votre confirmation).
                </p>
                {authError && (
                  <p className="text-xs text-red-400 pt-1">{authError}</p>
                )}
              </div>

              <GoogleSignInButton
                onClick={handleConnectGoogle}
                loading={isSigningInGmail}
                label="Sign in with Google"
              />
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-2.5 bg-slate-950 border-b border-slate-800 flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setSelectedPreviewTab('config')}
            className={`px-3 py-2 font-semibold border-b-2 transition whitespace-nowrap ${
              selectedPreviewTab === 'config'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Paramètres d’abonnement
          </button>
          <button
            type="button"
            onClick={() => setSelectedPreviewTab('preview')}
            className={`px-3 py-2 font-semibold border-b-2 transition whitespace-nowrap ${
              selectedPreviewTab === 'preview'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Composer & Envoyer un e-mail
          </button>
          <button
            type="button"
            onClick={() => setSelectedPreviewTab('logs')}
            className={`px-3 py-2 font-semibold border-b-2 transition whitespace-nowrap ${
              selectedPreviewTab === 'logs'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Journal des envois ({dispatchedEmails.length})
          </button>
        </div>

        {/* Tab 1: Configuration Form */}
        {selectedPreviewTab === 'config' && (
          <div className="p-5 space-y-5 flex-1">
            {/* Master Toggle */}
            <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
              <div>
                <span className="font-semibold text-sm text-white block">
                  Activer les notifications par e-mail
                </span>
                <p className="text-xs text-slate-400 mt-0.5">
                  Prépare un rapport d’alerte vers votre boîte mail dès la détection d’un incident critique
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.enabled}
                  onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-600"></div>
              </label>
            </div>

            {/* Email Recipients */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-300">
                  Votre boîte mail destinataire principale
                </label>
                {gmailUser?.email && settings.emailRecipient !== gmailUser.email && (
                  <button
                    type="button"
                    onClick={() =>
                      setSettings({ ...settings, emailRecipient: gmailUser.email || '' })
                    }
                    className="text-xs text-cyan-400 hover:text-cyan-300 underline"
                  >
                    Utiliser mon Gmail ({gmailUser.email})
                  </button>
                )}
              </div>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={settings.emailRecipient}
                  onChange={(e) =>
                    setSettings({ ...settings, emailRecipient: e.target.value })
                  }
                  placeholder="votre-email@gmail.com"
                  className="w-full bg-slate-950 text-white placeholder-slate-500 text-sm pl-10 pr-4 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-cyan-500 transition font-mono"
                />
              </div>

              {/* Secondary Emails */}
              <div>
                <span className="block text-[11px] text-slate-400 mb-1.5">
                  Destinataires supplémentaires en copie (Cc) :
                </span>
                {settings.secondaryEmails.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {settings.secondaryEmails.map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-1.5 text-xs bg-slate-800 text-slate-200 border border-slate-700 px-2.5 py-1 rounded-lg font-mono"
                      >
                        <span>{email}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCcEmail(email)}
                          className="hover:text-red-400 transition"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="email"
                    value={newCcEmail}
                    onChange={(e) => setNewCcEmail(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCcEmail();
                      }
                    }}
                    placeholder="Ajouter une adresse en copie (optionnel)"
                    className="flex-1 bg-slate-950 text-white placeholder-slate-500 text-xs px-3 py-2 rounded-xl border border-slate-700 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleAddCcEmail}
                    className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-xl border border-slate-700 transition flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Ajouter</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Alert Trigger Rules */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-300">
                Déclencheurs d’avertissement surveillés
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex items-start gap-3 cursor-pointer hover:border-slate-700 transition">
                  <input
                    type="checkbox"
                    checked={settings.notifyOnCriticalDelay}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        notifyOnCriticalDelay: e.target.checked,
                      })
                    }
                    className="mt-1 rounded bg-slate-900 border-slate-700 text-cyan-600 focus:ring-0"
                  />
                  <div>
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                      Retard critique &gt; 24h
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">
                      Dépassement d’ETA majeur impactant vos délais clients
                    </span>
                  </div>
                </label>

                <label className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex items-start gap-3 cursor-pointer hover:border-slate-700 transition">
                  <input
                    type="checkbox"
                    checked={settings.notifyOnColdChainBreach}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        notifyOnColdChainBreach: e.target.checked,
                      })
                    }
                    className="mt-1 rounded bg-slate-900 border-slate-700 text-cyan-600 focus:ring-0"
                  />
                  <div>
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Thermometer className="w-3.5 h-3.5 text-cyan-400" />
                      Anomalie Chaîne du Froid
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">
                      Température Reefer ou Pharma hors plage prescrite
                    </span>
                  </div>
                </label>

                <label className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex items-start gap-3 cursor-pointer hover:border-slate-700 transition">
                  <input
                    type="checkbox"
                    checked={settings.notifyOnCustomsHold}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        notifyOnCustomsHold: e.target.checked,
                      })
                    }
                    className="mt-1 rounded bg-slate-900 border-slate-700 text-cyan-600 focus:ring-0"
                  />
                  <div>
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                      Blocage Douanier / IATA
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">
                      Rétention documentaire au terminal ou à quai
                    </span>
                  </div>
                </label>

                <label className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex items-start gap-3 cursor-pointer hover:border-slate-700 transition">
                  <input
                    type="checkbox"
                    checked={settings.notifyOnGeofenceDeviation}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        notifyOnGeofenceDeviation: e.target.checked,
                      })
                    }
                    className="mt-1 rounded bg-slate-900 border-slate-700 text-cyan-600 focus:ring-0"
                  />
                  <div>
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-emerald-400" />
                      Déviation de Corridor GPS
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">
                      Franchissement anormal de géorepérage en mer ou route
                    </span>
                  </div>
                </label>
              </div>
            </div>

            {/* Frequency Settings */}
            <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-white block">
                  Mode de diffusion
                </span>
                <span className="text-[11px] text-slate-400">
                  Cadence de transmission vers votre boîte de réception
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, frequency: 'instant' })}
                  className={`px-3 py-1.5 rounded-lg font-medium transition ${
                    settings.frequency === 'instant'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Instantané (Temps réel)
                </button>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, frequency: 'hourly_digest' })}
                  className={`px-3 py-1.5 rounded-lg font-medium transition ${
                    settings.frequency === 'hourly_digest'
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Digest horaire
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Compose & Live Gmail Preview */}
        {selectedPreviewTab === 'preview' && (
          <div className="p-5 space-y-4 flex-1">
            {/* Target shipment & custom message controls */}
            <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Expédition concernée par l’avertissement
                  </label>
                  <select
                    value={selectedShipmentId}
                    onChange={(e) => setSelectedShipmentId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  >
                    {shipments.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id} · {s.origin.code} → {s.destination.code} ({s.statusLabel})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Objet personnalisé (optionnel)
                  </label>
                  <input
                    type="text"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    placeholder={`[ATLAS ALERTE] Expédition ${activePreviewShipment?.id || ''}`}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Note ou consigne supplémentaire incluse dans l’e-mail (optionnel)
                </label>
                <textarea
                  rows={2}
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="Ex. Merci de vérifier le dédouanement prioritaire et de confirmer l'ETA finale..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs text-slate-400">
                  Boîte de réception cible :{' '}
                  <strong className="text-white font-mono">{effectiveRecipient}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleTriggerRealAlertEmail}
                  className="text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg transition flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Envoyer dans ma boîte mail (Gmail)</span>
                </button>
              </div>
            </div>

            {/* Email Preview Box */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden text-slate-200 text-xs">
              <div className="bg-slate-900 p-4 border-b border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    Expéditeur Gmail :{' '}
                    <strong className="text-cyan-400 font-mono">
                      {gmailUser?.email || 'Compte Google à connecter'}
                    </strong>
                  </span>
                  <span>Envoi réel via Gmail</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  À : <span className="font-mono text-slate-200">{effectiveRecipient}</span>
                  {settings.secondaryEmails.length > 0 && (
                    <span className="text-slate-500 ml-2">
                      Cc : {settings.secondaryEmails.join(', ')}
                    </span>
                  )}
                </div>
                <div className="font-bold text-white text-sm pt-1">
                  {customSubject.trim() ||
                    `[ATLAS ALERTE] Expédition ${activePreviewShipment?.id || 'Suivi'} (${activeTenant.name})`}
                </div>
              </div>

              <div className="p-5 space-y-3 bg-slate-900/40">
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-950/40 border border-red-800/40 text-red-200">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">
                      {activePreviewShipment?.alertSeverity === 'critical'
                        ? `Alerte critique : Retard +${activePreviewShipment.delayHours}h`
                        : activePreviewShipment?.statusLabel || 'Notification opérationnelle'}
                    </span>
                    <span className="text-[11px] text-red-200/90">
                      {activePreviewShipment?.alertReason ||
                        customMessage ||
                        'Suivi opérationnel émis depuis votre tour de contrôle ATLAS.'}
                    </span>
                  </div>
                </div>

                {activePreviewShipment && (
                  <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-1">
                    <div className="text-[11px] font-bold text-cyan-400 mb-1">
                      Jalons & Télématique ({activePreviewShipment.id})
                    </div>
                    <div>• <strong>Origine :</strong> {activePreviewShipment.origin.name} ({activePreviewShipment.origin.country})</div>
                    <div>• <strong>Destination :</strong> {activePreviewShipment.destination.name} ({activePreviewShipment.destination.country})</div>
                    <div>• <strong>Position actuelle :</strong> {activePreviewShipment.currentLocation.name}</div>
                    {activePreviewShipment.gpsTelematics && (
                      <div>
                        • <strong>GPS :</strong>{' '}
                        <span className="font-mono">
                          {activePreviewShipment.gpsTelematics.dmsFormat} ({activePreviewShipment.gpsTelematics.speed})
                        </span>
                      </div>
                    )}
                    <div>• <strong>ETA :</strong> {activePreviewShipment.estimatedEta}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Dispatched Emails Audit Log */}
        {selectedPreviewTab === 'logs' && (
          <div className="p-5 space-y-3 flex-1">
            <span className="text-xs text-slate-400 block">
              Historique des avertissements et notifications envoyés pour {activeTenant.name} :
            </span>

            {dispatchedEmails.length === 0 ? (
              <div className="text-center p-8 text-slate-500 text-xs bg-slate-950 rounded-xl border border-slate-800">
                Aucun e-mail d’alerte envoyé pour ce compte à ce jour.
              </div>
            ) : (
              <div className="space-y-2">
                {dispatchedEmails.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 bg-slate-950/70 rounded-xl border border-slate-800 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-white">{log.shipmentId}</span>
                        <span className="text-[11px] text-amber-300 font-medium">· {log.alertType}</span>
                        {log.deliveryChannel === 'gmail_live' && (
                          <span className="text-[11px] text-emerald-400 font-semibold">
                            · Gmail réel {log.gmailMessageId ? `(${log.gmailMessageId.slice(0, 10)})` : ''}
                          </span>
                        )}
                      </div>
                      <div className="text-slate-400 text-[11px] mt-0.5 truncate max-w-md">
                        {log.subject}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {log.recipient}
                      </span>
                      <span className="block text-[10px] text-slate-500 font-mono mt-0.5">
                        {log.timestamp}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between sticky bottom-0 z-20">
          <div className="flex items-center gap-2">
            {saveSuccess && (
              <span className="text-xs text-emerald-400 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                Préférences enregistrées.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-slate-400 hover:text-white px-3 py-2 rounded-lg transition"
            >
              Fermer
            </button>
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={isSaving}
              className="text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white px-4 py-2 rounded-lg transition flex items-center gap-2"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              <span>Enregistrer l’abonnement</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
