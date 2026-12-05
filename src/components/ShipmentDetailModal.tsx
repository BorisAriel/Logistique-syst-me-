import React, { useState } from 'react';
import {
  X,
  Ship,
  Plane,
  Truck,
  Train,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  MapPin,
  Bot,
  Thermometer,
  ShieldAlert,
  Sparkles,
  Check,
  FileText,
  Boxes,
  Loader2,
  MessageSquare,
  Phone,
  Mail,
} from 'lucide-react';
import { Shipment, ContingencyPlan } from '../data/supplyChainData';

interface ShipmentDetailModalProps {
  shipment: Shipment | null;
  onClose: () => void;
  onAskAtlas: (prompt: string) => void;
  onPlanApproved: (shipmentId: string, planId: string) => void;
  onOpenCommissionnaire?: (shipment: Shipment) => void;
  onOpenAiReroute?: (shipment: Shipment) => void;
  onOpenWhatsApp?: (message: string, shipmentId: string) => void;
  onSendEmailAlert?: (shipment: Shipment) => void;
}

export const ShipmentDetailModal: React.FC<ShipmentDetailModalProps> = ({
  shipment,
  onClose,
  onAskAtlas,
  onPlanApproved,
  onOpenCommissionnaire,
  onOpenAiReroute,
  onOpenWhatsApp,
  onSendEmailAlert,
}) => {
  const [activatingPlanId, setActivatingPlanId] = useState<string | null>(null);

  if (!shipment) return null;

  const handleApprovePlan = async (plan: ContingencyPlan) => {
    setActivatingPlanId(plan.id);
    try {
      const response = await fetch('/api/actions/contingency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shipmentId: shipment.id,
          planId: plan.id,
          tenantId: shipment.tenantId,
        }),
      });
      if (response.ok) {
        onPlanApproved(shipment.id, plan.id);
      }
    } catch (e) {
      console.error('Error activating plan:', e);
    } finally {
      setActivatingPlanId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl text-slate-100 flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900/95 backdrop-blur z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-slate-800 border border-slate-700">
              {shipment.mode === 'sea' ? (
                <Ship className="w-5 h-5 text-cyan-400" />
              ) : shipment.mode === 'air' ? (
                <Plane className="w-5 h-5 text-sky-400" />
              ) : (
                <Truck className="w-5 h-5 text-amber-400" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white font-mono">
                  {shipment.id}
                </h3>
                <span className="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-medium">
                  {shipment.carrier.name}
                </span>
                {shipment.delayHours > 0 ? (
                  <span className="text-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-semibold">
                    +{shipment.delayHours}h de retard
                  </span>
                ) : (
                  <span className="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-semibold">
                    À l’heure
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Réf Client : {shipment.referenceClient} • Booking : {shipment.carrier.bookingRef}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content body */}
        <div className="p-6 space-y-6 flex-1">
          {/* Key Routing Bar */}
          <div className="bg-slate-850 p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] text-slate-400 uppercase font-semibold">Origine</span>
              <div className="text-sm font-semibold text-white mt-0.5">{shipment.origin.name}</div>
              <div className="text-xs text-slate-400">{shipment.origin.departureDate}</div>
            </div>

            <div className="hidden sm:flex flex-col items-center">
              <span className="text-xs text-cyan-400 font-medium">
                {shipment.mode.toUpperCase()} • {shipment.carrier.vesselOrFlight || 'Direct'}
              </span>
              <ArrowRight className="w-5 h-5 text-slate-500 my-1" />
              <span className="text-[11px] text-slate-400">
                {shipment.currentLocation.name.split('(')[0]}
              </span>
            </div>

            <div className="sm:text-right">
              <span className="text-[11px] text-slate-400 uppercase font-semibold">Destination</span>
              <div className="text-sm font-semibold text-white mt-0.5">{shipment.destination.name}</div>
              <div className="text-xs text-emerald-400 font-semibold font-mono">
                ETA : {shipment.estimatedEta}
              </div>
            </div>
          </div>

          {/* Active AI Reroute Strategy Card (if applied) */}
          {shipment.activeAiReroute && (
            <div className="bg-gradient-to-br from-emerald-950/40 via-slate-900 to-teal-950/30 border border-emerald-500/50 rounded-2xl p-4 sm:p-5 space-y-3 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider block">
                      Plan d'Itinéraire IA Appliqué
                    </span>
                    <h4 className="font-bold text-white text-sm">
                      {shipment.activeAiReroute.summary}
                    </h4>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-emerald-300 bg-emerald-950/80 px-2.5 py-1 rounded-lg border border-emerald-500/40">
                    Sécurité {shipment.activeAiReroute.safetyScore}/100
                  </span>
                  {onOpenAiReroute && (
                    <button
                      onClick={() => {
                        onClose();
                        onOpenAiReroute(shipment);
                      }}
                      className="text-xs font-semibold bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 border border-emerald-500/40 px-3 py-1 rounded-lg transition"
                    >
                      Modifier à nouveau
                    </button>
                  )}
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                {shipment.activeAiReroute.aiRationale}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Nouvelle ETA</span>
                  <span className="font-mono font-bold text-emerald-400 block truncate">
                    {shipment.activeAiReroute.newEta}
                  </span>
                </div>
                <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Variation Coût</span>
                  <span className="font-mono font-bold text-white block">
                    {shipment.activeAiReroute.costDeltaEur > 0 ? `+${shipment.activeAiReroute.costDeltaEur} €` : `${shipment.activeAiReroute.costDeltaEur} €`}
                  </span>
                </div>
                <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Distance</span>
                  <span className="font-mono font-bold text-white block">
                    {shipment.activeAiReroute.distanceKmDelta > 0 ? `+${shipment.activeAiReroute.distanceKmDelta} km` : `${shipment.activeAiReroute.distanceKmDelta} km`}
                  </span>
                </div>
                <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Jalons IA</span>
                  <span className="font-mono font-bold text-cyan-300 block">
                    {shipment.activeAiReroute.waypoints.length} waypoints
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Alert & Contingency Plans (if any) */}
          {shipment.contingencyPlans && shipment.contingencyPlans.length > 0 && (
            <div className="bg-gradient-to-br from-amber-950/30 to-red-950/20 border border-amber-800/40 rounded-2xl p-5">
              <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm mb-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>
                  Plans d'atténuation & Solutions de contournement recommandées par Atlas
                </span>
              </div>
              <p className="text-xs text-slate-300 mb-4 leading-relaxed">
                {shipment.alertReason ||
                  'Un retard a été identifié. Atlas a préparé les plans d’action suivants pour sécuriser vos approvisionnements :'}
              </p>

              <div className="space-y-3">
                {shipment.contingencyPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-slate-100">
                          {plan.title}
                        </span>
                        <span className="text-[10px] bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded font-medium">
                          {plan.impact}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {plan.description}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {plan.status === 'approved' ? (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-300 bg-emerald-950/50 border border-emerald-700/50 px-3 py-1.5 rounded-lg font-semibold">
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          Plan Activé
                        </span>
                      ) : (
                        <button
                          onClick={() => handleApprovePlan(plan)}
                          disabled={activatingPlanId === plan.id}
                          className="w-full sm:w-auto text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 px-3.5 py-1.5 rounded-lg shadow transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          {activatingPlanId === plan.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          <span>Activer ce plan</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Milestones Progress Timeline */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              Jalons d'expédition (Milestones)
            </h4>

            <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
              {shipment.milestones.map((m, idx) => (
                <div key={m.id || idx} className="relative group">
                  {/* Pin icon */}
                  <div
                    className={`absolute -left-6 top-0 w-5 h-5 rounded-full flex items-center justify-center border-2 ${
                      m.completed
                        ? 'bg-emerald-500 border-slate-900 text-white'
                        : m.current
                        ? 'bg-cyan-500 border-slate-900 text-white animate-pulse'
                        : 'bg-slate-800 border-slate-700 text-slate-500'
                    }`}
                  >
                    {m.completed ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <div className="w-1.5 h-1.5 rounded-full bg-current" />
                    )}
                  </div>

                  {/* Milestone Body */}
                  <div
                    className={`p-3.5 rounded-xl border transition ${
                      m.current
                        ? 'bg-cyan-950/30 border-cyan-500/40'
                        : m.completed
                        ? 'bg-slate-850 border-slate-800'
                        : 'bg-slate-900/50 border-slate-800/60 opacity-70'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <span className="font-semibold text-xs text-white">
                        {m.label}
                      </span>
                      <span className="text-[11px] font-mono text-cyan-300">
                        {m.timestamp}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3 text-slate-500" />
                      <span>{m.location}</span>
                    </div>
                    {m.details && (
                      <p className="text-xs text-slate-300 mt-2 pt-2 border-t border-slate-800/80">
                        {m.details}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cargo Specifics & Telematics */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-2">
              <Boxes className="w-4 h-4 text-cyan-400" />
              Caractéristiques du fret & Télématique
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-850 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400 block text-[11px]">Type de fret</span>
                <span className="font-semibold text-white mt-0.5 block">
                  {shipment.cargoDetails.type}
                </span>
              </div>
              <div className="bg-slate-850 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400 block text-[11px]">Volume & Poids</span>
                <span className="font-semibold text-white mt-0.5 block">
                  {shipment.cargoDetails.quantity} • {shipment.cargoDetails.weightKg.toLocaleString()} kg
                </span>
              </div>
              {shipment.cargoDetails.containerNumber && (
                <div className="bg-slate-850 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Conteneur N°</span>
                  <span className="font-mono font-semibold text-cyan-300 mt-0.5 block">
                    {shipment.cargoDetails.containerNumber}
                  </span>
                </div>
              )}
              {shipment.cargoDetails.temperatureRange && (
                <div className="bg-slate-850 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Chaîne du froid</span>
                  <span className="font-semibold text-emerald-400 mt-0.5 block">
                    Actuel : {shipment.cargoDetails.currentTemp || 'Conforme'} ({shipment.cargoDetails.temperatureRange})
                  </span>
                </div>
              )}
              {shipment.cargoDetails.specialHandling && (
                <div className="col-span-1 sm:col-span-2 bg-slate-850 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Manipulation spéciale</span>
                  <span className="font-medium text-amber-300 mt-0.5 block">
                    {shipment.cargoDetails.specialHandling}
                  </span>
                </div>
              )}
            </div>

            {/* User Profile Order Validation Signature */}
            {shipment.launchedBy && (
              <div className="mt-3 bg-gradient-to-r from-blue-950/40 via-slate-850 to-indigo-950/40 border border-blue-500/30 p-3.5 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-cyan-300 font-bold font-mono text-xs">
                    AA
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">
                      Ordre de transport signé et validé par
                    </span>
                    <span className="font-semibold text-white">
                      {shipment.launchedBy}
                    </span>
                    {shipment.orderCreatedAt && (
                      <span className="text-[10px] text-slate-400 ml-2">
                        • {shipment.orderCreatedAt}
                      </span>
                    )}
                  </div>
                </div>
                {shipment.orderValueEur && (
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">Valeur déclarée</span>
                    <span className="font-bold text-emerald-400 font-mono">
                      {shipment.orderValueEur.toLocaleString('fr-FR')} €
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* GPS Telematics Section */}
            {shipment.gpsTelematics && (
              <div className="mt-4 bg-slate-850/80 border border-slate-800 p-4 rounded-2xl space-y-3">
                <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                    <span className="font-bold text-white">
                      Balise Télématique GPS active : {shipment.gpsTelematics.deviceId}
                    </span>
                    <span className="text-slate-400 text-[11px]">
                      ({shipment.gpsTelematics.deviceModel})
                    </span>
                  </div>
                  <span className="text-[10px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded">
                    {shipment.gpsTelematics.constellation}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
                  <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-sans">Coordonnées DMS</span>
                    <span className="font-bold text-cyan-300 mt-0.5 block truncate">
                      {shipment.gpsTelematics.dmsFormat}
                    </span>
                  </div>
                  <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-sans">Cap & Vitesse</span>
                    <span className="font-semibold text-white mt-0.5 block">
                      {shipment.gpsTelematics.headingCardinal} • {shipment.gpsTelematics.speed}
                    </span>
                  </div>
                  <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-sans">Signal & Batterie</span>
                    <span className="font-semibold text-emerald-400 mt-0.5 block">
                      {shipment.gpsTelematics.signalStrength}% Signal • {shipment.gpsTelematics.batteryLevel}% Bat
                    </span>
                  </div>
                  <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-sans">Dernier Point GPS</span>
                    <span className="font-semibold text-slate-300 mt-0.5 block text-[11px] truncate">
                      {shipment.gpsTelematics.lastPingTime}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 sticky bottom-0">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onAskAtlas(
                  `Atlas, peux-tu me faire un compte rendu complet avec des puces pour l'expédition ${shipment.id} ?`
                );
              }}
              className="text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-2.5 rounded-xl shadow-lg transition flex items-center gap-2"
            >
              <Bot className="w-4 h-4" />
              <span>Consulter Atlas</span>
            </button>

            {onOpenAiReroute && (
              <button
                onClick={() => {
                  onClose();
                  onOpenAiReroute(shipment);
                }}
                className="text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-3.5 py-2.5 rounded-xl shadow-lg shadow-emerald-500/20 transition flex items-center gap-2 active:scale-95"
                title="Modifier et recalculer l'itinéraire avec l'IA"
              >
                <Sparkles className="w-4 h-4 text-emerald-200" />
                <span>Modifier le Trajet (IA)</span>
              </button>
            )}

            {onOpenCommissionnaire && (
              <button
                onClick={() => {
                  onClose();
                  onOpenCommissionnaire(shipment);
                }}
                className="text-xs font-semibold bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/40 px-3.5 py-2.5 rounded-xl transition flex items-center gap-2 shadow-sm"
              >
                <MessageSquare className="w-4 h-4 text-indigo-400" />
                <span>Contacter le Commissionnaire</span>
              </button>
            )}

            {onOpenWhatsApp ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWhatsApp(
                    `Suivi de l'expédition ${shipment.id} (${shipment.referenceClient}) : Pouvez-vous me confirmer la position actuelle, l'ETA et les documents douaniers ?`,
                    shipment.id
                  );
                }}
                className="text-xs font-semibold bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 border border-emerald-500/40 px-3.5 py-2.5 rounded-xl transition flex items-center gap-2 shadow-sm"
                title="Envoyer et recevoir le suivi dans l'interface WhatsApp de l'application"
              >
                <Phone className="w-4 h-4 text-emerald-400 animate-pulse" />
                <span>Suivi WhatsApp</span>
              </button>
            ) : (
              <a
                href={`https://wa.me/2290196411801?text=${encodeURIComponent(
                  `Bonjour Ariel, au sujet de l'expédition ${shipment.id} (${shipment.referenceClient}) : Pouvez-vous me confirmer le statut actuel et les documents ?`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 border border-emerald-500/40 px-3.5 py-2.5 rounded-xl transition flex items-center gap-2 shadow-sm"
                title="Transmettre le statut ou appeler sur WhatsApp (+229 01 96 41 18 01)"
              >
                <Phone className="w-4 h-4 text-emerald-400 animate-pulse" />
                <span>Suivi WhatsApp</span>
              </a>
            )}

            {onSendEmailAlert && (
              <button
                type="button"
                onClick={() => onSendEmailAlert(shipment)}
                className="text-xs font-semibold bg-amber-600/25 hover:bg-amber-600/40 text-amber-200 border border-amber-500/40 px-3.5 py-2.5 rounded-xl transition flex items-center gap-2 shadow-sm"
                title="Recevoir un e-mail d'avertissement et de suivi dans votre boîte Gmail"
              >
                <Mail className="w-4 h-4 text-amber-400" />
                <span>Alerte Gmail</span>
              </button>
            )}
          </div>

          <button
            onClick={onClose}
            className="text-xs text-slate-300 hover:text-white px-4 py-2 rounded-xl transition"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
