/// <reference types="google.maps" />
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  InfoWindow,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Anchor,
  Plane,
  Ship,
  Compass,
  Search,
  Layers,
  Maximize2,
  Minimize2,
  MapPin,
  Globe2,
  Calculator,
  Phone,
  X,
  Loader2,
  Navigation,
  ChevronRight,
  Route as RouteIcon,
} from 'lucide-react';
import {
  CONTINENT_VIEWS,
  ContinentId,
  GLOBAL_LOGISTICS_HUBS,
  GLOBAL_NETWORK_ROUTES,
  HubCategory,
  LogisticsHub,
  NetworkRoute,
} from '../data/globalNetworkData';

interface LiveGooglePlaceMarker {
  id: string;
  name: string;
  address: string;
  position: { lat: number; lng: number };
}

interface GlobalNetworkMapProps {
  heightClassName?: string;
  onOpenIncotermCalculator?: () => void;
  onOpenWhatsApp?: (message: string) => void;
}

// Overlay component to draw geodesic maritime & air routes using google.maps.Polyline
const GlobalRoutesPolylineLayer: React.FC<{
  routes: NetworkRoute[];
  highlightedRouteId: string | null;
  onSelectRoute: (route: NetworkRoute) => void;
}> = ({ routes, highlightedRouteId, onSelectRoute }) => {
  const map = useMap();
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!map) return;

    // Clean existing polylines
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    routes.forEach((route) => {
      const isHighlighted = highlightedRouteId === route.id;
      const isDimmed = highlightedRouteId !== null && !isHighlighted;
      const path = route.path.map(([lat, lng]) => ({ lat, lng }));

      const line = new google.maps.Polyline({
        path,
        geodesic: true,
        strokeColor: route.color,
        strokeOpacity: route.mode === 'air' ? 0 : isHighlighted ? 0.98 : isDimmed ? 0.25 : 0.78,
        strokeWeight: isHighlighted ? 4.5 : route.mode === 'maritime' ? 2.6 : 2,
        icons:
          route.mode === 'air'
            ? [
                {
                  icon: {
                    path: 'M 0,-1 0,1',
                    strokeOpacity: isHighlighted ? 1 : isDimmed ? 0.25 : 0.85,
                    strokeColor: route.color,
                    scale: isHighlighted ? 3 : 2.2,
                  },
                  offset: '0',
                  repeat: '14px',
                },
              ]
            : undefined,
        map,
      });

      line.addListener('click', () => {
        onSelectRoute(route);
      });

      polylinesRef.current.push(line);
    });

    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, routes, highlightedRouteId, onSelectRoute]);

  return null;
};

// Camera controller for continent zoom & hub focus
const GlobalMapCameraController: React.FC<{
  continent: ContinentId;
  focusTarget: { lat: number; lng: number; zoom: number; nonce: number } | null;
}> = ({ continent, focusTarget }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    const view = CONTINENT_VIEWS[continent];
    map.panTo(view.center);
    map.setZoom(view.zoom);
  }, [map, continent]);

  useEffect(() => {
    if (!map || !focusTarget) return;
    map.panTo({ lat: focusTarget.lat, lng: focusTarget.lng });
    map.setZoom(focusTarget.zoom);
  }, [map, focusTarget]);

  return null;
};

// Live Places API (New) Search Runner inside APIProvider context
const LivePlacesSearchBridge: React.FC<{
  queryNonce: { query: string; nonce: number } | null;
  onResults: (places: LiveGooglePlaceMarker[], error?: string) => void;
}> = ({ queryNonce, onResults }) => {
  const placesLib = useMapsLibrary('places');

  useEffect(() => {
    if (!queryNonce || !queryNonce.query.trim()) return;
    if (!placesLib) {
      onResults([], 'Bibliothèque Google Places en cours de chargement...');
      return;
    }

    let cancelled = false;
    const runSearch = async () => {
      try {
        const PlaceClass = (placesLib as any).Place;
        if (!PlaceClass || typeof PlaceClass.searchByText !== 'function') {
          onResults([], 'API Places (New) indisponible dans cette session.');
          return;
        }
        const { places } = await PlaceClass.searchByText({
          textQuery: queryNonce.query,
          fields: ['id', 'displayName', 'formattedAddress', 'location'],
          maxResultCount: 6,
          language: 'fr',
        });

        if (cancelled) return;
        const mapped: LiveGooglePlaceMarker[] = (places || [])
          .filter((p: any) => p.location)
          .map((p: any, idx: number) => ({
            id: p.id || `live-place-${idx}`,
            name: p.displayName || queryNonce.query,
            address: p.formattedAddress || 'Localisation vérifiée Google Maps',
            position: {
              lat: typeof p.location.lat === 'function' ? p.location.lat() : p.location.lat,
              lng: typeof p.location.lng === 'function' ? p.location.lng() : p.location.lng,
            },
          }));
        onResults(mapped);
      } catch (err: any) {
        if (!cancelled) {
          const msg = String(err?.message || err);
          if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          onResults([], 'Recherche live Google Places indisponible pour cette requête.');
        }
      }
    };

    runSearch();
    return () => {
      cancelled = true;
    };
  }, [placesLib, queryNonce, onResults]);

  return null;
};

export const GlobalNetworkMap: React.FC<GlobalNetworkMapProps> = ({
  heightClassName = 'h-[540px] sm:h-[580px]',
  onOpenIncotermCalculator,
  onOpenWhatsApp,
}) => {
  const [activeContinent, setActiveContinent] = useState<ContinentId>('all');
  const [showPorts, setShowPorts] = useState(true);
  const [showAirports, setShowAirports] = useState(true);
  const [showBoarding, setShowBoarding] = useState(true);
  const [showMaritimeRoutes, setShowMaritimeRoutes] = useState(true);
  const [showAirRoutes, setShowAirRoutes] = useState(true);
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'satellite' | 'hybrid' | 'terrain'>('hybrid');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedHub, setSelectedHub] = useState<LogisticsHub | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<NetworkRoute | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showDirectory, setShowDirectory] = useState(true);
  const [focusTarget, setFocusTarget] = useState<{
    lat: number;
    lng: number;
    zoom: number;
    nonce: number;
  } | null>(null);

  // Live Google Places API (New) lookup state
  const [liveSearchRequest, setLiveSearchRequest] = useState<{ query: string; nonce: number } | null>(null);
  const [livePlaces, setLivePlaces] = useState<LiveGooglePlaceMarker[]>([]);
  const [selectedLivePlace, setSelectedLivePlace] = useState<LiveGooglePlaceMarker | null>(null);
  const [liveSearchLoading, setLiveSearchLoading] = useState(false);
  const [liveSearchError, setLiveSearchError] = useState<string | null>(null);

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  const filteredHubs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return GLOBAL_LOGISTICS_HUBS.filter((hub) => {
      if (activeContinent !== 'all' && hub.continent !== activeContinent) return false;
      if (hub.category === 'port' && !showPorts) return false;
      if (hub.category === 'airport' && !showAirports) return false;
      if (hub.category === 'boarding' && !showBoarding) return false;
      if (!q) return true;
      return (
        hub.name.toLowerCase().includes(q) ||
        hub.code.toLowerCase().includes(q) ||
        hub.country.toLowerCase().includes(q) ||
        hub.details.toLowerCase().includes(q)
      );
    });
  }, [activeContinent, showPorts, showAirports, showBoarding, searchTerm]);

  const filteredRoutes = useMemo(() => {
    return GLOBAL_NETWORK_ROUTES.filter((route) => {
      if (route.mode === 'maritime' && !showMaritimeRoutes) return false;
      if (route.mode === 'air' && !showAirRoutes) return false;
      if (activeContinent !== 'all' && !route.continents.includes(activeContinent)) return false;
      return true;
    });
  }, [activeContinent, showMaritimeRoutes, showAirRoutes]);

  const counts = useMemo(() => {
    let ports = 0;
    let airports = 0;
    let boarding = 0;
    filteredHubs.forEach((h) => {
      if (h.category === 'port') ports++;
      else if (h.category === 'airport') airports++;
      else boarding++;
    });
    return { ports, airports, boarding };
  }, [filteredHubs]);

  const handleFocusHub = (hub: LogisticsHub) => {
    setSelectedHub(hub);
    setSelectedLivePlace(null);
    setFocusTarget({
      lat: hub.coordinates[0],
      lng: hub.coordinates[1],
      zoom: 6,
      nonce: Date.now(),
    });
  };

  const handleRunLiveGoogleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setLiveSearchLoading(true);
    setLiveSearchError(null);
    setLiveSearchRequest({
      query: searchTerm.trim(),
      nonce: Date.now(),
    });
  };

  const handleLivePlacesResult = React.useCallback(
    (places: LiveGooglePlaceMarker[], error?: string) => {
      setLiveSearchLoading(false);
      setLivePlaces(places);
      setLiveSearchError(error || (places.length === 0 ? 'Aucun lieu trouvé sur Google Maps pour cette recherche.' : null));
      if (places.length > 0) {
        setSelectedLivePlace(places[0]);
        setSelectedHub(null);
        setFocusTarget({
          lat: places[0].position.lat,
          lng: places[0].position.lng,
          zoom: 8,
          nonce: Date.now(),
        });
      }
    },
    []
  );

  const getCategoryLabel = (cat: HubCategory) => {
    if (cat === 'port') return 'Port Maritime';
    if (cat === 'airport') return 'Aéroport Cargo';
    return 'Point d’Embarquement';
  };

  return (
    <APIProvider apiKey={apiKey} language="fr" region="FR" solutionChannel="GMP_aistudio">
      <LivePlacesSearchBridge
        queryNonce={liveSearchRequest}
        onResults={handleLivePlacesResult}
      />

      <div
        className={`flex flex-col bg-slate-950 border border-slate-800 overflow-hidden transition-all ${
          isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : 'rounded-2xl'
        }`}
      >
        {/* Top Filter & Continent Control Bar */}
        <div className="p-3 bg-slate-900 border-b border-slate-800 space-y-2.5 shrink-0">
          {/* Row 1: Continents & Search */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* 5 Continents Selector */}
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 overflow-x-auto">
              {(Object.keys(CONTINENT_VIEWS) as ContinentId[]).map((cid) => (
                <button
                  key={cid}
                  type="button"
                  onClick={() => {
                    setActiveContinent(cid);
                    setSelectedRoute(null);
                  }}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition ${
                    activeContinent === cid
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {CONTINENT_VIEWS[cid].label}
                </button>
              ))}
            </div>

            {/* Search Input + Live Google Maps Places Lookup */}
            <form onSubmit={handleRunLiveGoogleSearch} className="flex items-center gap-1.5 flex-1 min-w-[240px] max-w-md">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Port, aéroport, code IATA/UNLOCODE ou lieu..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-8 pr-7 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      setLivePlaces([]);
                      setLiveSearchError(null);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={liveSearchLoading || !searchTerm.trim()}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-cyan-300 border border-slate-700 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1 transition"
                title="Rechercher n'importe quel port, aéroport ou terminal en direct sur Google Maps"
              >
                {liveSearchLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <MapPin className="w-3.5 h-3.5" />
                )}
                <span>Recherche Live</span>
              </button>
            </form>
          </div>

          {/* Row 2: Layer Toggles, Map Mode & Fullscreen */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowPorts((v) => !v)}
                className={`px-2.5 py-1 rounded-md border font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
                  showPorts
                    ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                    : 'bg-slate-950 border-slate-800 text-slate-500'
                }`}
              >
                <Anchor className="w-3.5 h-3.5" />
                <span>Ports ({counts.ports})</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAirports((v) => !v)}
                className={`px-2.5 py-1 rounded-md border font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
                  showAirports
                    ? 'bg-purple-500/15 border-purple-500/40 text-purple-300'
                    : 'bg-slate-950 border-slate-800 text-slate-500'
                }`}
              >
                <Plane className="w-3.5 h-3.5" />
                <span>Aéroports ({counts.airports})</span>
              </button>

              <button
                type="button"
                onClick={() => setShowBoarding((v) => !v)}
                className={`px-2.5 py-1 rounded-md border font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
                  showBoarding
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : 'bg-slate-950 border-slate-800 text-slate-500'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Embarquements ({counts.boarding})</span>
              </button>

              <button
                type="button"
                onClick={() => setShowMaritimeRoutes((v) => !v)}
                className={`px-2.5 py-1 rounded-md border font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
                  showMaritimeRoutes
                    ? 'bg-blue-500/15 border-blue-500/40 text-blue-300'
                    : 'bg-slate-950 border-slate-800 text-slate-500'
                }`}
              >
                <Ship className="w-3.5 h-3.5" />
                <span>Réseaux Maritimes</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAirRoutes((v) => !v)}
                className={`px-2.5 py-1 rounded-md border font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
                  showAirRoutes
                    ? 'bg-fuchsia-500/15 border-fuchsia-500/40 text-fuchsia-300'
                    : 'bg-slate-950 border-slate-800 text-slate-500'
                }`}
              >
                <RouteIcon className="w-3.5 h-3.5" />
                <span>Couloirs Aériens</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Map Type */}
              <div className="flex bg-slate-950 p-0.5 rounded-md border border-slate-800">
                {(
                  [
                    { id: 'roadmap', label: 'Plan' },
                    { id: 'hybrid', label: 'Hybride' },
                    { id: 'satellite', label: 'Satellite' },
                    { id: 'terrain', label: 'Relief' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMapTypeId(t.id)}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition ${
                      mapTypeId === t.id ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowDirectory((v) => !v)}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md text-[11px] font-medium whitespace-nowrap flex items-center gap-1 transition"
              >
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>{showDirectory ? 'Masquer liste' : 'Liste hubs'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md transition"
                title={isFullscreen ? 'Quitter le plein écran' : 'Afficher en plein écran'}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {liveSearchError && (
            <div className="text-[11px] text-amber-300 bg-amber-950/40 border border-amber-500/30 rounded-lg px-3 py-1.5">
              {liveSearchError}
            </div>
          )}
        </div>

        {/* Main Split: Google Map Canvas + Interactive Directory Sidebar */}
        <div className={`relative flex-1 flex flex-col lg:flex-row ${isFullscreen ? 'min-h-0' : heightClassName}`}>
          {/* Google Maps Canvas */}
          <div className="relative flex-1 min-h-[380px] h-full">
            <Map
              mapId="DEMO_MAP_ID"
              defaultCenter={{ lat: 16, lng: 18 }}
              defaultZoom={2}
              mapTypeId={mapTypeId}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              gestureHandling="greedy"
              disableDefaultUI={false}
              className="w-full h-full"
            >
              <GlobalMapCameraController
                continent={activeContinent}
                focusTarget={focusTarget}
              />

              <GlobalRoutesPolylineLayer
                routes={filteredRoutes}
                highlightedRouteId={selectedRoute?.id || null}
                onSelectRoute={(route) => setSelectedRoute(route)}
              />

              {/* Hub AdvancedMarkers */}
              {filteredHubs.map((hub) => {
                const isSelected = selectedHub?.id === hub.id;
                const pos = { lat: hub.coordinates[0], lng: hub.coordinates[1] };

                const markerStyle =
                  hub.category === 'port'
                    ? 'bg-cyan-600 border-cyan-200 text-white'
                    : hub.category === 'airport'
                    ? 'bg-purple-600 border-purple-200 text-white'
                    : 'bg-amber-500 border-amber-100 text-slate-950';

                return (
                  <AdvancedMarker
                    key={hub.id}
                    position={pos}
                    title={`${hub.name} (${hub.code})`}
                    onClick={() => handleFocusHub(hub)}
                  >
                    <div
                      className={`flex items-center justify-center rounded-full border-2 shadow-md cursor-pointer transition-transform ${markerStyle} ${
                        isSelected ? 'w-8 h-8 scale-125 ring-4 ring-white/40 z-30' : 'w-6 h-6 hover:scale-110'
                      }`}
                    >
                      {hub.category === 'port' ? (
                        <Anchor className="w-3.5 h-3.5" />
                      ) : hub.category === 'airport' ? (
                        <Plane className="w-3.5 h-3.5" />
                      ) : (
                        <Compass className="w-3.5 h-3.5" />
                      )}
                    </div>
                  </AdvancedMarker>
                );
              })}

              {/* Live Google Places API (New) Search Markers */}
              {livePlaces.map((place) => (
                <AdvancedMarker
                  key={place.id}
                  position={place.position}
                  title={place.name}
                  onClick={() => {
                    setSelectedLivePlace(place);
                    setSelectedHub(null);
                  }}
                >
                  <div className="w-7 h-7 rounded-full bg-emerald-500 border-2 border-white text-slate-950 flex items-center justify-center shadow-lg cursor-pointer hover:scale-110 transition-transform">
                    <MapPin className="w-4 h-4" />
                  </div>
                </AdvancedMarker>
              ))}

              {/* InfoWindow for Selected Hub */}
              {selectedHub && (
                <InfoWindow
                  position={{
                    lat: selectedHub.coordinates[0],
                    lng: selectedHub.coordinates[1],
                  }}
                  onCloseClick={() => setSelectedHub(null)}
                >
                  <div className="p-1.5 text-slate-900 font-sans max-w-[270px] text-xs space-y-2">
                    <div className="border-b border-slate-200 pb-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-950 text-sm leading-tight">
                          {selectedHub.name}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-blue-700 shrink-0">
                          {selectedHub.code}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        {getCategoryLabel(selectedHub.category)} · {selectedHub.country}
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-700 leading-relaxed">
                      {selectedHub.details}
                    </p>

                    <div className="text-[11px] text-slate-600 space-y-0.5">
                      <div>
                        <strong>Capacité :</strong> {selectedHub.capacityLabel}
                      </div>
                      <div className="font-mono tabular-nums">
                        <strong>GPS :</strong> {selectedHub.coordinates[0].toFixed(3)}, {selectedHub.coordinates[1].toFixed(3)}
                      </div>
                      <div>
                        <strong>Services :</strong> {selectedHub.keyServices.join(' · ')}
                      </div>
                    </div>

                    <div className="pt-1.5 border-t border-slate-200 flex items-center gap-1.5 flex-wrap">
                      {onOpenIncotermCalculator && (
                        <button
                          type="button"
                          onClick={onOpenIncotermCalculator}
                          className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-semibold flex items-center gap-1"
                        >
                          <Calculator className="w-3 h-3" />
                          <span>Calculer fret</span>
                        </button>
                      )}
                      {onOpenWhatsApp && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenWhatsApp(
                              `Demande d'information & cotation pour le hub ${selectedHub.name} (${selectedHub.code}, ${selectedHub.country}) — ${getCategoryLabel(selectedHub.category)}.`
                            )
                          }
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </button>
                      )}
                    </div>
                  </div>
                </InfoWindow>
              )}

              {/* InfoWindow for Live Google Places Result */}
              {selectedLivePlace && (
                <InfoWindow
                  position={selectedLivePlace.position}
                  onCloseClick={() => setSelectedLivePlace(null)}
                >
                  <div className="p-1.5 text-slate-900 font-sans max-w-[250px] text-xs space-y-1.5">
                    <div className="font-bold text-slate-950 text-sm">{selectedLivePlace.name}</div>
                    <div className="text-[11px] text-emerald-700 font-semibold">
                      Résultat vérifié Google Maps Places
                    </div>
                    <div className="text-[11px] text-slate-700">{selectedLivePlace.address}</div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-600">
                      GPS : {selectedLivePlace.position.lat.toFixed(4)}, {selectedLivePlace.position.lng.toFixed(4)}
                    </div>
                  </div>
                </InfoWindow>
              )}
            </Map>

            {/* Selected Route Banner Overlay at bottom-left of Map */}
            {selectedRoute && (
              <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-md bg-slate-950/95 border border-slate-700 rounded-xl p-3 text-xs text-slate-200 shadow-xl z-20">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-white flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: selectedRoute.color }}
                      />
                      <span>{selectedRoute.name}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {selectedRoute.mode === 'maritime' ? 'Réseau Maritime' : 'Couloir Aérien Cargo'} · Transit moyen :{' '}
                      <strong className="text-cyan-300 font-mono">{selectedRoute.transitDays}</strong>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                      {selectedRoute.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedRoute(null)}
                    className="text-slate-400 hover:text-white p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Directory Sidebar (Hubs & Networks) */}
          {showDirectory && (
            <aside className="w-full lg:w-80 bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col max-h-[260px] lg:max-h-full overflow-hidden shrink-0">
              <div className="px-3.5 py-2.5 bg-slate-950/70 border-b border-slate-800 flex items-center justify-between text-xs">
                <span className="font-semibold text-white">
                  Annuaire ({filteredHubs.length} hubs · {filteredRoutes.length} réseaux)
                </span>
                <span className="text-[11px] text-slate-400">
                  {CONTINENT_VIEWS[activeContinent].label}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
                {/* Active Maritime & Air Networks List */}
                <div className="p-3 space-y-1.5 bg-slate-950/30">
                  <div className="text-[11px] font-semibold text-slate-400 mb-1">
                    Réseaux Maritimes & Aériens ({filteredRoutes.length})
                  </div>
                  {filteredRoutes.map((route) => {
                    const active = selectedRoute?.id === route.id;
                    return (
                      <button
                        key={route.id}
                        type="button"
                        onClick={() => setSelectedRoute(active ? null : route)}
                        className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-blue-600/20 border border-blue-500/40 text-white'
                            : 'bg-slate-950/60 hover:bg-slate-800/70 text-slate-300 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: route.color }}
                          />
                          <div className="truncate">
                            <div className="font-medium truncate">{route.name}</div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {route.mode === 'maritime' ? 'Maritime' : 'Aérien'} · {route.transitDays}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      </button>
                    );
                  })}
                </div>

                {/* Hubs Directory */}
                <div className="p-2 space-y-1">
                  <div className="px-1.5 py-1 text-[11px] font-semibold text-slate-400">
                    Ports, Aéroports & Points d’Embarquement ({filteredHubs.length})
                  </div>
                  {filteredHubs.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">
                      Aucun hub dans ce filtre. Utilisez « Recherche Live » pour interroger Google Maps.
                    </div>
                  ) : (
                    filteredHubs.map((hub) => {
                      const active = selectedHub?.id === hub.id;
                      return (
                        <button
                          key={hub.id}
                          type="button"
                          onClick={() => handleFocusHub(hub)}
                          className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition flex items-start justify-between gap-2 ${
                            active
                              ? 'bg-blue-600/20 border border-blue-500/40 text-white'
                              : 'hover:bg-slate-800/70 text-slate-300 border border-transparent'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-100 truncate flex items-center gap-1.5">
                              {hub.category === 'port' ? (
                                <Anchor className="w-3 h-3 text-cyan-400 shrink-0" />
                              ) : hub.category === 'airport' ? (
                                <Plane className="w-3 h-3 text-purple-400 shrink-0" />
                              ) : (
                                <Compass className="w-3 h-3 text-amber-400 shrink-0" />
                              )}
                              <span className="truncate">{hub.name}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {hub.country} · <span className="font-mono text-slate-300">{hub.code}</span>
                            </div>
                          </div>
                          <Navigation className="w-3 h-3 text-slate-500 shrink-0 mt-1" />
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </APIProvider>
  );
};
