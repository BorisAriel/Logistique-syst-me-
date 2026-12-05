import React, { useState } from 'react';
import {
  Radio,
  Navigation,
  Compass,
  BatteryCharging,
  Wifi,
  Satellite,
  RefreshCw,
  Copy,
  Check,
  Bot,
  MapPin,
  ShieldCheck,
  Gauge,
  Activity,
  Layers,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { Shipment, GpsTelematics } from '../data/supplyChainData';
import { GoogleMapsGpsVisualizer } from './GoogleMapsGpsVisualizer';

interface GpsTelematicsAdapterProps {
  shipments: Shipment[];
  selectedShipmentId?: string | null;
  onSelectShipment: (shipmentId: string) => void;
  onAskAtlas: (prompt: string) => void;
  onGpsPingSuccess?: (updatedShipmentId: string) => void;
  onOpenAiReroute?: (shipment: Shipment) => void;
}

export const GpsTelematicsAdapter: React.FC<GpsTelematicsAdapterProps> = ({
  shipments,
  selectedShipmentId,
  onSelectShipment,
  onAskAtlas,
  onGpsPingSuccess,
  onOpenAiReroute,
}) => {
  const currentShipment =
    shipments.find((s) => s.id === selectedShipmentId) || shipments[0];
  const gps = currentShipment?.gpsTelematics;

  const [isPinging, setIsPinging] = useState(false);
  const [copiedCoords, setCopiedCoords] = useState(false);
  const [pingSuccessMessage, setPingSuccessMessage] = useState<string | null>(null);

  const handlePingGps = async () => {
    if (!currentShipment || isPinging) return;
    setIsPinging(true);
    setPingSuccessMessage(null);

    try {
      const response = await fetch(`/api/shipments/${currentShipment.id}/gps-ping`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId: currentShipment.tenantId }),
      });

      if (response.ok) {
        const data = await response.json();
        setPingSuccessMessage(data.message || 'Signal GPS synchronisé avec succès.');
        if (onGpsPingSuccess) onGpsPingSuccess(currentShipment.id);
        setTimeout(() => setPingSuccessMessage(null), 4000);
      }
    } catch (e) {
      console.error('Error during GPS ping:', e);
    } finally {
      setIsPinging(false);
    }
  };

  const handleCopyCoordinates = () => {
    if (!gps) return;
    const text = `${gps.latitude}, ${gps.longitude} (${gps.dmsFormat})`;
    navigator.clipboard.writeText(text);
    setCopiedCoords(true);
    setTimeout(() => setCopiedCoords(false), 2000);
  };

  if (!currentShipment || !gps) return null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
      {/* Background radial glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 relative z-10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/10 border border-cyan-500/30 text-cyan-400">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-white text-base tracking-tight">
                Adaptateur Télématique & GPS Temps Réel
              </h3>
              <span className="text-[10px] font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Satellite className="w-3 h-3" />
                <span>Balise Active</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Acquisition télématique par transpondeur satellite, AIS et balise IoT GNSS
            </p>
          </div>
        </div>

        {/* Shipment Selector */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none text-xs">
          <span className="text-slate-500 text-[11px] shrink-0">Sélectionner :</span>
          {shipments.map((s) => (
            <button
              key={s.id}
              onClick={() => onSelectShipment(s.id)}
              className={`px-2.5 py-1.5 rounded-xl font-mono text-xs transition shrink-0 ${
                s.id === currentShipment.id
                  ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-500/20'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-750 border border-slate-700/60'
              }`}
            >
              {s.id}
            </button>
          ))}
        </div>
      </div>

      {/* Main GPS Telematics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 relative z-10">
        {/* Left Telematics Panel: Primary Coordinates & Compass Vector (7 cols) */}
        <div className="md:col-span-7 bg-slate-950/80 border border-slate-800/90 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            {/* Device Info Bar */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 text-xs">
              <div className="flex items-center gap-2">
                <Satellite className="w-4 h-4 text-cyan-400" />
                <span className="font-mono font-bold text-white">
                  {gps.deviceId}
                </span>
                <span className="text-slate-400 text-[11px]">
                  ({gps.deviceModel})
                </span>
              </div>
              <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                {gps.geofenceStatus}
              </span>
            </div>

            {/* Coordinates Display */}
            <div className="my-4">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                <span>Coordonnées Brutes & Format DMS</span>
                <button
                  onClick={handleCopyCoordinates}
                  className="hover:text-cyan-300 transition flex items-center gap-1 text-[11px]"
                >
                  {copiedCoords ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">Copié</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copier DMS</span>
                    </>
                  )}
                </button>
              </div>

              <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-base sm:text-lg font-bold text-cyan-300 tracking-wide">
                    {gps.dmsFormat}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Lat: <span className="text-white">{gps.latitude.toFixed(4)}°</span> • Lng:{' '}
                    <span className="text-white">{gps.longitude.toFixed(4)}°</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-slate-500 block uppercase">Précision HDOP</span>
                  <span className="text-xs font-bold text-emerald-400">
                    &plusmn;{gps.accuracyMeters} m
                  </span>
                </div>
              </div>
            </div>

            {/* Vector & Compass Heading Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 block flex items-center gap-1">
                  <Compass className="w-3 h-3 text-cyan-400" />
                  Cap Compas
                </span>
                <div className="font-semibold text-white mt-1 flex items-center gap-1.5 font-mono">
                  {/* Rotating arrow indicator */}
                  <div
                    style={{ transform: `rotate(${gps.heading}deg)` }}
                    className="w-3.5 h-3.5 text-cyan-400 transition-transform duration-500"
                  >
                    <Navigation className="w-3.5 h-3.5 fill-current" />
                  </div>
                  <span>{gps.headingCardinal}</span>
                </div>
              </div>

              <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-500 block flex items-center gap-1">
                  <Gauge className="w-3 h-3 text-cyan-400" />
                  Vitesse Sol (SOG)
                </span>
                <div className="font-semibold text-white mt-1 font-mono">
                  {gps.speed}
                </div>
              </div>

              {gps.altitudeMeters && (
                <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800 col-span-2 sm:col-span-1">
                  <span className="text-[10px] text-slate-500 block">Altitude Vol</span>
                  <div className="font-semibold text-sky-400 mt-1 font-mono">
                    {gps.altitudeMeters.toLocaleString()} m (FL360)
                  </div>
                </div>
              )}
            </div>

            {/* Real Interactive Google Maps GPS Embed */}
            <div className="mt-4 rounded-xl overflow-hidden border border-slate-800">
              <GoogleMapsGpsVisualizer
                shipments={[currentShipment]}
                selectedShipmentId={currentShipment.id}
                onSelectShipment={onSelectShipment}
                heightClassName="h-[220px]"
                showControlPanel={false}
              />
            </div>
          </div>

          {/* Last Ping and Live Status */}
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Dernier point reçu : {gps.lastPingTime}</span>
            </span>
            <span className="text-slate-500 font-mono">Balise connectée</span>
          </div>
        </div>

        {/* Right Telematics Panel: Signal, Battery, Constellation & Ping Action (5 cols) */}
        <div className="md:col-span-5 bg-slate-950/80 border border-slate-800/90 rounded-2xl p-4 flex flex-col justify-between space-y-4">
          <div className="space-y-3 text-xs">
            {/* Constellation & Network */}
            <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-xl border border-slate-800">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Wifi className="w-3.5 h-3.5 text-cyan-400" />
                Constellation
              </span>
              <span className="font-semibold text-white font-mono">
                {gps.constellation}
              </span>
            </div>

            {/* Signal Strength */}
            <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                  Force du Signal GNSS
                </span>
                <span className="font-mono font-bold text-emerald-400">
                  {gps.signalStrength}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-400 rounded-full transition-all"
                  style={{ width: `${gps.signalStrength}%` }}
                />
              </div>
            </div>

            {/* Battery Level */}
            <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <BatteryCharging className="w-3.5 h-3.5 text-amber-400" />
                  Batterie Transpondeur
                </span>
                <span className="font-mono font-bold text-white">
                  {gps.batteryLevel}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full transition-all"
                  style={{ width: `${gps.batteryLevel}%` }}
                />
              </div>
            </div>
          </div>

          {/* Action Buttons: Force GPS Ping & Ask Atlas */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            {pingSuccessMessage && (
              <div className="p-2 rounded-lg bg-emerald-950/60 border border-emerald-600/40 text-emerald-300 text-[11px] flex items-center gap-1.5 animate-fadeIn">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">{pingSuccessMessage}</span>
              </div>
            )}

            <button
              onClick={handlePingGps}
              disabled={isPinging}
              className="w-full text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-600 text-white py-2.5 px-3 rounded-xl shadow-md shadow-cyan-600/20 transition flex items-center justify-center gap-2"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isPinging ? 'animate-spin' : ''}`}
              />
              <span>
                {isPinging
                  ? 'Interrogation balise satellite en cours...'
                  : 'Forcer un Ping Télématique GPS'}
              </span>
            </button>

            <button
              onClick={() =>
                onAskAtlas(
                  `Atlas, peux-tu me donner les coordonnées GPS exactes, la vitesse et le cap de l'expédition ${currentShipment.id} ?`
                )
              }
              className="w-full text-xs font-semibold bg-slate-850 hover:bg-slate-800 text-cyan-300 border border-slate-750 py-2 px-3 rounded-xl transition flex items-center justify-center gap-2"
            >
              <Bot className="w-3.5 h-3.5 text-cyan-400" />
              <span>Interroger Atlas sur ce point GPS</span>
            </button>

            {onOpenAiReroute && currentShipment && (
              <button
                onClick={() => onOpenAiReroute(currentShipment)}
                className="w-full text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white py-2 px-3 rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2"
                title="Modifier et recalculer l'itinéraire de ce conteneur avec l'IA"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
                <span>Modifier le trajet avec l'IA</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
