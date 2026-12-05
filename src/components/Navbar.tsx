import React from 'react';
import {
  ShieldCheck,
  Building2,
  ChevronDown,
  RotateCcw,
  Sparkles,
  Lock,
  Bell,
  Rocket,
  User,
  PlusCircle,
  MessageSquare,
  Truck,
  Calculator,
  Phone,
} from 'lucide-react';
import { Tenant, UserProfile } from '../data/supplyChainData';

interface NavbarProps {
  tenants: Tenant[];
  activeTenant: Tenant;
  userProfile: UserProfile;
  onSelectTenant: (tenant: Tenant) => void;
  onResetData: () => void;
  onOpenTenantInfo: () => void;
  onOpenAlertConfig: () => void;
  onOpenProfile: () => void;
  onOpenLaunchOrder: () => void;
  onOpenCommissionnaires: () => void;
  onOpenIncotermCalculator?: () => void;
  onOpenAiReroute?: () => void;
  onOpenWhatsApp?: () => void;
  unreadCommissionnaireCount?: number;
  gmailConnectedEmail?: string | null;
}

export const Navbar: React.FC<NavbarProps> = ({
  tenants,
  activeTenant,
  userProfile,
  onSelectTenant,
  onResetData,
  onOpenTenantInfo,
  onOpenAlertConfig,
  onOpenProfile,
  onOpenLaunchOrder,
  onOpenCommissionnaires,
  onOpenIncotermCalculator,
  onOpenAiReroute,
  onOpenWhatsApp,
  unreadCommissionnaireCount = 1,
  gmailConnectedEmail,
}) => {
  const [dropdownOpen, setDropdownOpen] = React.useState(false);

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand & Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 via-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20 ring-1 ring-blue-400/30">
              <span className="font-extrabold text-xl tracking-tight text-white">A</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                  ATLAS
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-blue-500/20 text-cyan-400 px-2 py-0.5 rounded-full border border-cyan-500/30">
                  Supply Chain Control
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Assistant IA & Tour de Contrôle Logistique Mondiale
              </p>
            </div>
          </div>

          {/* Active Tenant Switcher (Strict Multi-Tenancy demonstration) */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2.5 bg-slate-800 hover:bg-slate-750 px-3.5 py-2 rounded-lg border border-slate-700/80 hover:border-slate-600 transition-colors text-left"
                title="Changer de compte entreprise (Simulation Multi-Locataires)"
              >
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <div className="text-xs">
                  <div className="text-slate-400 font-medium flex items-center gap-1">
                    <Building2 className="w-3 h-3 text-cyan-400" />
                    <span>Compte Actif :</span>
                  </div>
                  <div className="font-semibold text-slate-100 max-w-[150px] sm:max-w-[190px] truncate">
                    {activeTenant.name}
                  </div>
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400 ml-1" />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl py-2 z-50">
                  <div className="px-3 py-2 border-b border-slate-700/60">
                    <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-400" />
                      Environnement Multi-Locataires
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Les données sont strictement isolées par entreprise.
                    </p>
                  </div>

                  <div className="p-1 space-y-1">
                    {tenants.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          onSelectTenant(t);
                          setDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors flex items-center justify-between ${
                          t.id === activeTenant.id
                            ? 'bg-blue-600/20 text-blue-300 font-semibold border border-blue-500/30'
                            : 'text-slate-300 hover:bg-slate-700/60'
                        }`}
                      >
                        <div>
                          <div className="font-medium text-white">{t.name}</div>
                          <div className="text-[11px] text-slate-400">{t.industry}</div>
                        </div>
                        {t.id === activeTenant.id && (
                          <span className="text-[10px] bg-blue-500 text-white px-1.5 py-0.5 rounded font-mono">
                            ACTIF
                          </span>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="px-3 py-2 border-t border-slate-700/60 text-[11px] text-slate-400">
                    Rôle actif : <span className="text-slate-200">{activeTenant.activeRole}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Alert Notification Configuration Button */}
            <button
              type="button"
              onClick={onOpenAlertConfig}
              className={`hidden sm:flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border transition whitespace-nowrap shrink-0 ${
                gmailConnectedEmail
                  ? 'text-emerald-300 hover:text-white bg-emerald-950/40 hover:bg-emerald-900/40 border-emerald-500/40'
                  : 'text-amber-300 hover:text-white bg-amber-950/40 hover:bg-amber-900/40 border-amber-600/40'
              }`}
              title={
                gmailConnectedEmail
                  ? `Gmail connecté (${gmailConnectedEmail}) — Alertes vers votre boîte mail`
                  : "Connecter Gmail et configurer les notifications d'alertes par e-mail"
              }
            >
              <Bell className={`w-3.5 h-3.5 ${gmailConnectedEmail ? 'text-emerald-400' : 'text-amber-400'}`} />
              <span className="hidden md:inline">
                {gmailConnectedEmail ? 'Alertes Gmail ✓' : 'Alertes E-mail'}
              </span>
            </button>

            {/* Quick security / tenant info */}
            <button
              onClick={onOpenTenantInfo}
              className="hidden lg:flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-800 px-3 py-2 rounded-lg border border-slate-700/60 transition"
              title="Consulter les règles d'isolation multi-locataires"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Isolation RGPD</span>
            </button>

            {/* Incoterm Freight Calculator Button */}
            {onOpenIncotermCalculator && (
              <button
                type="button"
                onClick={onOpenIncotermCalculator}
                className="hidden sm:flex items-center gap-1.5 text-xs text-cyan-300 hover:text-white bg-cyan-950/50 hover:bg-cyan-900/60 px-3 py-2 rounded-lg border border-cyan-500/40 transition shadow-sm whitespace-nowrap shrink-0"
                title="Calculateur de fret par Incoterm 2020"
              >
                <Calculator className="w-3.5 h-3.5 text-cyan-400" />
                <span>Calcul Fret Incoterm</span>
              </button>
            )}

            {/* AI Route Modifier Button */}
            {onOpenAiReroute && (
              <button
                onClick={onOpenAiReroute}
                className="hidden xl:flex items-center gap-1.5 text-xs text-emerald-300 hover:text-white bg-emerald-950/50 hover:bg-emerald-900/60 px-3 py-2 rounded-lg border border-emerald-500/40 transition shadow-sm font-semibold"
                title="Modifier le trajet des conteneurs avec l'IA"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>Trajet IA</span>
              </button>
            )}

            {/* Direct Interactive WhatsApp Chat & Call Button */}
            {onOpenWhatsApp ? (
              <button
                type="button"
                onClick={onOpenWhatsApp}
                className="hidden md:flex items-center gap-1.5 text-xs text-emerald-300 hover:text-white bg-emerald-950/60 hover:bg-emerald-900/80 px-3 py-2 rounded-lg border border-emerald-500/40 transition shadow-sm"
                title="Ouvrir le chat WhatsApp interactif (+229 01 96 41 18 01)"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                <span>WhatsApp Direct</span>
              </button>
            ) : (
              <a
                href="https://wa.me/2290196411801"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:flex items-center gap-1.5 text-xs text-emerald-300 hover:text-white bg-emerald-950/60 hover:bg-emerald-900/80 px-3 py-2 rounded-lg border border-emerald-500/40 transition shadow-sm"
                title="Passer un appel WhatsApp direct à Ariel Ahomadegbe (+229 01 96 41 18 01)"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                <span>Appel WhatsApp</span>
              </a>
            )}

            {/* Commissionnaires & Freight Forwarders Communications Button */}
            <button
              onClick={onOpenCommissionnaires}
              className="flex items-center gap-1.5 text-xs text-indigo-300 hover:text-white bg-indigo-950/50 hover:bg-indigo-900/60 px-3 py-2 rounded-lg border border-indigo-500/40 transition shadow-sm"
              title="Messagerie directe & Liaisons Commissionnaires de transport"
            >
              <div className="relative">
                <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                {unreadCommissionnaireCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                )}
              </div>
              <span className="hidden sm:inline font-medium">Commissionnaires</span>
            </button>

            {/* LAUNCH ORDER BUTTON (Primary Call-to-Action) */}
            <button
              onClick={onOpenLaunchOrder}
              className="flex items-center gap-1.5 bg-gradient-to-r from-cyan-400 via-cyan-500 to-blue-600 hover:from-cyan-300 hover:to-blue-500 text-slate-950 font-bold px-3 sm:px-3.5 py-2 rounded-lg shadow-lg shadow-cyan-500/25 border border-cyan-300/40 text-xs transition active:scale-95 group"
              title="Lancer une nouvelle commande de fret"
            >
              <Rocket className="w-3.5 h-3.5 text-slate-950 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              <span className="hidden xs:inline">Lancer une Commande</span>
              <span className="xs:hidden">Commande</span>
            </button>

            {/* USER PROFILE BUTTON (Ariel Ahomadegbe) */}
            <button
              onClick={onOpenProfile}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-750 px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-cyan-500/50 transition group text-left"
              title="Consulter et modifier votre profil utilisateur (Ariel Ahomadegbe)"
            >
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-slate-950 font-bold text-xs shadow-sm">
                {userProfile.avatarInitials || 'AA'}
              </div>
              <div className="hidden md:block leading-tight">
                <div className="text-xs font-semibold text-white group-hover:text-cyan-300 transition flex items-center gap-1">
                  <span>{userProfile.fullName.split(' ')[0]} {userProfile.fullName.split(' ')[1]?.[0]}.</span>
                </div>
                <div className="text-[10px] text-slate-400 truncate max-w-[100px]">
                  {userProfile.title.split(' ')[0]} Logistique
                </div>
              </div>
            </button>

            {/* Reset simulation data */}
            <button
              onClick={onResetData}
              className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg border border-slate-700/60 transition"
              title="Réinitialiser les statuts et alertes de fret"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
