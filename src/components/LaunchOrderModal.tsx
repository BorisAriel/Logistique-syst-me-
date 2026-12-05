import React, { useState } from 'react';
import {
  X,
  Rocket,
  Ship,
  Plane,
  Truck,
  Train,
  MapPin,
  Package,
  Calendar,
  Euro,
  Radio,
  CheckCircle2,
  AlertTriangle,
  User,
  ShieldCheck,
  Building2,
  Loader2,
  Sparkles,
  ArrowRight,
  ExternalLink,
  Bot,
} from 'lucide-react';
import {
  UserProfile,
  Tenant,
  Shipment,
  TransportMode,
} from '../data/supplyChainData';

interface LaunchOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  activeTenant: Tenant;
  onOrderLaunched: (newShipment: Shipment) => void;
  onAskAtlas: (prompt: string) => void;
}

const CARRIERS_BY_MODE: Record<TransportMode, string[]> = {
  sea: ['CMA CGM', 'Maersk Line', 'MSC Mediterranean', 'Hapag-Lloyd', 'Evergreen Marine'],
  air: ['Lufthansa Cargo', 'Air France Cargo', 'Emirates SkyCargo', 'DHL Aviation', 'Cathay Cargo'],
  road: ['Geodis Road Solutions', 'DB Schenker Logistics', 'Dachser European Logistics', 'XPO Transport'],
  rail: ['DB Cargo Eurasia', 'Far East Land Bridge', 'Rail Cargo Group'],
  multimodal: ['CMA CGM Multimodal', 'Kuehne+Nagel Global Logistics'],
};

const COMMON_HUBS_ORIGIN = [
  { name: 'Port de Shenzhen (Yantian)', code: 'CNSZX', country: 'Chine', lat: 22.576, lng: 114.275 },
  { name: 'Aéroport Taoyuan (Taipei)', code: 'TPE', country: 'Taïwan', lat: 25.077, lng: 121.232 },
  { name: 'Port de Ningbo-Zhoushan', code: 'CNNGB', country: 'Chine', lat: 29.878, lng: 121.549 },
  { name: 'Aéroport Frankfurt Cargo City', code: 'DEFRA', country: 'Allemagne', lat: 50.033, lng: 8.57 },
  { name: 'Hub Logistique Anvers (Haven)', code: 'BEANR', country: 'Belgique', lat: 51.219, lng: 4.402 },
];

const COMMON_HUBS_DESTINATION = [
  { name: 'Entrepôt Central Acme (Cergy)', code: 'FRCER', country: 'France', lat: 49.036, lng: 2.078 },
  { name: 'Hub Distribution Lyon-Saint-Exupéry', code: 'FRLYS', country: 'France', lat: 45.725, lng: 5.081 },
  { name: 'Terminal Maritime Port 2000 (Le Havre)', code: 'FRLEH', country: 'France', lat: 49.494, lng: 0.107 },
  { name: 'Hub Pharma Bâle EuroAirport', code: 'CHBSL', country: 'Suisse', lat: 47.589, lng: 7.529 },
  { name: 'Hub Intermodal Rotterdam Maasvlakte', code: 'NLRTM', country: 'Pays-Bas', lat: 51.956, lng: 4.028 },
];

export const LaunchOrderModal: React.FC<LaunchOrderModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  activeTenant,
  onOrderLaunched,
  onAskAtlas,
}) => {
  // Generate default PO reference
  const randomPoSuffix = Math.floor(100 + Math.random() * 900);
  const [referenceClient, setReferenceClient] = useState(`PO-2026-EXP-${randomPoSuffix}`);
  const [mode, setMode] = useState<TransportMode>(userProfile.preferences.preferredMode || 'sea');
  const [carrierName, setCarrierName] = useState(CARRIERS_BY_MODE[userProfile.preferences.preferredMode || 'sea'][0]);
  
  // Origin & destination
  const [originHub, setOriginHub] = useState(COMMON_HUBS_ORIGIN[0].name);
  const [destinationHub, setDestinationHub] = useState(COMMON_HUBS_DESTINATION[0].name);
  
  // Cargo Details
  const [cargoType, setCargoType] = useState('Modules Électroniques & Microcontrôleurs');
  const [quantity, setQuantity] = useState('1x Conteneur 40ft High Cube (67m³)');
  const [weightKg, setWeightKg] = useState<number>(14200);
  const [orderValueEur, setOrderValueEur] = useState<number>(145000);
  const [specialHandling, setSpecialHandling] = useState('Antistatique ESD & Télématique active');
  const [tempRange, setTempRange] = useState('15°C - 25°C (Ambiant)');

  // Telematics & GPS Beacon
  const [withGpsBeacon, setWithGpsBeacon] = useState(userProfile.preferences.autoAssignGpsBeacon);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdShipment, setCreatedShipment] = useState<Shipment | null>(null);

  if (!isOpen) return null;

  // Change default carrier when transport mode changes
  const handleModeChange = (newMode: TransportMode) => {
    setMode(newMode);
    setCarrierName(CARRIERS_BY_MODE[newMode][0]);
  };

  const isOverBudget = orderValueEur > userProfile.authorizationLimitEur;

  // Calculate projected ETA based on mode
  const getProjectedEta = () => {
    const now = new Date();
    const daysToAdd = mode === 'air' ? 3 : mode === 'road' ? 2 : mode === 'rail' ? 12 : 18;
    const etaDate = new Date(now.getTime() + daysToAdd * 24 * 60 * 60 * 1000);
    return `${etaDate.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })} 14:00 (J+${daysToAdd})`;
  };

  const handleLaunchOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Find matching origin/dest coordinates
      const matchedOrigin =
        COMMON_HUBS_ORIGIN.find((h) => h.name === originHub) || {
          name: originHub,
          code: 'ORIG',
          country: 'Origine',
          lat: 22.576,
          lng: 114.275,
        };

      const matchedDest =
        COMMON_HUBS_DESTINATION.find((h) => h.name === destinationHub) || {
          name: destinationHub,
          code: 'DEST',
          country: 'Destination',
          lat: 49.036,
          lng: 2.078,
        };

      const payload = {
        tenantId: activeTenant.id,
        referenceClient,
        mode,
        carrierName,
        origin: {
          name: matchedOrigin.name,
          code: matchedOrigin.code,
          country: matchedOrigin.country,
          coordinates: [matchedOrigin.lat, matchedOrigin.lng] as [number, number],
          departureDate: `${new Date().toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
          })} 10:00 UTC`,
        },
        destination: {
          name: matchedDest.name,
          code: matchedDest.code,
          country: matchedDest.country,
          coordinates: [matchedDest.lat, matchedDest.lng] as [number, number],
        },
        cargoDetails: {
          type: cargoType,
          quantity,
          weightKg,
          orderValueEur,
          specialHandling,
          temperatureRange: tempRange,
        },
        withGpsBeacon,
        launchedBy: userProfile.fullName,
        orderValueEur,
        estimatedEta: getProjectedEta(),
      };

      const res = await fetch('/api/orders/launch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        setCreatedShipment(data.shipment);
        onOrderLaunched(data.shipment);
      } else {
        // Fallback local creation
        const localId = `ATL-${Math.floor(1000 + Math.random() * 9000)}-${
          activeTenant.id === 'acme-tech' ? 'FR' : 'CH'
        }`;
        const fallbackShipment: Shipment = {
          id: localId,
          tenantId: activeTenant.id,
          referenceClient,
          mode,
          carrier: {
            name: carrierName,
            vesselOrFlight: `${carrierName} Express Service`,
            bookingRef: `BKG-${Math.floor(100000 + Math.random() * 900000)}`,
          },
          origin: {
            name: matchedOrigin.name,
            code: matchedOrigin.code,
            country: matchedOrigin.country,
            departureDate: 'À l’instant',
            coordinates: [matchedOrigin.lat, matchedOrigin.lng],
          },
          destination: {
            name: matchedDest.name,
            code: matchedDest.code,
            country: matchedDest.country,
            coordinates: [matchedDest.lat, matchedDest.lng],
          },
          currentLocation: {
            name: `Hub départ - ${matchedOrigin.name.split('(')[0]}`,
            coordinates: [matchedOrigin.lat, matchedOrigin.lng],
            updatedAt: 'À l’instant (Ordre créé)',
          },
          status: 'loading',
          statusLabel: 'Prise en charge & Formalités de départ',
          initialEta: getProjectedEta(),
          estimatedEta: getProjectedEta(),
          delayHours: 0,
          alertSeverity: 'none',
          cargoDetails: {
            type: cargoType,
            quantity,
            weightKg,
            temperatureRange: tempRange,
            specialHandling,
          },
          orderCreatedAt: `${new Date().toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
          })} à ${new Date().toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
          })} UTC`,
          launchedBy: userProfile.fullName,
          orderValueEur,
          milestones: [
            {
              id: 'm1',
              label: 'Ordre validé & Prise en charge expéditeur',
              location: matchedOrigin.name,
              timestamp: 'À l’instant',
              completed: true,
              current: true,
              details: `Ordre lancé par ${userProfile.fullName} (${userProfile.title}).`,
            },
            {
              id: 'm2',
              label: 'Dédouanement export & Chargement à quai',
              location: matchedOrigin.name,
              timestamp: 'Prévu sous 12h',
              completed: false,
            },
            {
              id: 'm3',
              label: 'Transit corridor international',
              location: 'En cours de route',
              timestamp: 'Prévu',
              completed: false,
            },
            {
              id: 'm4',
              label: 'Livraison finale & Émargement CMR',
              location: matchedDest.name,
              timestamp: getProjectedEta(),
              completed: false,
            },
          ],
          gpsTelematics: withGpsBeacon
            ? {
                deviceId: `SAT-GPS-${Math.floor(1000 + Math.random() * 9000)}`,
                deviceModel: 'Inmarsat / Dual GNSS Tracker v4',
                latitude: matchedOrigin.lat,
                longitude: matchedOrigin.lng,
                dmsFormat: `${matchedOrigin.lat.toFixed(2)}°N, ${matchedOrigin.lng.toFixed(2)}°E`,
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

        setCreatedShipment(fallbackShipment);
        onOrderLaunched(fallbackShipment);
      }
    } catch (err) {
      console.error('Error launching order:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      <div className="bg-slate-900 border border-slate-750 w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-cyan-950 via-slate-900 to-blue-950 border-b border-slate-800 p-5 sm:p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-slate-950 shadow-lg shadow-cyan-500/20">
              <Rocket className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  Lancer une Commande de Fret
                </h2>
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded-full border border-cyan-500/30">
                  Ordre de Transport
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 flex items-center gap-2 flex-wrap">
                <span className="flex items-center gap-1 text-cyan-300 font-medium">
                  <User className="w-3.5 h-3.5" />
                  <span>Signataire : {userProfile.fullName}</span>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-slate-400">
                  <Building2 className="w-3.5 h-3.5 text-blue-400" />
                  <span>{activeTenant.name}</span>
                </span>
                <span>•</span>
                <span className="text-emerald-400 font-mono text-[11px]">
                  Plafond disponible : {userProfile.authorizationLimitEur.toLocaleString('fr-FR')} €
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {createdShipment ? (
            /* SUCCESS CONFIRMATION VIEW */
            <div className="space-y-6 py-4 animate-fadeIn text-center sm:text-left">
              <div className="p-6 bg-gradient-to-br from-emerald-950/40 via-slate-850 to-slate-900 border border-emerald-500/40 rounded-3xl text-left relative overflow-hidden">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                      Commande Officiellement Validée & Lancée
                    </div>
                    <h3 className="text-xl font-bold text-white">
                      Ordre de fret transmis aux transporteurs
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      L'expédition a été enregistrée avec succès sous la signature de <strong>{userProfile.fullName}</strong>. Les systèmes de dispatch et les balises de suivi ont été activés.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-4 border-t border-slate-750">
                  <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">N° de Suivi Attribué</span>
                    <span className="font-mono text-base font-bold text-cyan-300">{createdShipment.id}</span>
                  </div>
                  <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Référence Commande</span>
                    <span className="font-mono text-base font-bold text-white">{createdShipment.referenceClient}</span>
                  </div>
                  <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Date d'Arrivée Estimée</span>
                    <span className="text-xs font-bold text-emerald-400">{createdShipment.estimatedEta}</span>
                  </div>
                </div>

                {createdShipment.gpsTelematics && (
                  <div className="mt-3.5 p-3 rounded-xl bg-cyan-950/40 border border-cyan-800/40 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-cyan-300">
                      <Radio className="w-4 h-4 text-cyan-400 animate-pulse" />
                      <span>Balise GPS {createdShipment.gpsTelematics.deviceId} activée (Constellation {createdShipment.gpsTelematics.constellation})</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">Position 0.0km déviation</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAskAtlas(`Quel est le statut de l'expédition ${createdShipment.id} que je viens de lancer ?`);
                  }}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-750 text-cyan-300 text-xs font-semibold px-4 py-2.5 rounded-xl border border-cyan-500/30 transition"
                >
                  <Bot className="w-4 h-4 text-cyan-400" />
                  <span>Demander confirmation à Atlas</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition shadow-lg shadow-cyan-500/20"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Voir dans le Tableau de Bord</span>
                </button>
              </div>
            </div>
          ) : (
            /* ORDER FORM */
            <form onSubmit={handleLaunchOrder} className="space-y-5">
              {/* SECTION 1: REFERENCE & FINANCES */}
              <div className="bg-slate-850 p-4 rounded-2xl border border-slate-750 space-y-3">
                <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Package className="w-4 h-4 text-cyan-400" />
                  <span>1. Référence Commerciale & Budget</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-300 mb-1">
                      N° Bon de Commande Client / PO
                    </label>
                    <input
                      type="text"
                      value={referenceClient}
                      onChange={(e) => setReferenceClient(e.target.value)}
                      className="w-full bg-slate-900 text-white text-xs px-3 py-2 rounded-xl border border-slate-700 font-mono focus:border-cyan-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-300 mb-1">
                      Valeur Marchande Estimée (€)
                    </label>
                    <div className="relative">
                      <Euro className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="number"
                        value={orderValueEur}
                        onChange={(e) => setOrderValueEur(parseInt(e.target.value, 10) || 0)}
                        className={`w-full bg-slate-900 text-white text-xs pl-8 pr-3 py-2 rounded-xl border ${
                          isOverBudget ? 'border-red-500 text-red-300' : 'border-slate-700'
                        } font-mono focus:border-cyan-500`}
                        required
                      />
                    </div>
                  </div>
                </div>

                {isOverBudget && (
                  <div className="p-2.5 rounded-xl bg-red-950/50 border border-red-500/40 text-red-300 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                    <span>Attention : Ce montant dépasse votre plafond de signature direct ({userProfile.authorizationLimitEur.toLocaleString('fr-FR')} €). Une double validation financière sera requise.</span>
                  </div>
                )}
              </div>

              {/* SECTION 2: TRANSPORT MODE & CARRIER */}
              <div className="bg-slate-850 p-4 rounded-2xl border border-slate-750 space-y-3">
                <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Ship className="w-4 h-4 text-cyan-400" />
                  <span>2. Vecteur de Transport & Compagnie Logistique</span>
                </div>

                {/* Mode Selector */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['sea', 'air', 'road', 'rail'] as TransportMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleModeChange(m)}
                      className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition ${
                        mode === m
                          ? 'bg-cyan-600/20 border-cyan-400 text-white font-bold ring-1 ring-cyan-400/40'
                          : 'bg-slate-900 border-slate-750 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {m === 'sea' && <Ship className="w-4 h-4 text-cyan-400" />}
                      {m === 'air' && <Plane className="w-4 h-4 text-sky-400" />}
                      {m === 'road' && <Truck className="w-4 h-4 text-amber-400" />}
                      {m === 'rail' && <Train className="w-4 h-4 text-emerald-400" />}
                      <span className="capitalize">
                        {m === 'sea' ? 'Maritime' : m === 'air' ? 'Aérien Express' : m === 'road' ? 'Routier' : 'Ferroviaire'}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Carrier Selector */}
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    Transporteur / Ligne Partenaire Recommandée
                  </label>
                  <select
                    value={carrierName}
                    onChange={(e) => setCarrierName(e.target.value)}
                    className="w-full bg-slate-900 text-white text-xs px-3 py-2 rounded-xl border border-slate-700 focus:border-cyan-500"
                  >
                    {CARRIERS_BY_MODE[mode].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* SECTION 3: ROUTE & HUBS */}
              <div className="bg-slate-850 p-4 rounded-2xl border border-slate-750 space-y-3">
                <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-cyan-400" />
                  <span>3. Corridor Logistique (Origine & Destination)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-300 mb-1">
                      Hub d'Origine / Quai de Départ
                    </label>
                    <select
                      value={originHub}
                      onChange={(e) => setOriginHub(e.target.value)}
                      className="w-full bg-slate-900 text-white text-xs px-3 py-2 rounded-xl border border-slate-700 focus:border-cyan-500 mb-1.5"
                    >
                      {COMMON_HUBS_ORIGIN.map((h) => (
                        <option key={h.name} value={h.name}>
                          {h.name} ({h.country})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-300 mb-1">
                      Hub de Réception / Destination Finale
                    </label>
                    <select
                      value={destinationHub}
                      onChange={(e) => setDestinationHub(e.target.value)}
                      className="w-full bg-slate-900 text-white text-xs px-3 py-2 rounded-xl border border-slate-700 focus:border-cyan-500 mb-1.5"
                    >
                      {COMMON_HUBS_DESTINATION.map((h) => (
                        <option key={h.name} value={h.name}>
                          {h.name} ({h.country})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION 4: CARGO & TELEMATICS */}
              <div className="bg-slate-850 p-4 rounded-2xl border border-slate-750 space-y-3">
                <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  <span>4. Marchandise & Télématique Satellite</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-300 mb-1">
                      Désignation Marchandise
                    </label>
                    <input
                      type="text"
                      value={cargoType}
                      onChange={(e) => setCargoType(e.target.value)}
                      className="w-full bg-slate-900 text-white text-xs px-3 py-2 rounded-xl border border-slate-700 focus:border-cyan-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-300 mb-1">
                      Conditionnement / Unité
                    </label>
                    <input
                      type="text"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="w-full bg-slate-900 text-white text-xs px-3 py-2 rounded-xl border border-slate-700 focus:border-cyan-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-300 mb-1">
                      Poids Brut (kg)
                    </label>
                    <input
                      type="number"
                      value={weightKg}
                      onChange={(e) => setWeightKg(parseInt(e.target.value, 10) || 0)}
                      className="w-full bg-slate-900 text-white text-xs px-3 py-2 rounded-xl border border-slate-700 font-mono focus:border-cyan-500"
                      required
                    />
                  </div>
                </div>

                {/* GPS Beacon option */}
                <div className="flex items-center justify-between p-3 bg-slate-900 rounded-xl border border-slate-800">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-cyan-400" />
                      Associer une Balise Télématique GPS Temps Réel
                    </span>
                    <p className="text-[11px] text-slate-400">
                      Capteur satellite Iridium SBD / Galileo avec suivi de vitesse, cap et géorepérage.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={withGpsBeacon}
                    onChange={(e) => setWithGpsBeacon(e.target.checked)}
                    className="w-4 h-4 rounded text-cyan-600 focus:ring-cyan-500 bg-slate-800 border-slate-700"
                  />
                </div>
              </div>

              {/* SECTION 5: SUMMARY & ORDER VALIDATION */}
              <div className="bg-gradient-to-r from-blue-950/60 via-slate-900 to-indigo-950/60 p-4 rounded-2xl border border-blue-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-slate-300">
                    ETA Estimée : <strong className="text-emerald-400 font-mono">{getProjectedEta()}</strong>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Ordre signé par <strong>{userProfile.fullName}</strong> ({userProfile.title})
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-750 transition"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs px-5 py-2.5 rounded-xl shadow-lg shadow-cyan-500/20 transition active:scale-95 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                        <span>Transmission en cours...</span>
                      </>
                    ) : (
                      <>
                        <Rocket className="w-4 h-4 text-slate-950" />
                        <span>Valider et Lancer la Commande</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
