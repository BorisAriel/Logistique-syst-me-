/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  PackageCheck,
  AlertTriangle,
  Clock,
  Search,
  Filter,
  Ship,
  Plane,
  Truck,
  RotateCcw,
  Sparkles,
  Bot,
  ShieldCheck,
  Globe2,
  ChevronRight,
  TrendingUp,
  Activity,
  Layers,
  LayoutGrid,
  List,
  MessageSquare,
  User,
  Rocket,
  PlusCircle,
  Award,
  Check,
  Calculator,
  Mail,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  TENANTS,
  INITIAL_SHIPMENTS,
  Shipment,
  Tenant,
  TransportMode,
  CURRENT_USER_PROFILE,
  UserProfile,
  DispatchedAlertEmail,
} from './data/supplyChainData';
import {
  initGmailAuth,
  googleSignInForGmail,
  logoutGmail,
  EmailDraftPayload,
  buildShipmentAlertEmailDraft,
  buildOrderConfirmationEmailDraft,
  buildRerouteNotificationEmailDraft,
} from './services/gmailService';
import { Navbar } from './components/Navbar';
import { AtlasChat } from './components/AtlasChat';
import { ShipmentCard } from './components/ShipmentCard';
import { ShipmentDetailModal } from './components/ShipmentDetailModal';
import { WorldMapVisualizer } from './components/WorldMapVisualizer';
import { SecurityInspectorModal } from './components/SecurityInspectorModal';
import { OnTimePerformanceChart } from './components/OnTimePerformanceChart';
import { GpsTelematicsAdapter } from './components/GpsTelematicsAdapter';
import { AlertConfigModal } from './components/AlertConfigModal';
import { UserProfileModal } from './components/UserProfileModal';
import { LaunchOrderModal } from './components/LaunchOrderModal';
import { CommissionnairesHubModal } from './components/CommissionnairesHubModal';
import {
  IncotermFreightCalculatorModal,
  FreightQuotePayload,
} from './components/IncotermFreightCalculatorModal';
import {
  WhatsAppFloatingWidget,
  ExternalWhatsAppTrigger,
} from './components/WhatsAppFloatingWidget';
import { AiRouteModifierModal } from './components/AiRouteModifierModal';
import { EmailConfirmModal } from './components/EmailConfirmModal';

export default function App() {
  const [tenants] = useState<Tenant[]>(TENANTS);
  const [activeTenant, setActiveTenant] = useState<Tenant>(TENANTS[0]);
  const [userProfile, setUserProfile] = useState<UserProfile>(CURRENT_USER_PROFILE);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | TransportMode | 'delayed' | 'my_orders'>('all');
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [suggestedPrompt, setSuggestedPrompt] = useState<string | null>(null);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showLaunchOrderModal, setShowLaunchOrderModal] = useState(false);
  const [showCommissionnairesModal, setShowCommissionnairesModal] = useState(false);
  const [showIncotermModal, setShowIncotermModal] = useState(false);
  const [showAiRerouteModal, setShowAiRerouteModal] = useState(false);
  const [rerouteTargetShipment, setRerouteTargetShipment] = useState<Shipment | null>(null);
  const [selectedCommShipmentId, setSelectedCommShipmentId] = useState<string | undefined>(undefined);
  const [orderToast, setOrderToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isCompactGrid, setIsCompactGrid] = useState(true);
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);
  const [isDesktopChatCollapsed, setIsDesktopChatCollapsed] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [whatsappTrigger, setWhatsappTrigger] = useState<ExternalWhatsAppTrigger | null>(null);
  const [pendingFreightQuote, setPendingFreightQuote] = useState<FreightQuotePayload | null>(null);
  const [gmailUser, setGmailUser] = useState<FirebaseUser | null>(null);
  const [gmailToken, setGmailToken] = useState<string | null>(null);
  const [isSigningInGmail, setIsSigningInGmail] = useState(false);
  const [pendingEmailDraft, setPendingEmailDraft] = useState<EmailDraftPayload | null>(null);
  const [lastDispatchedEmail, setLastDispatchedEmail] = useState<DispatchedAlertEmail | null>(null);
  const [toastEmailDraft, setToastEmailDraft] = useState<EmailDraftPayload | null>(null);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  useEffect(() => {
    const unsubscribe = initGmailAuth(
      (user, token) => {
        setGmailUser(user);
        setGmailToken(token);
      },
      () => {
        setGmailToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleSignInGmail = async () => {
    setIsSigningInGmail(true);
    try {
      const result = await googleSignInForGmail();
      setGmailUser(result.user);
      setGmailToken(result.accessToken);
      return result;
    } catch (err) {
      console.error('Google Sign-In failed:', err);
      throw err;
    } finally {
      setIsSigningInGmail(false);
    }
  };

  const handleSignOutGmail = async () => {
    await logoutGmail();
    setGmailUser(null);
    setGmailToken(null);
  };

  // Load shipments for active tenant from backend API
  const fetchShipments = async (tenantId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/shipments?tenantId=${tenantId}`);
      if (res.ok) {
        const data = await res.json();
        setShipments(data.shipments || []);
      } else {
        // Fallback to local data
        setShipments(INITIAL_SHIPMENTS.filter((s) => s.tenantId === tenantId));
      }
    } catch (err) {
      console.warn('Backend unavailable, using initial data:', err);
      setShipments(INITIAL_SHIPMENTS.filter((s) => s.tenantId === tenantId));
    } finally {
      setLoading(false);
    }
  };

  // Load user profile from backend API
  const fetchUserProfile = async () => {
    try {
      const res = await fetch('/api/user/profile');
      if (res.ok) {
        const data = await res.json();
        if (data?.profile) {
          setUserProfile(data.profile);
        }
      }
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    fetchShipments(activeTenant.id);
    fetchUserProfile();
  }, [activeTenant.id]);

  const handleSelectTenant = (tenant: Tenant) => {
    setActiveTenant(tenant);
    setSelectedShipment(null);
  };

  const handleResetData = async () => {
    try {
      await fetch('/api/shipments/reset', { method: 'POST' });
    } catch (e) {
      // ignore
    }
    fetchShipments(activeTenant.id);
    fetchUserProfile();
  };

  const handlePlanApproved = (_shipmentId: string, _planId: string) => {
    fetchShipments(activeTenant.id);
  };

  const handleAskAtlas = (promptText: string) => {
    setSuggestedPrompt(promptText);
    setIsMobileChatOpen(true);
    if (isDesktopChatCollapsed) {
      setIsDesktopChatCollapsed(false);
    }
  };

  const handleOrderLaunched = (newShipment: Shipment) => {
    setShipments((prev) => [newShipment, ...prev]);
    setUserProfile((prev) => ({
      ...prev,
      ordersLaunchedCount: prev.ordersLaunchedCount + 1,
    }));
    const recipient = gmailUser?.email || userProfile.email;
    setToastEmailDraft(
      buildOrderConfirmationEmailDraft({
        tenant: activeTenant,
        shipment: newShipment,
        to: recipient,
        launchedBy: userProfile.fullName,
      })
    );
    setOrderToast(
      `Ordre de transport ${newShipment.id} (${newShipment.referenceClient}) lancé avec succès par ${userProfile.fullName} !`
    );
    setSelectedShipment(newShipment);
  };

  const handleUpdateProfile = async (updated: UserProfile) => {
    setUserProfile(updated);
    try {
      await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: updated }),
      });
    } catch (e) {
      // ignore
    }
  };

  const handleOpenAiReroute = (shipment?: Shipment) => {
    const target = shipment || selectedShipment || shipments[0] || null;
    setRerouteTargetShipment(target);
    setShowAiRerouteModal(true);
  };

  const handleRerouteApplied = (updatedShipment: Shipment) => {
    setShipments((prev) =>
      prev.map((s) => (s.id === updatedShipment.id ? updatedShipment : s))
    );
    if (selectedShipment?.id === updatedShipment.id) {
      setSelectedShipment(updatedShipment);
    }
    const recipient = gmailUser?.email || userProfile.email;
    setToastEmailDraft(
      buildRerouteNotificationEmailDraft({
        tenant: activeTenant,
        shipment: updatedShipment,
        to: recipient,
      })
    );
    setOrderToast(
      `Itinéraire IA pour le conteneur ${updatedShipment.id} validé avec succès (${updatedShipment.activeAiReroute?.summary || 'Nouveau tracé'}) !`
    );
  };

  const handleSendShipmentEmailAlert = (shipment: Shipment) => {
    const recipient = gmailUser?.email || userProfile.email;
    const draft = buildShipmentAlertEmailDraft({
      tenant: activeTenant,
      shipment,
      to: recipient,
    });
    setPendingEmailDraft(draft);
  };

  const handleTriggerWhatsApp = (text = '', shipmentId?: string, autoSend = false) => {
    setWhatsappTrigger({
      text,
      shipmentId,
      autoSend,
      nonce: Date.now(),
    });
  };

  // Count orders launched by this user
  const myOrdersCount = shipments.filter(
    (s) =>
      s.launchedBy?.toLowerCase() === userProfile.fullName.toLowerCase() ||
      s.launchedBy?.includes('Ariel')
  ).length;

  // Filter shipments
  const filteredShipments = shipments.filter((s) => {
    const matchesSearch =
      s.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.referenceClient.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.carrier.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.origin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.destination.name.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'delayed') return s.delayHours > 0 || s.alertSeverity !== 'none';
    if (selectedFilter === 'my_orders') {
      return (
        s.launchedBy?.toLowerCase() === userProfile.fullName.toLowerCase() ||
        s.launchedBy?.includes('Ariel')
      );
    }
    return s.mode === selectedFilter;
  });

  // Calculate live KPI metrics
  const totalShipments = shipments.length;
  const delayedCount = shipments.filter((s) => s.delayHours > 0).length;
  const criticalCount = shipments.filter((s) => s.alertSeverity === 'critical').length;
  const onTimeCount = totalShipments - delayedCount;
  const onTimePercentage = totalShipments > 0 ? Math.round((onTimeCount / totalShipments) * 100) : 100;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Demo Key Quota Defense Banner */}
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Navbar */}
      <Navbar
        tenants={tenants}
        activeTenant={activeTenant}
        userProfile={userProfile}
        onSelectTenant={handleSelectTenant}
        onResetData={handleResetData}
        onOpenTenantInfo={() => setShowSecurityModal(true)}
        onOpenAlertConfig={() => setShowAlertModal(true)}
        onOpenProfile={() => setShowProfileModal(true)}
        onOpenLaunchOrder={() => setShowLaunchOrderModal(true)}
        onOpenCommissionnaires={() => {
          setSelectedCommShipmentId(undefined);
          setShowCommissionnairesModal(true);
        }}
        onOpenIncotermCalculator={() => setShowIncotermModal(true)}
        onOpenAiReroute={() => handleOpenAiReroute()}
        onOpenWhatsApp={() => handleTriggerWhatsApp('', undefined, false)}
        gmailConnectedEmail={gmailUser && gmailToken ? gmailUser.email : null}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Toast notification when a new order is launched or route updated */}
        {orderToast && (
          <div className="bg-gradient-to-r from-emerald-950/90 via-slate-900 to-cyan-950/90 border border-emerald-500/50 p-4 rounded-2xl shadow-xl flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-200 animate-fadeIn">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                <Rocket className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-white block">Confirmation Opérationnelle</span>
                <span>{orderToast}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {toastEmailDraft && (
                <button
                  type="button"
                  onClick={() => setPendingEmailDraft(toastEmailDraft)}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg transition flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Recevoir dans ma boîte mail</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setOrderToast(null);
                  setToastEmailDraft(null);
                }}
                className="text-slate-400 hover:text-white p-1 rounded"
              >
                &times;
              </button>
            </div>
          </div>
        )}

        {/* User Profile & Quick Command Dispatch Bar */}
        <div className="bg-slate-900 border border-slate-800 hover:border-slate-750 p-4 rounded-2xl shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4 transition">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center text-slate-950 font-extrabold text-base shadow-md">
                {userProfile.avatarInitials || 'AA'}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-slate-900" />
            </div>

            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-white">
                  Profil Opérateur : {userProfile.fullName}
                </span>
                <span className="text-[10px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.2 rounded-full font-medium">
                  {userProfile.title}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap">
                <span>Plafond autorisé : <strong className="text-emerald-400 font-mono">{userProfile.authorizationLimitEur.toLocaleString('fr-FR')} €</strong></span>
                <span>•</span>
                <span>Commandes actives sous votre signature : <strong className="text-cyan-300 font-mono">{myOrdersCount}</strong></span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end md:self-center flex-wrap">
            <button
              type="button"
              onClick={() => {
                document
                  .getElementById('global-network-map-section')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-white bg-sky-950/40 hover:bg-sky-900/50 px-3.5 py-2 rounded-xl border border-sky-500/40 transition whitespace-nowrap shrink-0"
            >
              <Globe2 className="w-3.5 h-3.5 text-sky-400" />
              <span>Carte Ports & Aéroports</span>
            </button>

            <button
              type="button"
              onClick={() => setShowIncotermModal(true)}
              className="flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-white bg-cyan-950/40 hover:bg-cyan-900/50 px-3.5 py-2 rounded-xl border border-cyan-500/40 transition whitespace-nowrap shrink-0"
            >
              <Calculator className="w-3.5 h-3.5 text-cyan-400" />
              <span>Calculateur Fret & Incoterms</span>
            </button>

            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 px-3.5 py-2 rounded-xl border border-slate-700/80 transition whitespace-nowrap shrink-0"
            >
              <User className="w-3.5 h-3.5 text-cyan-400" />
              <span>Gérer le Profil</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLaunchOrderModal(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs px-4 py-2 rounded-xl shadow-lg shadow-cyan-500/20 border border-cyan-300/40 transition active:scale-95 whitespace-nowrap shrink-0"
            >
              <Rocket className="w-4 h-4 text-slate-950" />
              <span>+ Lancer une Commande</span>
            </button>
          </div>
        </div>

        {/* Tenant Header & Operational KPIs Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider bg-blue-500/20 text-cyan-400 px-2.5 py-1 rounded-full border border-cyan-500/30">
                  Tour de Contrôle Opérationnelle
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  • Locataire : <strong className="text-white">{activeTenant.name}</strong>
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-2">
                Suivi Logistique & Supervision Atlas
              </h1>
              <p className="text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
                Connecté au compte <span className="text-cyan-300 font-semibold">{activeTenant.name}</span> ({activeTenant.industry}). Atlas analyse vos chaînes d'approvisionnement mondiales, anticipe les ruptures et sécurise vos délais d'acheminement.
              </p>
            </div>

            {/* Quick KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
              <div className="bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                  <span>Expéditions</span>
                  <PackageCheck className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="text-2xl font-bold text-white font-mono">{totalShipments}</div>
                <span className="text-[10px] text-slate-400">Flux actifs suivis</span>
              </div>

              <div className="bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                  <span>Ponctualité</span>
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-bold text-emerald-400 font-mono">
                  {onTimePercentage}%
                </div>
                <span className="text-[10px] text-emerald-500/80">Respect des ETA</span>
              </div>

              <div className="bg-slate-900/80 p-3.5 rounded-2xl border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                  <span>Retards Gérés</span>
                  <Clock className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-2xl font-bold text-amber-300 font-mono">{delayedCount}</div>
                <span className="text-[10px] text-slate-400">Aléas en cours</span>
              </div>

              <div
                onClick={() => setShowAlertModal(true)}
                className="bg-slate-900/80 hover:bg-slate-850 p-3.5 rounded-2xl border border-slate-800 hover:border-red-500/40 transition cursor-pointer group"
                title="Cliquer pour configurer les alertes e-mail"
              >
                <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                  <span className="group-hover:text-red-300 transition">Alertes Critiques</span>
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                </div>
                <div className="text-2xl font-bold text-red-400 font-mono">{criticalCount}</div>
                <span className="text-[10px] text-amber-400 flex items-center gap-1 mt-0.5">
                  <span>Abonnement E-mail &rarr;</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 30-Day On-Time Performance Trend Chart (Recharts) */}
        <OnTimePerformanceChart activeTenant={activeTenant} />

        {/* Dual Column Layout: Tracking & Visualizer on Left, Interactive Atlas on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT SECTION: Map & Shipment Cards */}
          <div className={`${isDesktopChatCollapsed ? 'lg:col-span-12' : 'lg:col-span-7'} space-y-6 transition-all`}>
            {/* World Map Visualizer */}
            <WorldMapVisualizer
              shipments={shipments}
              selectedShipmentId={selectedShipment?.id}
              onSelectShipment={(id) => {
                const s = shipments.find((item) => item.id === id);
                if (s) setSelectedShipment(s);
              }}
              onOpenAiReroute={handleOpenAiReroute}
              onOpenIncotermCalculator={() => setShowIncotermModal(true)}
              onOpenWhatsApp={(msg) => handleTriggerWhatsApp(msg, undefined, true)}
            />

            {/* GPS Telematics Adapter Module */}
            <GpsTelematicsAdapter
              shipments={shipments}
              selectedShipmentId={selectedShipment?.id}
              onSelectShipment={(id) => {
                const s = shipments.find((item) => item.id === id);
                if (s) setSelectedShipment(s);
              }}
              onAskAtlas={handleAskAtlas}
              onGpsPingSuccess={() => fetchShipments(activeTenant.id)}
              onOpenAiReroute={handleOpenAiReroute}
            />

            {/* Filter and Search Bar */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Search */}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher par N° de suivi, référence, origine, port..."
                    className="w-full bg-slate-850 text-white placeholder-slate-400 text-xs pl-10 pr-4 py-2.5 rounded-xl border border-slate-750 focus:outline-none focus:border-cyan-500 transition"
                  />
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none text-xs">
                  <button
                    onClick={() => setSelectedFilter('all')}
                    className={`px-3 py-1.5 rounded-xl font-medium transition ${
                      selectedFilter === 'all'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
                    }`}
                  >
                    Tous ({shipments.length})
                  </button>

                  <button
                    onClick={() => setSelectedFilter('sea')}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-medium transition ${
                      selectedFilter === 'sea'
                        ? 'bg-cyan-600 text-white shadow-sm'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
                    }`}
                  >
                    <Ship className="w-3.5 h-3.5" />
                    <span>Maritime</span>
                  </button>

                  <button
                    onClick={() => setSelectedFilter('air')}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-medium transition ${
                      selectedFilter === 'air'
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
                    }`}
                  >
                    <Plane className="w-3.5 h-3.5" />
                    <span>Aérien</span>
                  </button>

                  <button
                    onClick={() => setSelectedFilter('road')}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-medium transition ${
                      selectedFilter === 'road'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
                    }`}
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>Routier</span>
                  </button>

                  <button
                    onClick={() => setSelectedFilter('delayed')}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-medium transition ${
                      selectedFilter === 'delayed'
                        ? 'bg-red-600 text-white shadow-sm'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    <span>Retards ({delayedCount})</span>
                  </button>

                  <button
                    onClick={() => setSelectedFilter('my_orders')}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-medium transition ${
                      selectedFilter === 'my_orders'
                        ? 'bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-400/40'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
                    }`}
                  >
                    <User className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Mes Commandes ({myOrdersCount})</span>
                  </button>
                </div>

                {/* Density Switcher: Compact Grid vs Expanded List */}
                <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700/80 shrink-0 self-end sm:self-auto">
                  <button
                    onClick={() => setIsCompactGrid(true)}
                    className={`p-1.5 rounded-lg transition ${
                      isCompactGrid
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                    title="Vue grille compacte (optimisée mobile/tablette)"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setIsCompactGrid(false)}
                    className={`p-1.5 rounded-lg transition ${
                      !isCompactGrid
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                    title="Vue liste étendue"
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Shipment Cards Grid */}
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                <span>
                  Affichage de <strong>{filteredShipments.length}</strong> expédition(s) pour{' '}
                  <strong className="text-slate-200">{activeTenant.name}</strong>
                </span>
                <span className="text-[11px] text-cyan-400">
                  Isolation Multi-Locataires Active
                </span>
              </div>

              {filteredShipments.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-400">
                  <PackageCheck className="w-10 h-10 mx-auto text-slate-600 mb-2" />
                  <p className="text-sm font-semibold text-slate-300">
                    Aucune expédition ne correspond aux critères
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Essayez de réinitialiser la recherche ou de changer de filtre.
                  </p>
                </div>
              ) : (
                <div
                  className={`grid gap-3 sm:gap-4 ${
                    isCompactGrid ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {filteredShipments.map((s) => (
                    <ShipmentCard
                      key={s.id}
                      shipment={s}
                      isCompact={isCompactGrid}
                      onSelect={(shipment) => setSelectedShipment(shipment)}
                      onAskAtlas={handleAskAtlas}
                      onOpenCommissionnaireForShipment={(s) => {
                        setSelectedCommShipmentId(s.id);
                        setShowCommissionnairesModal(true);
                      }}
                      onOpenAiReroute={handleOpenAiReroute}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* DESKTOP ATLAS CHAT (Sticky column, collapsible) */}
          {!isDesktopChatCollapsed && (
            <div className="hidden lg:block lg:col-span-5 sticky top-20">
              <div className="h-[760px]">
                <AtlasChat
                  activeTenant={activeTenant}
                  shipments={shipments}
                  onSelectShipment={(id) => {
                    const s = shipments.find((item) => item.id === id);
                    if (s) setSelectedShipment(s);
                  }}
                  suggestedPrompt={suggestedPrompt}
                  onClearSuggestedPrompt={() => setSuggestedPrompt(null)}
                  onToggleCollapseDesktop={() => setIsDesktopChatCollapsed(true)}
                  isDesktopCollapsed={false}
                  onOpenAiReroute={handleOpenAiReroute}
                />
              </div>
            </div>
          )}
        </div>
      </main>

      {/* DESKTOP EXPAND CHAT FLOATING BUTTON (When desktop chat is collapsed) */}
      {isDesktopChatCollapsed && (
        <button
          onClick={() => setIsDesktopChatCollapsed(false)}
          className="hidden lg:flex fixed bottom-6 right-6 z-30 items-center gap-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white px-4 py-2.5 rounded-full shadow-2xl border border-cyan-400/40 text-xs font-semibold hover:scale-105 active:scale-95 transition-all"
        >
          <Bot className="w-4 h-4 text-white" />
          <span>Ouvrir Atlas IA</span>
        </button>
      )}

      {/* MOBILE FLOATING ACTION BUTTON (FAB) FOR ATLAS CHAT */}
      <div className="lg:hidden fixed bottom-5 right-4 z-40">
        <button
          onClick={() => setIsMobileChatOpen(true)}
          className="flex items-center gap-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white pl-3.5 pr-4 py-2.5 rounded-full shadow-2xl shadow-cyan-500/30 border border-cyan-400/40 active:scale-95 transition-all group"
          title="Ouvrir l'assistant Atlas"
        >
          <div className="relative">
            <div className="w-7 h-7 rounded-full bg-slate-900/60 flex items-center justify-center text-cyan-300">
              <Bot className="w-4 h-4" />
            </div>
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-400 rounded-full animate-ping" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-400 rounded-full border border-slate-900" />
          </div>
          <div className="text-left text-xs">
            <div className="font-bold flex items-center gap-1 leading-none">
              <span>Atlas IA</span>
              <span className="text-[10px] bg-cyan-400/20 text-cyan-200 px-1 py-0.2 rounded font-mono">
                Directives
              </span>
            </div>
            <span className="text-[10px] text-cyan-200 font-normal">
              Suivi & Retards
            </span>
          </div>
        </button>
      </div>

      {/* MOBILE RETRACTABLE ATLAS DRAWER / MODAL */}
      {isMobileChatOpen && (
        <div className="lg:hidden fixed inset-0 z-50 p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md flex flex-col justify-end sm:justify-center items-center animate-fadeIn">
          <div className="w-full max-w-lg h-[90vh] sm:h-[82vh] rounded-3xl overflow-hidden shadow-2xl border border-slate-700 bg-slate-900">
            <AtlasChat
              activeTenant={activeTenant}
              shipments={shipments}
              onSelectShipment={(id) => {
                const s = shipments.find((item) => item.id === id);
                if (s) {
                  setSelectedShipment(s);
                  setIsMobileChatOpen(false);
                }
              }}
              suggestedPrompt={suggestedPrompt}
              onClearSuggestedPrompt={() => setSuggestedPrompt(null)}
              onCloseMobile={() => setIsMobileChatOpen(false)}
              onOpenAiReroute={handleOpenAiReroute}
            />
          </div>
        </div>
      )}

      {/* Shipment Detail Modal */}
      <ShipmentDetailModal
        shipment={selectedShipment}
        onClose={() => setSelectedShipment(null)}
        onAskAtlas={handleAskAtlas}
        onPlanApproved={handlePlanApproved}
        onOpenCommissionnaire={(s) => {
          setSelectedCommShipmentId(s.id);
          setShowCommissionnairesModal(true);
        }}
        onOpenAiReroute={handleOpenAiReroute}
        onOpenWhatsApp={(msg, shipmentId) => handleTriggerWhatsApp(msg, shipmentId, true)}
        onSendEmailAlert={handleSendShipmentEmailAlert}
      />

      {/* Multi-Tenant Security Inspector Modal */}
      {showSecurityModal && (
        <SecurityInspectorModal
          activeTenant={activeTenant}
          onClose={() => setShowSecurityModal(false)}
        />
      )}

      {/* Alert Notification Configuration Modal */}
      <AlertConfigModal
        isOpen={showAlertModal}
        onClose={() => setShowAlertModal(false)}
        activeTenant={activeTenant}
        shipments={shipments}
        gmailUser={gmailUser}
        gmailToken={gmailToken}
        isSigningInGmail={isSigningInGmail}
        onSignInGmail={handleSignInGmail}
        onSignOutGmail={handleSignOutGmail}
        onRequestSendEmail={(draft) => setPendingEmailDraft(draft)}
        lastDispatchedEmail={lastDispatchedEmail}
      />

      {/* User Profile Modal (Ariel Ahomadegbe) */}
      <UserProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        userProfile={userProfile}
        onUpdateProfile={handleUpdateProfile}
        activeTenant={activeTenant}
        shipments={shipments}
        onOpenLaunchOrder={() => setShowLaunchOrderModal(true)}
        onSelectShipment={(s) => setSelectedShipment(s)}
      />

      {/* Launch Shipping Order Wizard / Modal */}
      <LaunchOrderModal
        isOpen={showLaunchOrderModal}
        onClose={() => setShowLaunchOrderModal(false)}
        userProfile={userProfile}
        activeTenant={activeTenant}
        onOrderLaunched={handleOrderLaunched}
        onAskAtlas={handleAskAtlas}
      />

      {/* Commissionnaires & Freight Forwarders Communications Hub */}
      <CommissionnairesHubModal
        isOpen={showCommissionnairesModal}
        onClose={() => {
          setShowCommissionnairesModal(false);
          setPendingFreightQuote(null);
        }}
        shipments={shipments}
        initialShipmentId={selectedCommShipmentId}
        initialQuote={pendingFreightQuote}
        onOpenShipmentDetail={(s) => setSelectedShipment(s)}
      />

      {/* Incoterm Freight Calculator Modal */}
      <IncotermFreightCalculatorModal
        isOpen={showIncotermModal}
        onClose={() => setShowIncotermModal(false)}
        shipments={shipments}
        onOpenCommissionnairesWithQuote={(quote) => {
          setPendingFreightQuote(quote);
          setShowIncotermModal(false);
          setShowCommissionnairesModal(true);
        }}
        onSendWhatsApp={(msg) => handleTriggerWhatsApp(msg, undefined, true)}
      />

      {/* AI Container Route Modifier Modal */}
      <AiRouteModifierModal
        isOpen={showAiRerouteModal}
        onClose={() => setShowAiRerouteModal(false)}
        shipment={rerouteTargetShipment}
        onRerouteApplied={handleRerouteApplied}
        onAskAtlas={handleAskAtlas}
        onSendWhatsApp={(msg, shipmentId) => handleTriggerWhatsApp(msg, shipmentId, true)}
      />

      {/* Floating WhatsApp Interactive Chat & Call Widget */}
      <WhatsAppFloatingWidget
        activeTenant={activeTenant}
        shipments={shipments}
        userProfile={userProfile}
        onOpenIncotermCalculator={() => setShowIncotermModal(true)}
        onOpenCommissionnaires={() => setShowCommissionnairesModal(true)}
        onSelectShipment={(id) => {
          const s = shipments.find((item) => item.id === id);
          if (s) setSelectedShipment(s);
        }}
        externalTrigger={whatsappTrigger}
      />

      {/* Mandatory Confirmation Modal before sending real Gmail messages */}
      <EmailConfirmModal
        draft={pendingEmailDraft}
        gmailUser={gmailUser}
        gmailToken={gmailToken}
        isSigningIn={isSigningInGmail}
        onSignInGmail={handleSignInGmail}
        onClose={() => setPendingEmailDraft(null)}
        onEmailSent={(record) => {
          setLastDispatchedEmail(record);
        }}
      />
    </div>
  );
}
