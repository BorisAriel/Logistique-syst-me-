import React, { useState } from 'react';
import {
  X,
  User,
  ShieldCheck,
  Building2,
  Mail,
  Phone,
  Briefcase,
  Award,
  CheckCircle2,
  PlusCircle,
  Ship,
  Plane,
  Truck,
  Train,
  Radio,
  Bell,
  ExternalLink,
  Save,
  Check,
  ChevronRight,
  Package,
} from 'lucide-react';
import {
  UserProfile,
  Tenant,
  Shipment,
  TransportMode,
} from '../data/supplyChainData';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  onUpdateProfile: (updated: UserProfile) => void;
  activeTenant: Tenant;
  shipments: Shipment[];
  onOpenLaunchOrder: () => void;
  onSelectShipment: (shipment: Shipment) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  onUpdateProfile,
  activeTenant,
  shipments,
  onOpenLaunchOrder,
  onSelectShipment,
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'preferences' | 'orders'>('profile');
  const [formData, setFormData] = useState<UserProfile>(userProfile);
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!isOpen) return null;

  // Filter orders launched by this user
  const userOrders = shipments.filter(
    (s) => s.launchedBy?.toLowerCase() === userProfile.fullName.toLowerCase() || s.launchedBy?.includes('Ariel')
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(formData);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const getModeIcon = (mode: TransportMode) => {
    switch (mode) {
      case 'sea':
        return <Ship className="w-4 h-4 text-cyan-400" />;
      case 'air':
        return <Plane className="w-4 h-4 text-sky-400" />;
      case 'road':
        return <Truck className="w-4 h-4 text-amber-400" />;
      case 'rail':
        return <Train className="w-4 h-4 text-emerald-400" />;
      default:
        return <Ship className="w-4 h-4 text-cyan-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-slate-900 border border-slate-750 w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header with avatar banner */}
        <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 border-b border-slate-800 p-5 sm:p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            {/* Avatar Initials Badge */}
            <div className="relative">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-2xl sm:text-3xl shadow-xl shadow-cyan-500/20 ring-2 ring-cyan-400/40">
                {userProfile.avatarInitials || 'AA'}
              </div>
              <span className="absolute -bottom-1 -right-1 p-1 bg-emerald-500 rounded-full border-2 border-slate-900" title="Profil Actif">
                <CheckCircle2 className="w-3.5 h-3.5 text-slate-950" />
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {userProfile.fullName}
                </h2>
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded-full border border-cyan-500/40">
                  {userProfile.badgeLevel || 'Signataire Certifié'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-cyan-200/90 font-medium flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-cyan-400" />
                <span>{userProfile.title}</span>
              </p>
              <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
                <span className="flex items-center gap-1 text-slate-300">
                  <Building2 className="w-3.5 h-3.5 text-blue-400" />
                  <span>{activeTenant.name}</span>
                </span>
                <span>•</span>
                <span className="text-slate-400">{userProfile.department}</span>
              </div>
            </div>

            {/* Quick action: Launch order button right in header */}
            <div className="sm:ml-auto mt-2 sm:mt-0">
              <button
                onClick={() => {
                  onClose();
                  onOpenLaunchOrder();
                }}
                className="w-full sm:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 hover:text-slate-950 font-bold px-4 py-2.5 rounded-xl shadow-lg shadow-cyan-500/20 border border-cyan-300/40 text-xs transition active:scale-95"
              >
                <PlusCircle className="w-4 h-4 text-slate-950" />
                <span>Lancer une Commande</span>
              </button>
            </div>
          </div>

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5">
            <div className="bg-slate-900/90 border border-slate-800/90 p-2.5 rounded-xl">
              <span className="text-[10px] text-slate-400 block">Commandes Initiées</span>
              <span className="text-base font-bold text-white font-mono">{userProfile.ordersLaunchedCount}</span>
            </div>
            <div className="bg-slate-900/90 border border-slate-800/90 p-2.5 rounded-xl">
              <span className="text-[10px] text-slate-400 block">Plafond de Signature</span>
              <span className="text-base font-bold text-emerald-400 font-mono">
                {userProfile.authorizationLimitEur.toLocaleString('fr-FR')} €
              </span>
            </div>
            <div className="bg-slate-900/90 border border-slate-800/90 p-2.5 rounded-xl">
              <span className="text-[10px] text-slate-400 block">Mode Favori</span>
              <span className="text-xs font-semibold text-cyan-300 uppercase flex items-center gap-1 mt-0.5">
                {getModeIcon(userProfile.preferences.preferredMode)}
                <span>{userProfile.preferences.preferredMode}</span>
              </span>
            </div>
            <div className="bg-slate-900/90 border border-slate-800/90 p-2.5 rounded-xl">
              <span className="text-[10px] text-slate-400 block">Balise IoT Auto</span>
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1 mt-0.5">
                <Radio className="w-3 h-3" />
                <span>{userProfile.preferences.autoAssignGpsBeacon ? 'Activée' : 'Manuelle'}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 bg-slate-900/60 px-6 text-xs font-medium">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-3 px-3 border-b-2 transition flex items-center gap-2 ${
              activeTab === 'profile'
                ? 'border-cyan-400 text-cyan-300 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Profil & Identité</span>
          </button>
          <button
            onClick={() => setActiveTab('preferences')}
            className={`py-3 px-3 border-b-2 transition flex items-center gap-2 ${
              activeTab === 'preferences'
                ? 'border-cyan-400 text-cyan-300 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Préférences & Dispatch</span>
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`py-3 px-3 border-b-2 transition flex items-center gap-2 ${
              activeTab === 'orders'
                ? 'border-cyan-400 text-cyan-300 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Mes Commandes ({userOrders.length})</span>
          </button>
        </div>

        {/* Modal Body / Tab Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {activeTab === 'profile' && (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Nom Complet & Prénom
                  </label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full bg-slate-800 text-white text-xs px-3 py-2 rounded-xl border border-slate-700 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Email Professionnel
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full bg-slate-800 text-white text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-700 focus:outline-none focus:border-cyan-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Fonction / Titre
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full bg-slate-800 text-white text-xs px-3 py-2 rounded-xl border border-slate-700 focus:outline-none focus:border-cyan-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Ligne Directe & WhatsApp (+2290196411801)
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full bg-slate-800 text-white text-xs pl-9 pr-20 py-2 rounded-xl border border-slate-700 focus:outline-none focus:border-emerald-500 font-mono"
                    />
                    <a
                      href="https://wa.me/2290196411801"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1"
                      title="Lancer l'appel WhatsApp vers +2290196411801"
                    >
                      <Phone className="w-3 h-3" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Département / Direction
                  </label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full bg-slate-800 text-white text-xs px-3 py-2 rounded-xl border border-slate-700 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Plafond d'Engagement Financier par Ordre (€)
                  </label>
                  <input
                    type="number"
                    value={formData.authorizationLimitEur}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        authorizationLimitEur: parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="w-full bg-slate-800 text-white text-xs px-3 py-2 rounded-xl border border-slate-700 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              {/* Accreditations card */}
              <div className="bg-slate-850 p-4 rounded-2xl border border-slate-750 flex items-start gap-3">
                <Award className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-white">
                    Habilitation Signataire & Protocoles Douaniers OEA
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Le profil de <strong>{formData.fullName}</strong> dispose de la certification OEA (Opérateur Économique Agréé) et IATA DGR pour ordonnancer des flux aériens, maritimes et terrestres sans restriction d'escale sur le compte <strong>{activeTenant.name}</strong>.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-400">
                  {saveSuccess && (
                    <span className="text-emerald-400 flex items-center gap-1 font-semibold">
                      <Check className="w-4 h-4" /> Profil mis à jour avec succès.
                    </span>
                  )}
                </span>
                <button
                  type="submit"
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-4 py-2 rounded-xl transition shadow-md"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Enregistrer le Profil</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'preferences' && (
            <div className="space-y-5">
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-200">
                  Mode de Transport Préféré pour vos Commandes
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(['sea', 'air', 'road', 'rail'] as TransportMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          preferences: { ...formData.preferences, preferredMode: mode },
                        })
                      }
                      className={`p-3 rounded-xl border text-xs font-medium flex flex-col items-center gap-2 transition ${
                        formData.preferences.preferredMode === mode
                          ? 'bg-blue-600/20 border-blue-500 text-white font-bold'
                          : 'bg-slate-800 border-slate-700/80 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {getModeIcon(mode)}
                      <span className="capitalize">
                        {mode === 'sea'
                          ? 'Maritime 🚢'
                          : mode === 'air'
                          ? 'Aérien ✈️'
                          : mode === 'road'
                          ? 'Routier 🚛'
                          : 'Ferroviaire 🚆'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Hub d'Origine par Défaut
                  </label>
                  <input
                    type="text"
                    value={formData.preferences.defaultOrigin}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        preferences: { ...formData.preferences, defaultOrigin: e.target.value },
                      })
                    }
                    className="w-full bg-slate-800 text-white text-xs px-3 py-2 rounded-xl border border-slate-700 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Hub de Réception / Destination par Défaut
                  </label>
                  <input
                    type="text"
                    value={formData.preferences.defaultDestination}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        preferences: {
                          ...formData.preferences,
                          defaultDestination: e.target.value,
                        },
                      })
                    }
                    className="w-full bg-slate-800 text-white text-xs px-3 py-2 rounded-xl border border-slate-700 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between p-3.5 bg-slate-850 rounded-xl border border-slate-750">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-cyan-400" />
                      Affectation Automatique de Balise GPS / IoT
                    </span>
                    <p className="text-[11px] text-slate-400">
                      Génère un capteur satellite temps réel (Iridium/Galileo) pour chaque ordre créé.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.preferences.autoAssignGpsBeacon}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        preferences: {
                          ...formData.preferences,
                          autoAssignGpsBeacon: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 bg-slate-900 border-slate-700"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-slate-850 rounded-xl border border-slate-750">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-amber-400" />
                      Alerte Immédiate par E-mail pour vos Commandes
                    </span>
                    <p className="text-[11px] text-slate-400">
                      Envoi d'un récapitulatif avec les coordonnées GPS dès le lancement du fret.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.preferences.urgentDispatchEmail}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        preferences: {
                          ...formData.preferences,
                          urgentDispatchEmail: e.target.checked,
                        },
                      })
                    }
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 bg-slate-900 border-slate-700"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end pt-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold px-4 py-2 rounded-xl transition shadow-md"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Enregistrer les Préférences</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                    Historique des Ordres & Commandes Initiés
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Expéditions créées et ordonnancées sous la signature d'<strong>{userProfile.fullName}</strong>.
                  </p>
                </div>
                <button
                  onClick={() => {
                    onClose();
                    onOpenLaunchOrder();
                  }}
                  className="flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs font-semibold px-3 py-1.5 rounded-xl hover:from-blue-500 hover:to-cyan-500 transition shadow-md"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Lancer une Commande</span>
                </button>
              </div>

              {userOrders.length === 0 ? (
                <div className="text-center py-8 bg-slate-850 rounded-2xl border border-slate-800">
                  <Package className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                  <p className="text-xs text-slate-300 font-semibold">
                    Aucune commande lancée directement sous ce compte pour le moment.
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Cliquez sur "Lancer une Commande" pour générer votre premier ordre de transport.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {userOrders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-slate-850 hover:bg-slate-800 p-3.5 rounded-2xl border border-slate-750 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="p-1 rounded bg-slate-900 border border-slate-700">
                            {getModeIcon(order.mode)}
                          </span>
                          <span className="font-mono font-bold text-xs text-white">
                            {order.id}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            ({order.referenceClient})
                          </span>
                          {order.orderValueEur && (
                            <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-1.5 py-0.2 rounded font-mono">
                              {order.orderValueEur.toLocaleString('fr-FR')} €
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-slate-300 flex items-center gap-1.5">
                          <span>{order.origin.name.split('(')[0]}</span>
                          <ChevronRight className="w-3 h-3 text-slate-500" />
                          <span>{order.destination.name.split('(')[0]}</span>
                          <span className="text-slate-400">({order.carrier.name})</span>
                        </div>

                        <div className="text-[10px] text-slate-400">
                          Date ordre : {order.orderCreatedAt || '04 Octobre 2026'} • ETA : {order.estimatedEta.split('(')[0]}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <button
                          onClick={() => {
                            onClose();
                            onSelectShipment(order);
                          }}
                          className="flex items-center gap-1 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 bg-cyan-950/50 hover:bg-cyan-900/50 border border-cyan-800/40 px-3 py-1.5 rounded-xl transition"
                        >
                          <span>Suivre le Fret</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            <span>Session sécurisée : {userProfile.email}</span>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-medium transition"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
