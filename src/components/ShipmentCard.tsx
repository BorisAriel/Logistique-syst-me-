import React from 'react';
import {
  Ship,
  Plane,
  Truck,
  Train,
  ArrowRight,
  Clock,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Bot,
  ExternalLink,
  Thermometer,
  ShieldAlert,
  ChevronRight,
  Sparkles,
  MessageSquare,
} from 'lucide-react';
import { Shipment } from '../data/supplyChainData';

interface ShipmentCardProps {
  shipment: Shipment;
  onSelect: (shipment: Shipment) => void;
  onAskAtlas: (prompt: string) => void;
  onOpenCommissionnaireForShipment?: (shipment: Shipment) => void;
  onOpenAiReroute?: (shipment: Shipment) => void;
  isCompact?: boolean;
}

export const ShipmentCard: React.FC<ShipmentCardProps> = ({
  shipment,
  onSelect,
  onAskAtlas,
  onOpenCommissionnaireForShipment,
  onOpenAiReroute,
  isCompact = false,
}) => {
  const getModeIcon = () => {
    switch (shipment.mode) {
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

  const getStatusBadge = () => {
    if (shipment.alertSeverity === 'critical' || shipment.delayHours > 24) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-red-500/15 text-red-300 border border-red-500/30">
          <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
          <span>Retard critique (+{shipment.delayHours}h)</span>
        </span>
      );
    }
    if (shipment.delayHours > 0) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span>Retard modéré (+{shipment.delayHours}h)</span>
        </span>
      );
    }
    if (shipment.status === 'out_for_delivery') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
          <Truck className="w-3.5 h-3.5 text-cyan-400" />
          <span>En livraison finale</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
        <span>Sur trajectoire nominale</span>
      </span>
    );
  };

  const completedMilestones = shipment.milestones.filter((m) => m.completed).length;
  const progressPercent = Math.round(
    (completedMilestones / shipment.milestones.length) * 100
  );

  return (
    <div
      className={`bg-slate-850 hover:bg-slate-800 border border-slate-750 hover:border-slate-650 shadow-lg transition-all group flex flex-col justify-between ${
        isCompact
          ? 'p-3.5 sm:p-4 rounded-xl'
          : 'p-4 sm:p-5 rounded-2xl'
      }`}
    >
      <div>
        {/* Top bar with Tracking ID, Mode and Status */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <span className="p-1.5 sm:p-2 rounded-xl bg-slate-800 border border-slate-700/80 group-hover:scale-105 transition-transform">
              {getModeIcon()}
            </span>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-mono font-bold text-white text-xs sm:text-sm tracking-wide">
                  {shipment.id}
                </span>
                {shipment.launchedBy && (
                  <span
                    className="text-[9px] font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 px-1.5 py-0.2 rounded-full"
                    title={`Ordre initié par ${shipment.launchedBy}`}
                  >
                    Lancé par vous
                  </span>
                )}
                {shipment.activeAiReroute && (
                  <span
                    className="text-[9px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.2 rounded-full"
                    title={`Itinéraire IA calculé: ${shipment.activeAiReroute.summary}`}
                  >
                    ✨ Trajet IA
                  </span>
                )}
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-400 truncate max-w-[140px] sm:max-w-none">
                {shipment.carrier.name}
              </p>
            </div>
          </div>
          <div>{getStatusBadge()}</div>
        </div>

        {/* Origin & Destination route */}
        <div className={`bg-slate-900/80 rounded-xl border border-slate-800 ${isCompact ? 'p-2.5 my-2' : 'p-3 my-3'}`}>
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-slate-200">
            <div className="flex items-center gap-1.5 truncate max-w-[46%]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              <span className="truncate" title={shipment.origin.name}>
                {shipment.origin.name.split('(')[0]}
              </span>
            </div>
            <ArrowRight className="w-3 h-3 text-slate-500 shrink-0 mx-1.5" />
            <div className="flex items-center gap-1.5 justify-end truncate max-w-[46%]">
              <span className="truncate text-right" title={shipment.destination.name}>
                {shipment.destination.name.split('(')[0]}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
            </div>
          </div>

          {/* Current position & GPS Telematics */}
          <div className="mt-2 pt-1.5 border-t border-slate-800 flex items-center justify-between text-[10px] sm:text-[11px] text-slate-400">
            <span className="flex items-center gap-1 truncate">
              <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
              <span className="truncate">{shipment.currentLocation.name.split('(')[0]}</span>
            </span>
            {shipment.gpsTelematics ? (
              <span className="font-mono text-[9px] sm:text-[10px] text-cyan-300 bg-cyan-950/60 border border-cyan-800/50 px-1.5 py-0.5 rounded shrink-0">
                {shipment.gpsTelematics.speed}
              </span>
            ) : (
              <span className="shrink-0 text-slate-400 text-[10px]">
                {shipment.currentLocation.updatedAt.split(' ')[0]}
              </span>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className={`space-y-1 ${isCompact ? 'my-2' : 'my-2.5'}`}>
          <div className="flex items-center justify-between text-[10px] sm:text-[11px]">
            <span className="text-slate-400">
              Jalons : {completedMilestones}/{shipment.milestones.length}
            </span>
            <span className="text-slate-300 font-mono font-medium">{progressPercent}%</span>
          </div>
          <div className="w-full h-1 sm:h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                shipment.delayHours > 24
                  ? 'bg-gradient-to-r from-red-500 to-amber-500'
                  : 'bg-gradient-to-r from-cyan-500 to-blue-500'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Cargo Telematics summary */}
        <div className="grid grid-cols-2 gap-1.5 text-[10px] sm:text-[11px] text-slate-300 bg-slate-900/40 p-2 sm:p-2.5 rounded-lg border border-slate-800/80 mb-2.5">
          <div>
            <span className="text-slate-400 block text-[9px] sm:text-[10px]">Fret</span>
            <span className="font-medium truncate block text-slate-200">
              {shipment.cargoDetails.type.split('&')[0]}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[9px] sm:text-[10px]">ETA Finale</span>
            <span
              className={`font-semibold block truncate ${
                shipment.delayHours > 0 ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {shipment.estimatedEta.split(' ')[0]} {shipment.estimatedEta.split(' ')[1]}
            </span>
          </div>
          {shipment.gpsTelematics && (
            <div className="col-span-2 pt-1 border-t border-slate-800/80 flex items-center justify-between text-[9px] sm:text-[10px] font-mono text-cyan-300">
              <span className="truncate">
                GPS: {shipment.gpsTelematics.dmsFormat}
              </span>
              <span className="text-slate-400 shrink-0 ml-1">
                {shipment.gpsTelematics.headingCardinal}
              </span>
            </div>
          )}
          {shipment.cargoDetails.currentTemp && (
            <div className="col-span-2 pt-1 border-t border-slate-800/80 flex items-center gap-1.5 text-cyan-300 font-mono text-[9px] sm:text-[10px]">
              <Thermometer className="w-3 h-3 text-cyan-400 shrink-0" />
              <span className="truncate">
                {shipment.cargoDetails.currentTemp} ({shipment.cargoDetails.temperatureRange})
              </span>
            </div>
          )}
        </div>

        {/* Delay alert banner if critical */}
        {shipment.alertReason && (
          <div className="bg-red-950/40 border border-red-800/50 rounded-xl p-2 sm:p-2.5 text-xs text-red-200 mb-2.5 flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <span className="font-semibold block text-red-300 text-[11px]">
                Alerte de fret :
              </span>
              <p className="text-[10px] text-red-200/90 leading-tight mt-0.5 line-clamp-2">
                {shipment.alertReason}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="pt-2 sm:pt-2.5 border-t border-slate-800 flex items-center gap-2">
        <button
          onClick={() => onSelect(shipment)}
          className="flex-1 text-[11px] sm:text-xs font-semibold bg-slate-800 hover:bg-slate-750 text-slate-200 py-1.5 sm:py-2 px-2.5 rounded-xl border border-slate-700/80 transition flex items-center justify-center gap-1"
        >
          <span>Détails</span>
          <ChevronRight className="w-3 h-3" />
        </button>

        <button
          onClick={() =>
            onAskAtlas(
              `Quel est le statut de l'expédition ${shipment.id} ? Peux-tu me détailler les étapes et les solutions de contournement ?`
            )
          }
          className="text-[11px] sm:text-xs font-semibold bg-blue-600/20 hover:bg-blue-600/30 text-cyan-300 border border-blue-500/30 py-1.5 sm:py-2 px-2.5 rounded-xl transition flex items-center justify-center gap-1"
          title="Interroger Atlas sur cette expédition"
        >
          <Bot className="w-3 h-3 text-cyan-400" />
          <span>Atlas</span>
        </button>

        {onOpenAiReroute && (
          <button
            onClick={() => onOpenAiReroute(shipment)}
            className="text-[11px] sm:text-xs font-bold bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 py-1.5 sm:py-2 px-2.5 rounded-xl transition flex items-center justify-center gap-1 shadow-sm"
            title="Modifier le trajet de ce conteneur avec l'IA"
          >
            <Sparkles className="w-3 h-3 text-emerald-400" />
            <span>Trajet IA</span>
          </button>
        )}

        {onOpenCommissionnaireForShipment && (
          <button
            onClick={() => onOpenCommissionnaireForShipment(shipment)}
            className="text-[11px] sm:text-xs font-semibold bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 py-1.5 sm:py-2 px-2.5 rounded-xl transition flex items-center justify-center gap-1"
            title="Contacter le commissionnaire pour cette expédition"
          >
            <MessageSquare className="w-3 h-3 text-indigo-400" />
            <span className="hidden xs:inline">Transitaire</span>
          </button>
        )}
      </div>
    </div>
  );
};
