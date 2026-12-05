import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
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
} from 'lucide-react';
import { Shipment, GpsTelematics } from '../data/supplyChainData';

interface RealGpsLeafletMapProps {
  shipments: Shipment[];
  selectedShipmentId?: string | null;
  onSelectShipment: (shipmentId: string) => void;
  onOpenAiReroute?: (shipment: Shipment) => void;
  heightClassName?: string;
  showControlPanel?: boolean;
}

export type MapTileStyle = 'dark' | 'satellite' | 'streets';

export const RealGpsLeafletMap: React.FC<RealGpsLeafletMapProps> = ({
  shipments,
  selectedShipmentId,
  onSelectShipment,
  onOpenAiReroute,
  heightClassName = 'h-[450px]',
  showControlPanel = true,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerGroupRef = useRef<L.LayerGroup | null>(null);

  const [tileStyle, setTileStyle] = useState<MapTileStyle>('dark');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showGeofence, setShowGeofence] = useState(true);

  const selectedShipment =
    shipments.find((s) => s.id === selectedShipmentId) || shipments[0];

  // Map Tile Layer URLs
  const TILE_URLS: Record<MapTileStyle, { url: string; attribution: string }> = {
    dark: {
      url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    },
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution:
        'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
    },
    streets: {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
  };

  // 1. Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Default center on middle Atlantic/Indian Ocean to see global routes
    const map = L.map(mapContainerRef.current, {
      center: [20, 15],
      zoom: 3,
      minZoom: 2,
      maxZoom: 18,
      zoomControl: false, // We render custom zoom controls
    });

    // Add Tile Layer
    const tileObj = TILE_URLS[tileStyle];
    const baseTileLayer = L.tileLayer(tileObj.url, {
      attribution: tileObj.attribution,
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    // Create a LayerGroup for markers & lines
    const markersGroup = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    markersLayerGroupRef.current = markersGroup;

    // Fix map container size on resize
    const handleResize = () => {
      map.invalidateSize();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // 2. Handle Tile Layer Switch
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Remove existing tile layers
    map.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        map.removeLayer(layer);
      }
    });

    // Add new tile layer
    const tileObj = TILE_URLS[tileStyle];
    L.tileLayer(tileObj.url, {
      attribution: tileObj.attribution,
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);
  }, [tileStyle]);

  // 3. Render Markers, Vectors & Routes on Shipments Change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = markersLayerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    const bounds = L.latLngBounds([]);

    shipments.forEach((s) => {
      const isSelected = s.id === selectedShipmentId;
      const hasAlert = s.alertSeverity === 'critical' || s.delayHours > 24;

      const originCoords: [number, number] = [s.origin.coordinates[0], s.origin.coordinates[1]];
      const destCoords: [number, number] = [s.destination.coordinates[0], s.destination.coordinates[1]];
      const currentCoords: [number, number] = [
        s.currentLocation.coordinates[0],
        s.currentLocation.coordinates[1],
      ];

      bounds.extend(originCoords);
      bounds.extend(destCoords);
      bounds.extend(currentCoords);

      const colorHex = hasAlert
        ? '#ef4444' // Red alert
        : s.mode === 'air'
        ? '#38bdf8' // Sky blue
        : s.mode === 'road'
        ? '#f59e0b' // Amber
        : '#06b6d4'; // Cyan sea

      // A. Create Route Polylines
      if (s.routeWaypoints && s.routeWaypoints.length > 0) {
        // Draw baseline original route if stored
        if (s.originalRouteWaypoints && s.originalRouteWaypoints.length > 0) {
          L.polyline(s.originalRouteWaypoints, {
            color: '#f43f5e',
            weight: 2,
            opacity: 0.45,
            dashArray: '4, 8',
          }).addTo(layerGroup);
        }

        // Draw new AI-optimized polyline
        const aiPoints: [number, number][] = [
          originCoords,
          ...s.routeWaypoints.map((wp) => [wp.coordinates[0], wp.coordinates[1]] as [number, number]),
          destCoords,
        ];

        L.polyline(aiPoints, {
          color: '#10b981',
          weight: isSelected ? 4.5 : 3,
          opacity: isSelected ? 1 : 0.8,
        }).addTo(layerGroup);

        if (showGeofence && isSelected) {
          L.polyline(aiPoints, {
            color: '#10b981',
            weight: 28,
            opacity: 0.16,
          }).addTo(layerGroup);
        }

        // Add intermediate waypoint markers
        s.routeWaypoints.forEach((wp, wIdx) => {
          bounds.extend(wp.coordinates);
          const wpIcon = L.divIcon({
            className: 'custom-leaflet-marker',
            html: `
              <div style="
                background: #064e3b;
                border: 1.5px solid #34d399;
                color: #6ee7b7;
                padding: 1px 5px;
                border-radius: 9999px;
                font-size: 9px;
                font-family: monospace;
                white-space: nowrap;
                box-shadow: 0 0 10px rgba(52,211,153,0.5);
              ">
                • ${wp.name.split(' ')[0]}
              </div>
            `,
            iconSize: [20, 16],
            iconAnchor: [10, 8],
          });
          const wpMarker = L.marker([wp.coordinates[0], wp.coordinates[1]], { icon: wpIcon }).addTo(layerGroup);
          wpMarker.bindTooltip(`<b>Jalon IA ${wIdx + 1}:</b> ${wp.name}<br/><i>${wp.actionNote || ''}</i>`, {
            className: 'custom-leaflet-tooltip',
          });
        });
      } else {
        // Completed / Past Trajectory (Solid line)
        L.polyline([originCoords, currentCoords], {
          color: colorHex,
          weight: isSelected ? 4 : 2,
          opacity: isSelected ? 0.9 : 0.6,
        }).addTo(layerGroup);

        // Remaining Trajectory (Dashed line)
        L.polyline([currentCoords, destCoords], {
          color: colorHex,
          weight: isSelected ? 3 : 1.5,
          opacity: isSelected ? 0.6 : 0.35,
          dashArray: '6, 8',
        }).addTo(layerGroup);

        // Geofence Corridor Buffer (Wide translucent line if enabled)
        if (showGeofence && isSelected) {
          L.polyline([originCoords, currentCoords, destCoords], {
            color: colorHex,
            weight: 24,
            opacity: 0.12,
          }).addTo(layerGroup);
        }
      }

      // B. Create Custom Markers
      // Origin Marker
      const originIcon = L.divIcon({
        className: 'custom-leaflet-marker',
        html: `
          <div style="
            width: 12px;
            height: 12px;
            background-color: #64748b;
            border: 2px solid #ffffff;
            border-radius: 50%;
            box-shadow: 0 0 10px rgba(0,0,0,0.5);
          "></div>
        `,
        iconSize: [12, 12],
        iconAnchor: [6, 6],
      });

      const originMarker = L.marker(originCoords, { icon: originIcon }).addTo(layerGroup);
      originMarker.bindTooltip(`<b>Départ:</b> ${s.origin.name}`, {
        className: 'custom-leaflet-tooltip',
      });

      // Destination Marker
      const destIcon = L.divIcon({
        className: 'custom-leaflet-marker',
        html: `
          <div style="
            width: 14px;
            height: 14px;
            background-color: #10b981;
            border: 2px solid #ffffff;
            border-radius: 50%;
            box-shadow: 0 0 10px rgba(16,185,129,0.6);
          "></div>
        `,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });

      const destMarker = L.marker(destCoords, { icon: destIcon }).addTo(layerGroup);
      destMarker.bindTooltip(`<b>Destination:</b> ${s.destination.name}`, {
        className: 'custom-leaflet-tooltip',
      });

      // C. Live Vehicle / GPS Position Marker
      const headingDeg = s.gpsTelematics?.heading || 45;
      const modeEmoji =
        s.mode === 'air' ? '✈️' : s.mode === 'road' ? '🚛' : s.mode === 'rail' ? '🚂' : '🚢';

      const pulseColor = hasAlert ? 'rgba(239, 68, 68, 0.6)' : 'rgba(6, 182, 212, 0.6)';

      const currentIcon = L.divIcon({
        className: 'custom-leaflet-marker',
        html: `
          <div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;">
            <div style="
              position: absolute;
              inset: 0;
              border-radius: 50%;
              background-color: ${pulseColor};
              animation: ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;
            "></div>
            <div style="
              position: relative;
              width: 28px;
              height: 28px;
              background-color: ${colorHex};
              border: 2px solid #ffffff;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 14px;
              transform: rotate(${headingDeg}deg);
              box-shadow: 0 0 15px ${colorHex};
              cursor: pointer;
            ">
              ${modeEmoji}
            </div>
          </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      const liveMarker = L.marker(currentCoords, { icon: currentIcon }).addTo(layerGroup);

      // Popup content on marker click
      const popupHtml = `
        <div style="
          background-color: #0f172a;
          color: #f8fafc;
          padding: 12px;
          border-radius: 12px;
          font-family: ui-sans-serif, system-ui, sans-serif;
          min-width: 220px;
          border: 1px solid #334155;
          box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5);
        ">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; border-bottom: 1px solid #334155; padding-bottom: 6px;">
            <span style="font-weight: 800; font-size: 13px; font-mono; color: #38bdf8;">${s.id}</span>
            <span style="font-size: 10px; background-color: ${hasAlert ? '#7f1d1d' : '#064e3b'}; color: ${hasAlert ? '#fca5a5' : '#6ee7b7'}; padding: 2px 6px; border-radius: 4px; font-weight: 700;">
              ${s.statusLabel}
            </span>
          </div>

          <div style="font-size: 11px; margin-bottom: 4px; color: #cbd5e1;">
            <b>Moyen :</b> ${s.carrier.vesselOrFlight || s.carrier.name}
          </div>

          <div style="font-size: 11px; margin-bottom: 4px; color: #94a3b8;">
            📍 <b>Position :</b> ${s.currentLocation.name}
          </div>

          ${
            s.gpsTelematics
              ? `
            <div style="font-size: 10px; background-color: #020617; padding: 6px; border-radius: 6px; margin: 6px 0; border: 1px solid #1e293b; font-family: monospace;">
              <div>📡 <b>Balise :</b> ${s.gpsTelematics.deviceId}</div>
              <div>⚡ <b>Vitesse :</b> ${s.gpsTelematics.speed} | Cap ${s.gpsTelematics.headingCardinal}</div>
              <div>🔋 <b>Batterie :</b> ${s.gpsTelematics.batteryLevel}% | Signal ${s.gpsTelematics.signalStrength}%</div>
            </div>
          `
              : ''
          }

          <div style="display: flex; justify-content: space-between; margin-top: 8px; font-size: 10px; color: #94a3b8;">
            <span>Départ : ${s.origin.code}</span>
            <span>ETA : ${s.estimatedEta.split(' ')[0]}</span>
          </div>

          <div style="display: flex; gap: 6px; margin-top: 10px;">
            <button id="leaflet-btn-${s.id}" style="
              flex: 1;
              background: linear-gradient(to right, #0284c7, #2563eb);
              color: white;
              border: none;
              padding: 6px;
              border-radius: 6px;
              font-size: 11px;
              font-weight: 700;
              cursor: pointer;
            ">
              Consulter
            </button>
            <button id="leaflet-reroute-btn-${s.id}" style="
              flex: 1;
              background: linear-gradient(to right, #059669, #0d9488);
              color: white;
              border: none;
              padding: 6px;
              border-radius: 6px;
              font-size: 11px;
              font-weight: 700;
              cursor: pointer;
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 3px;
            ">
              ✨ Trajet IA
            </button>
          </div>
        </div>
      `;

      liveMarker.bindPopup(popupHtml, {
        className: 'dark-leaflet-popup',
        closeButton: true,
      });

      // Handle popup button click inside Leaflet DOM
      liveMarker.on('popupopen', () => {
        const btn = document.getElementById(`leaflet-btn-${s.id}`);
        if (btn) {
          btn.onclick = () => {
            onSelectShipment(s.id);
          };
        }
        const rerouteBtn = document.getElementById(`leaflet-reroute-btn-${s.id}`);
        if (rerouteBtn) {
          rerouteBtn.onclick = () => {
            if (onOpenAiReroute) {
              onOpenAiReroute(s);
            } else {
              onSelectShipment(s.id);
            }
          };
        }
      });

      // Click on live marker triggers selection
      liveMarker.on('click', () => {
        onSelectShipment(s.id);
      });
    });

    // Automatically fit bounds if multiple shipments or on first load
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 8 });
    }
  }, [shipments, selectedShipmentId, showGeofence]);

  // Center on currently selected shipment
  const handleFocusSelected = () => {
    const map = mapInstanceRef.current;
    if (!map || !selectedShipment) return;

    const coords: [number, number] = [
      selectedShipment.currentLocation.coordinates[0],
      selectedShipment.currentLocation.coordinates[1],
    ];

    map.flyTo(coords, 6, {
      duration: 1.5,
    });
  };

  // Fit all bounds
  const handleFitAll = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const bounds = L.latLngBounds([]);
    shipments.forEach((s) => {
      bounds.extend([s.currentLocation.coordinates[0], s.currentLocation.coordinates[1]]);
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  };

  // Zoom In / Out
  const handleZoomIn = () => mapInstanceRef.current?.zoomIn();
  const handleZoomOut = () => mapInstanceRef.current?.zoomOut();

  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden border border-slate-800 shadow-2xl transition-all duration-300 ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : heightClassName
      }`}
    >
      {/* Real Leaflet Map Container */}
      <div ref={mapContainerRef} className="w-full h-full bg-slate-950 z-0" />

      {/* Top HUD Overlay Controls */}
      {showControlPanel && (
        <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          {/* Active Tracker Title Badge */}
          <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md border border-slate-700/80 px-3 py-1.5 rounded-xl shadow-xl flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="font-bold text-xs text-white">
              Carte GPS Spatiale Temps Réel
            </span>
            <span className="text-[10px] font-mono bg-cyan-500/20 text-cyan-300 px-1.5 py-0.5 rounded">
              GNSS + AIS
            </span>
          </div>

          {/* Map Controls Group */}
          <div className="pointer-events-auto flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 p-1 rounded-xl shadow-xl">
            {/* Tile Style Picker */}
            <div className="flex bg-slate-950/80 p-0.5 rounded-lg border border-slate-800 text-[10px] font-semibold">
              <button
                type="button"
                onClick={() => setTileStyle('dark')}
                className={`px-2 py-1 rounded transition ${
                  tileStyle === 'dark' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                🌑 Sombre
              </button>
              <button
                type="button"
                onClick={() => setTileStyle('satellite')}
                className={`px-2 py-1 rounded transition ${
                  tileStyle === 'satellite' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                🛰️ Satellite
              </button>
              <button
                type="button"
                onClick={() => setTileStyle('streets')}
                className={`px-2 py-1 rounded transition ${
                  tileStyle === 'streets' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                🗺️ Carte
              </button>
            </div>

            <div className="h-4 w-px bg-slate-700 mx-1" />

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

            {/* Focus Selected Vessel */}
            <button
              type="button"
              onClick={handleFocusSelected}
              className="p-1.5 hover:bg-slate-800 text-cyan-400 hover:text-cyan-300 rounded-lg transition"
              title="Centrer le zoom sur le navire/véhicule sélectionné"
            >
              <Target className="w-4 h-4" />
            </button>

            {/* Fit All Shipments */}
            <button
              type="button"
              onClick={handleFitAll}
              className="p-1.5 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition"
              title="Voir la vue globale de tous les conteneurs"
            >
              <Globe2 className="w-4 h-4" />
            </button>

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition"
              title={isFullscreen ? 'Quitter le mode plein écran' : 'Plein écran GPS'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      {/* Bottom Live Telemetry HUD Bar */}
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
                <span className="font-bold text-white">{selectedShipment.gpsTelematics.headingCardinal} ({selectedShipment.gpsTelematics.heading}°)</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[9px]">SIGNAL SAT</span>
                <span className="font-bold text-emerald-400">{selectedShipment.gpsTelematics.signalStrength}% ({selectedShipment.gpsTelematics.constellation})</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom CSS overrides for Leaflet Dark popups */}
      <style>{`
        .leaflet-container {
          background-color: #020617 !important;
        }
        .dark-leaflet-popup .leaflet-popup-content-wrapper {
          background-color: transparent !important;
          box-shadow: none !important;
          padding: 0 !important;
        }
        .dark-leaflet-popup .leaflet-popup-tip {
          background-color: #0f172a !important;
        }
        .custom-leaflet-tooltip {
          background-color: #0f172a !important;
          color: #f8fafc !important;
          border: 1px solid #334155 !important;
          border-radius: 6px !important;
          font-size: 11px !important;
          font-family: ui-sans-serif, system-ui, sans-serif !important;
        }
      `}</style>
    </div>
  );
};
