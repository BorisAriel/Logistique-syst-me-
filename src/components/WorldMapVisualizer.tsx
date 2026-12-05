import React, { useState } from 'react';
import { Globe2, Sparkles, Anchor, Navigation } from 'lucide-react';
import { Shipment } from '../data/supplyChainData';
import { GoogleMapsGpsVisualizer } from './GoogleMapsGpsVisualizer';
import { GlobalNetworkMap } from './GlobalNetworkMap';

interface WorldMapVisualizerProps {
  shipments: Shipment[];
  selectedShipmentId?: string | null;
  onSelectShipment: (shipmentId: string) => void;
  onOpenAiReroute?: (shipment: Shipment) => void;
  onOpenIncotermCalculator?: () => void;
  onOpenWhatsApp?: (message: string) => void;
}

export const WorldMapVisualizer: React.FC<WorldMapVisualizerProps> = ({
  shipments,
  selectedShipmentId,
  onSelectShipment,
  onOpenAiReroute,
  onOpenIncotermCalculator,
  onOpenWhatsApp,
}) => {
  const [activeView, setActiveView] = useState<'global_network' | 'live_shipments'>(
    'global_network'
  );

  const currentTarget =
    shipments.find((s) => s.id === selectedShipmentId) || shipments[0];

  return (
    <div
      id="global-network-map-section"
      className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl relative overflow-hidden"
    >
      {/* Top Header & Segmented View Switcher */}
      <div className="flex flex-col gap-4 mb-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-gradient-to-br from-cyan-500/20 to-blue-500/10 border border-cyan-500/30 rounded-xl text-cyan-400 shrink-0">
              <Globe2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2 flex-wrap">
                <span>
                  {activeView === 'global_network'
                    ? 'Carte Mondiale : Réseaux Maritimes, Ports, Aéroports & Embarquements'
                    : 'Carte Google Maps GPS — Suivi des Expéditions'}
                </span>
                {activeView === 'live_shipments' && currentTarget?.activeAiReroute && (
                  <span className="text-[11px] bg-emerald-500/15 text-emerald-300 px-2 py-0.5 rounded-md font-mono border border-emerald-500/30">
                    Trajet IA Actif ({currentTarget.id})
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {activeView === 'global_network'
                  ? 'Afrique, Asie, Amérique, Europe & Océanie — Ports maritimes, aéroports cargo, terminaux d’embarquement et routes océaniques Google Maps'
                  : 'Suivi satellite interactif Google Maps Platform, trajectoires géodésiques et balises en temps réel'}
              </p>
            </div>
          </div>

          {/* Interactive View Tabs */}
          <div className="inline-flex bg-slate-950/90 border border-slate-800 p-1 rounded-xl self-start xl:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setActiveView('global_network')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeView === 'global_network'
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Anchor className="w-3.5 h-3.5" />
              <span>Réseau Mondial (5 Continents)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('live_shipments')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeView === 'live_shipments'
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Suivi GPS ({shipments.length})</span>
            </button>
          </div>
        </div>

        {/* Live Shipments Secondary Controls Bar */}
        {activeView === 'live_shipments' && (
          <div className="flex items-center justify-between gap-3 text-xs text-slate-300 flex-wrap pt-2 border-t border-slate-800/80">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                <span>Maritime</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                <span>Aérien</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span>Routier</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span>Itinéraire IA</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400 animate-pulse" />
                <span>Alerte</span>
              </div>
            </div>

            {onOpenAiReroute && currentTarget && (
              <button
                type="button"
                onClick={() => onOpenAiReroute(currentTarget)}
                className="flex items-center gap-1.5 text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 px-3 py-1.5 rounded-xl shadow-lg shadow-emerald-500/20 transition active:scale-95"
                title="Modifier le trajet du conteneur avec l'IA"
              >
                <Sparkles className="w-3.5 h-3.5 text-slate-950" />
                <span>Modifier Trajet IA ({currentTarget.id})</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Active Map View */}
      {activeView === 'global_network' ? (
        <GlobalNetworkMap
          heightClassName="h-[540px] sm:h-[600px]"
          onOpenIncotermCalculator={onOpenIncotermCalculator}
          onOpenWhatsApp={onOpenWhatsApp}
        />
      ) : (
        <GoogleMapsGpsVisualizer
          shipments={shipments}
          selectedShipmentId={selectedShipmentId}
          onSelectShipment={onSelectShipment}
          onOpenAiReroute={onOpenAiReroute}
          heightClassName="h-[480px] sm:h-[520px]"
          showControlPanel={true}
        />
      )}
    </div>
  );
};

