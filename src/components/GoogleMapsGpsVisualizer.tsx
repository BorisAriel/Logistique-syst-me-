/// <reference types="google.maps" />
import React, { useState, useEffect, useRef } from 'react';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  InfoWindow,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  Globe2,
  Ship,
  Plane,
  Truck,
  Layers,
  Compass,
  Maximize2,
  Minimize2,
  Navigation,
  Radio,
  Satellite,
  Target,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  ExternalLink,
  ShieldCheck,
  Zap,
  Sparkles,
} from 'lucide-react';
import { Shipment, GpsTelematics } from '../data/supplyChainData';

interface GoogleMapsGpsVisualizerProps {
  shipments: Shipment[];
  selectedShipmentId?: string | null;
  onSelectShipment: (shipmentId: string) => void;
  onOpenAiReroute?: (shipment: Shipment) => void;
  heightClassName?: string;
  showControlPanel?: boolean;
}

export type MapTypeOption = 'roadmap' | 'satellite' | 'hybrid' | 'terrain';

// Helper component to render polylines and geofences using the active google.maps.Map instance
const MapRoutesOverlay: React.FC<{
  shipments: Shipment[];
  selectedShipmentId?: string | null;
  showGeofence: boolean;
}> = ({ shipments, selectedShipmentId, showGeofence }) => {
  const map = useMap();
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!map) return;

    // Clear previous polylines
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    shipments.forEach((s) => {
      const isSelected = s.id === selectedShipmentId;
      const hasAlert = s.alertSeverity === 'critical' || s.delayHours > 24;

      const origin = { lat: s.origin.coordinates[0], lng: s.origin.coordinates[1] };
      const current = { lat: s.currentLocation.coordinates[0], lng: s.currentLocation.coordinates[1] };
      const dest = { lat: s.destination.coordinates[0], lng: s.destination.coordinates[1] };

      // Case 1: Shipment has an active AI-modified route
      if (s.routeWaypoints && s.routeWaypoints.length > 0) {
        // Draw original baseline route in dashed red/gray if stored
        if (s.originalRouteWaypoints && s.originalRouteWaypoints.length > 0) {
          const origPath = s.originalRouteWaypoints.map((pt) => ({ lat: pt[0], lng: pt[1] }));
          const originalLine = new google.maps.Polyline({
            path: origPath,
            geodesic: true,
            strokeColor: '#f43f5e',
            strokeOpacity: 0.4,
            strokeWeight: 2,
            icons: [
              {
                icon: {
                  path: 'M 0,-1 0,1',
                  strokeOpacity: 1,
                  scale: 2.5,
                },
                offset: '0',
                repeat: '12px',
              },
            ],
            map: map,
          });
          polylinesRef.current.push(originalLine);
        }

        // Draw new AI-optimized route path
        const aiPath = [
          origin,
          ...s.routeWaypoints.map((wp) => ({ lat: wp.coordinates[0], lng: wp.coordinates[1] })),
          dest,
        ];

        const aiRouteLine = new google.maps.Polyline({
          path: aiPath,
          geodesic: true,
          strokeColor: '#10b981', // Emerald green for AI route
          strokeOpacity: isSelected ? 1 : 0.8,
          strokeWeight: isSelected ? 4.5 : 3,
          map: map,
        });
        polylinesRef.current.push(aiRouteLine);

        // Geofence corridor around AI path
        if (showGeofence && isSelected) {
          const aiGeofence = new google.maps.Polyline({
            path: aiPath,
            geodesic: true,
            strokeColor: '#10b981',
            strokeOpacity: 0.18,
            strokeWeight: 30,
            map: map,
          });
          polylinesRef.current.push(aiGeofence);
        }
        return;
      }

      // Case 2: Standard route
      const strokeColor = hasAlert
        ? '#ef4444'
        : s.mode === 'air'
        ? '#38bdf8'
        : s.mode === 'road'
        ? '#f59e0b'
        : '#06b6d4';

      // 1. Past Trajectory (Solid line)
      const pastLine = new google.maps.Polyline({
        path: [origin, current],
        geodesic: true,
        strokeColor: strokeColor,
        strokeOpacity: isSelected ? 0.95 : 0.6,
        strokeWeight: isSelected ? 4 : 2,
        map: map,
      });
      polylinesRef.current.push(pastLine);

      // 2. Remaining Trajectory (Dashed line)
      const remainingLine = new google.maps.Polyline({
        path: [current, dest],
        geodesic: true,
        strokeColor: strokeColor,
        strokeOpacity: isSelected ? 0.6 : 0.35,
        strokeWeight: isSelected ? 3 : 1.5,
        icons: [
          {
            icon: {
              path: 'M 0,-1 0,1',
              strokeOpacity: 1,
              scale: 3,
            },
            offset: '0',
            repeat: '15px',
          },
        ],
        map: map,
      });
      polylinesRef.current.push(remainingLine);

      // 3. Geofence Corridor Buffer (Translucent wide line)
      if (showGeofence && isSelected) {
        const geofenceLine = new google.maps.Polyline({
          path: [origin, current, dest],
          geodesic: true,
          strokeColor: strokeColor,
          strokeOpacity: 0.15,
          strokeWeight: 28,
          map: map,
        });
        polylinesRef.current.push(geofenceLine);
      }
    });

    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, shipments, selectedShipmentId, showGeofence]);

  return null;
};

// Helper component to center and fit bounds on demand
const MapCameraController: React.FC<{
  shipments: Shipment[];
  selectedShipmentId?: string | null;
  triggerFitAll: number;
  triggerFocusSelected: number;
}> = ({ shipments, selectedShipmentId, triggerFitAll, triggerFocusSelected }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || triggerFitAll === 0) return;
    const bounds = new google.maps.LatLngBounds();
    shipments.forEach((s) => {
      bounds.extend({ lat: s.origin.coordinates[0], lng: s.origin.coordinates[1] });
      bounds.extend({ lat: s.currentLocation.coordinates[0], lng: s.currentLocation.coordinates[1] });
      bounds.extend({ lat: s.destination.coordinates[0], lng: s.destination.coordinates[1] });
    });
    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, 50);
    }
  }, [map, triggerFitAll, shipments]);

  useEffect(() => {
    if (!map || triggerFocusSelected === 0 || !selectedShipmentId) return;
    const selected = shipments.find((s) => s.id === selectedShipmentId);
    if (selected) {
      map.panTo({
        lat: selected.currentLocation.coordinates[0],
        lng: selected.currentLocation.coordinates[1],
      });
      map.setZoom(7);
    }
  }, [map, triggerFocusSelected, selectedShipmentId, shipments]);

  return null;
};

export const GoogleMapsGpsVisualizer: React.FC<GoogleMapsGpsVisualizerProps> = ({
  shipments,
  selectedShipmentId,
  onSelectShipment,
  onOpenAiReroute,
  heightClassName = 'h-[480px]',
  showControlPanel = true,
}) => {
  const [activeMapTypeId, setActiveMapTypeId] = useState<MapTypeOption>('hybrid');
  const [showGeofence, setShowGeofence] = useState(true);
  const [activeInfoWindowShipmentId, setActiveInfoWindowShipmentId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [triggerFitAll, setTriggerFitAll] = useState(1);
  const [triggerFocusSelected, setTriggerFocusSelected] = useState(0);

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  const selectedShipment =
    shipments.find((s) => s.id === selectedShipmentId) || shipments[0];

  return (
    <APIProvider apiKey={apiKey} solutionChannel="GMP_aistudio">
      <div
        className={`relative w-full rounded-2xl overflow-hidden border border-slate-800 shadow-2xl transition-all duration-300 ${
          isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : heightClassName
        }`}
      >
        {/* Google Map Canvas */}
        <Map
          mapId="DEMO_MAP_ID"
          defaultCenter={{ lat: 20, lng: 15 }}
          defaultZoom={3}
          mapTypeId={activeMapTypeId}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          gestureHandling="greedy"
          disableDefaultUI={false}
          className="w-full h-full"
        >
          {/* Routes Polylines & Geofences */}
          <MapRoutesOverlay
            shipments={shipments}
            selectedShipmentId={selectedShipmentId}
            showGeofence={showGeofence}
          />

          {/* Camera fit bounds controller */}
          <MapCameraController
            shipments={shipments}
            selectedShipmentId={selectedShipmentId}
            triggerFitAll={triggerFitAll}
            triggerFocusSelected={triggerFocusSelected}
          />

          {/* Render Markers for each Shipment */}
          {shipments.map((s) => {
            const isSelected = s.id === selectedShipmentId;
            const hasAlert = s.alertSeverity === 'critical' || s.delayHours > 24;

            const origin = { lat: s.origin.coordinates[0], lng: s.origin.coordinates[1] };
            const current = { lat: s.currentLocation.coordinates[0], lng: s.currentLocation.coordinates[1] };
            const dest = { lat: s.destination.coordinates[0], lng: s.destination.coordinates[1] };

            const modeEmoji =
              s.mode === 'air' ? '✈️' : s.mode === 'road' ? '🚛' : s.mode === 'rail' ? '🚂' : '🚢';

            const badgeBg = hasAlert
              ? 'bg-red-500'
              : s.mode === 'air'
              ? 'bg-sky-500'
              : s.mode === 'road'
              ? 'bg-amber-500'
              : 'bg-cyan-500';

            return (
              <React.Fragment key={s.id}>
                {/* Origin Marker */}
                <AdvancedMarker position={origin} title={`Départ: ${s.origin.name}`}>
                  <div className="w-3 h-3 bg-slate-500 border-2 border-white rounded-full shadow-md" />
                </AdvancedMarker>

                {/* Destination Marker */}
                <AdvancedMarker position={dest} title={`Destination: ${s.destination.name}`}>
                  <div className="w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full shadow-md" />
                </AdvancedMarker>

                {/* AI Reroute Intermediate Waypoint Markers */}
                {s.routeWaypoints &&
                  s.routeWaypoints.map((wp, wIdx) => {
                    const wpPos = { lat: wp.coordinates[0], lng: wp.coordinates[1] };
                    return (
                      <AdvancedMarker
                        key={`ai-wp-${s.id}-${wIdx}`}
                        position={wpPos}
                        title={`Jalon IA: ${wp.name}`}
                      >
                        <div className="flex items-center gap-1 bg-emerald-950/90 border border-emerald-400 text-emerald-300 px-2 py-0.5 rounded-full shadow-lg shadow-emerald-900/50 text-[10px] font-mono">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          <span className="font-bold">{wp.name.split(' ')[0]}</span>
                        </div>
                      </AdvancedMarker>
                    );
                  })}

                {/* Current Live Vehicle / Beacon Marker */}
                <AdvancedMarker
                  position={current}
                  title={`Live GPS: ${s.id}`}
                  onClick={() => {
                    onSelectShipment(s.id);
                    setActiveInfoWindowShipmentId(s.id);
                  }}
                >
                  <div className="relative cursor-pointer group">
                    <div className={`absolute inset-0 rounded-full ${badgeBg} opacity-60 animate-ping`} />
                    <div
                      className={`relative w-8 h-8 ${badgeBg} border-2 border-white rounded-full flex items-center justify-center text-sm font-bold shadow-lg shadow-black/50 transition transform hover:scale-110 ${
                        isSelected ? 'ring-4 ring-cyan-400/50 scale-110' : ''
                      }`}
                    >
                      {modeEmoji}
                    </div>
                  </div>
                </AdvancedMarker>

                {/* InfoWindow Popup on Active Marker */}
                {activeInfoWindowShipmentId === s.id && (
                  <InfoWindow
                    position={current}
                    onCloseClick={() => setActiveInfoWindowShipmentId(null)}
                  >
                    <div className="p-2 text-slate-900 font-sans max-w-xs text-xs space-y-1.5">
                      <div className="flex items-center justify-between border-b pb-1">
                        <span className="font-extrabold text-blue-700 font-mono text-xs">{s.id}</span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${hasAlert ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                          {s.statusLabel}
                        </span>
                      </div>
                      <div className="font-medium text-slate-800">
                        <b>Transporteur :</b> {s.carrier.vesselOrFlight || s.carrier.name}
                      </div>
                      <div className="text-slate-600 text-[11px]">
                        📍 <b>Position :</b> {s.currentLocation.name}
                      </div>
                      {s.gpsTelematics && (
                        <div className="bg-slate-100 p-1.5 rounded text-[10px] font-mono space-y-0.5 border border-slate-200">
                          <div>📡 Balise: {s.gpsTelematics.deviceId}</div>
                          <div>⚡ Vitesse: {s.gpsTelematics.speed} | Cap: {s.gpsTelematics.headingCardinal}</div>
                          <div>🔋 Batterie: {s.gpsTelematics.batteryLevel}%</div>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-1 pt-1">
                        <button
                          onClick={() => {
                            onSelectShipment(s.id);
                            setActiveInfoWindowShipmentId(null);
                          }}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-1 px-2 rounded text-[11px] transition"
                        >
                          Sélectionner
                        </button>

                        {onOpenAiReroute && (
                          <button
                            onClick={() => {
                              setActiveInfoWindowShipmentId(null);
                              onOpenAiReroute(s);
                            }}
                            className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-1 px-2 rounded text-[11px] transition flex items-center justify-center gap-1 shadow-sm"
                            title="Modifier le trajet de ce conteneur avec l'IA"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Rerouter (IA)</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </InfoWindow>
                )}
              </React.Fragment>
            );
          })}
        </Map>

        {/* Top Control HUD Bar */}
        {showControlPanel && (
          <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            {/* Title Badge */}
            <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md border border-slate-700/80 px-3 py-1.5 rounded-xl shadow-xl flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
              <span className="font-bold text-xs text-white">
                Carte Google Maps GPS Télématique
              </span>
              <span className="text-[10px] font-mono bg-cyan-500/20 text-cyan-300 px-1.5 py-0.5 rounded">
                Google Maps SDK
              </span>
            </div>

            {/* Map Options Controls */}
            <div className="pointer-events-auto flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 p-1 rounded-xl shadow-xl">
              {/* Type Switcher */}
              <div className="flex bg-slate-950/80 p-0.5 rounded-lg border border-slate-800 text-[10px] font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveMapTypeId('hybrid')}
                  className={`px-2 py-1 rounded transition ${
                    activeMapTypeId === 'hybrid' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🛰️ Hybride
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMapTypeId('roadmap')}
                  className={`px-2 py-1 rounded transition ${
                    activeMapTypeId === 'roadmap' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🗺️ Plan
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMapTypeId('terrain')}
                  className={`px-2 py-1 rounded transition ${
                    activeMapTypeId === 'terrain' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  ⛰️ Relief
                </button>
              </div>

              <div className="h-4 w-px bg-slate-700 mx-1" />

              {/* Modify Route with AI Button in HUD */}
              {onOpenAiReroute && selectedShipment && (
                <button
                  type="button"
                  onClick={() => onOpenAiReroute(selectedShipment)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-lg text-xs shadow-md shadow-emerald-900/40 transition"
                  title="Modifier le trajet du conteneur sélectionné avec l'IA"
                >
                  <Sparkles className="w-3.5 h-3.5 text-white" />
                  <span className="hidden sm:inline">Modifier Trajet IA</span>
                </button>
              )}

              {/* Geofence Corridor Toggle */}
              <button
                type="button"
                onClick={() => setShowGeofence(!showGeofence)}
                className={`p-1.5 rounded-lg text-xs transition border ${
                  showGeofence
                    ? 'bg-indigo-600/30 text-indigo-300 border-indigo-500/40'
                    : 'text-slate-400 hover:text-white border-transparent'
                }`}
                title="Afficher/Masquer le couloir de sécurité Géo-repérage"
              >
                <Radio className="w-4 h-4" />
              </button>

              {/* Focus Selected */}
              <button
                type="button"
                onClick={() => setTriggerFocusSelected((prev) => prev + 1)}
                className="p-1.5 hover:bg-slate-800 text-cyan-400 hover:text-cyan-300 rounded-lg transition"
                title="Centrer la carte sur le conteneur sélectionné"
              >
                <Target className="w-4 h-4" />
              </button>

              {/* Fit All */}
              <button
                type="button"
                onClick={() => setTriggerFitAll((prev) => prev + 1)}
                className="p-1.5 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition"
                title="Ajuster le zoom sur tous les conteneurs du réseau"
              >
                <Globe2 className="w-4 h-4" />
              </button>

              {/* Fullscreen */}
              <button
                type="button"
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="p-1.5 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition"
                title={isFullscreen ? 'Quitter le plein écran' : 'Passer en plein écran'}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {/* Bottom Live Telemetry HUD Overlay Bar */}
        {selectedShipment && selectedShipment.gpsTelematics && (
          <div className="absolute bottom-3 left-3 right-3 z-10 pointer-events-none">
            <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md border border-slate-700/80 p-3 rounded-xl shadow-xl flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-cyan-500/10 border border-cyan-500/20 rounded-lg text-cyan-400 shrink-0">
                  <Compass className="w-4 h-4 animate-spin-slow" />
                </div>
                <div>
                  <div className="font-bold text-white flex items-center gap-2">
                    <span>{selectedShipment.id}</span>
                    <span className="text-slate-400 font-normal">
                      ({selectedShipment.carrier.vesselOrFlight || selectedShipment.carrier.name})
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300 font-mono">
                    📍 {selectedShipment.gpsTelematics.dmsFormat} • {selectedShipment.currentLocation.name}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 text-slate-300 font-mono text-[11px] shrink-0">
                <div>
                  <span className="text-slate-500 block text-[9px]">VITESSE</span>
                  <span className="font-bold text-cyan-300">{selectedShipment.gpsTelematics.speed}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9px]">CAP / HEADING</span>
                  <span className="font-bold text-white">
                    {selectedShipment.gpsTelematics.headingCardinal} ({selectedShipment.gpsTelematics.heading}°)
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9px]">SIGNAL SAT</span>
                  <span className="font-bold text-emerald-400">
                    {selectedShipment.gpsTelematics.signalStrength}% ({selectedShipment.gpsTelematics.constellation})
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </APIProvider>
  );
};
