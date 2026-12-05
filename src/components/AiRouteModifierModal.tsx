import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Navigation,
  Compass,
  ArrowRight,
  ShieldCheck,
  Clock,
  Euro,
  Leaf,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Send,
  Loader2,
  Ship,
  Plane,
  Truck,
  MapPin,
  ExternalLink,
  Phone,
  FileCheck,
  Sliders,
} from 'lucide-react';
import {
  Shipment,
  AiRouteModification,
  AiRouteWaypoint,
} from '../data/supplyChainData';

interface AiRouteModifierModalProps {
  isOpen: boolean;
  onClose: () => void;
  shipment: Shipment | null;
  onRerouteApplied: (updatedShipment: Shipment) => void;
  onAskAtlas?: (prompt: string) => void;
  onSendWhatsApp?: (message: string, shipmentId: string) => void;
}

export const AiRouteModifierModal: React.FC<AiRouteModifierModalProps> = ({
  isOpen,
  onClose,
  shipment,
  onRerouteApplied,
  onAskAtlas,
  onSendWhatsApp,
}) => {
  if (!isOpen || !shipment) return null;

  const [instruction, setInstruction] = useState('');
  const [priority, setPriority] = useState<'speed' | 'safety' | 'cost_eco'>('safety');
  const [isSimulating, setIsSimulating] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [isReverting, setIsReverting] = useState(false);
  const [simulationResult, setSimulationResult] = useState<AiRouteModification | null>(
    shipment.activeAiReroute || null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const quickPresets = [
    {
      label: 'Éviter le Canal de Suez / Bab-el-Mandeb (Cap de Bonne-Espérance)',
      icon: '🛡️',
      priority: 'safety' as const,
      text: 'Éviter le passage par le détroit de Bab-el-Mandeb et le Canal de Suez en raison des risques maritimes. Contourner l Afrique par le Cap de Bonne-Espérance.',
    },
    {
      label: 'Escale express Tanger Med pour transbordement rapide',
      icon: '⚡',
      priority: 'speed' as const,
      text: 'Accélérer la livraison en programmant une escale express au port de Tanger Med pour transborder sur un feeder direct.',
    },
    {
      label: 'Bascule multimodale Mer-Rail via Le Pirée',
      icon: '🚂',
      priority: 'cost_eco' as const,
      text: 'Dérivation multimodale : débarquer au port du Pirée en Grèce puis acheminer par train de fret rapide à travers le corridor ferroviaire européen.',
    },
    {
      label: 'Contourner une perturbation météo sévère en mer',
      icon: '🌊',
      priority: 'safety' as const,
      text: 'Modifier la trajectoire pour éviter une dépression tropicale avec forte houle détectée sur le corridor actuel.',
    },
    {
      label: 'Dérivation d urgence vers Le Havre (Saturation Rotterdam)',
      icon: '🏭',
      priority: 'speed' as const,
      text: 'Dériver l accostage final vers le port du Havre pour contourner la saturation et la grève annoncée à Rotterdam.',
    },
  ];

  const handleSimulate = async (customInstruction?: string) => {
    const textToUse = customInstruction || instruction;
    if (!textToUse.trim()) {
      setErrorMsg('Veuillez saisir une consigne pour l IA ou cliquer sur une suggestion ci-dessous.');
      return;
    }

    setErrorMsg(null);
    setIsSimulating(true);

    try {
      const res = await fetch(`/api/shipments/${shipment.id}/ai-reroute-simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: textToUse,
          priority,
          tenantId: shipment.tenantId,
        }),
      });

      if (!res.ok) {
        throw new Error('Erreur lors de la simulation IA du trajet.');
      }

      const data = await res.json();
      setSimulationResult(data.rerouteModification);
    } catch (err: any) {
      console.error('Error simulating route:', err);
      setErrorMsg(err.message || 'Impossible de joindre le service de simulation IA.');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleApplyReroute = async () => {
    if (!simulationResult) return;
    setIsApplying(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/shipments/${shipment.id}/apply-ai-reroute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rerouteModification: simulationResult,
          tenantId: shipment.tenantId,
        }),
      });

      if (!res.ok) {
        throw new Error('Erreur lors de l application du trajet.');
      }

      const data = await res.json();
      setSuccessToast(data.message || 'Nouveau trajet validé et appliqué au conteneur !');
      onRerouteApplied(data.shipment);
      setTimeout(() => {
        setSuccessToast(null);
        onClose();
      }, 1800);
    } catch (err: any) {
      console.error('Error applying route:', err);
      setErrorMsg(err.message || 'Échec de l enregistrement du trajet.');
    } finally {
      setIsApplying(false);
    }
  };

  const handleRevertReroute = async () => {
    setIsReverting(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/shipments/${shipment.id}/revert-ai-reroute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId: shipment.tenantId }),
      });

      if (!res.ok) {
        throw new Error('Erreur lors de la réinitialisation.');
      }

      const data = await res.json();
      setSimulationResult(null);
      setSuccessToast('Conteneur réinitialisé sur son itinéraire initial.');
      onRerouteApplied(data.shipment);
      setTimeout(() => setSuccessToast(null), 2500);
    } catch (err: any) {
      console.error('Error reverting route:', err);
      setErrorMsg(err.message || 'Échec de la réinitialisation.');
    } finally {
      setIsReverting(false);
    }
  };

  const getRoleBadge = (role: AiRouteWaypoint['role']) => {
    switch (role) {
      case 'current':
        return <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded text-[10px] font-mono">Position Actuelle</span>;
      case 'port_call':
        return <span className="bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded text-[10px] font-mono">Escale Portuaire</span>;
      case 'hub':
        return <span className="bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded text-[10px] font-mono">Hub Multimodal</span>;
      case 'canal':
        return <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded text-[10px] font-mono">Passage Détroit/Canal</span>;
      case 'corridor':
        return <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded text-[10px] font-mono">Couloir Sécurisé</span>;
      case 'destination':
        return <span className="bg-emerald-600/30 text-emerald-200 border border-emerald-500/40 px-2 py-0.5 rounded text-[10px] font-mono">Arrivée Finale</span>;
      default:
        return <span className="bg-slate-800 text-slate-300 border border-slate-700 px-2 py-0.5 rounded text-[10px] font-mono">Point de Passage</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Top Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-cyan-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  Modifier le Trajet du Conteneur avec l'IA
                </h2>
                <span className="font-mono text-xs font-bold text-cyan-300 bg-cyan-950/80 px-2.5 py-0.5 rounded-full border border-cyan-500/40">
                  {shipment.id}
                </span>
                {shipment.activeAiReroute && (
                  <span className="text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                    Trajet IA déjà Actif
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Calcul automatique d'itinéraires alternatifs, évitement de zones à risques et réajustement des escales.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Toast */}
        {successToast && (
          <div className="bg-emerald-500/20 border-b border-emerald-500/40 text-emerald-300 px-5 py-3 text-xs font-semibold flex items-center gap-2 shrink-0 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successToast}</span>
          </div>
        )}

        {/* Modal Content Scrollable */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-xs text-slate-200 custom-scrollbar flex-1">
          {/* Container Context Bar */}
          <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800/90 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Transporteur & Moyen</span>
              <span className="font-medium text-white truncate block">
                {shipment.carrier.vesselOrFlight || shipment.carrier.name}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Position Actuelle</span>
              <span className="font-medium text-cyan-300 truncate block">
                {shipment.currentLocation.name}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Destination Finale</span>
              <span className="font-medium text-white truncate block">
                {shipment.destination.name}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">ETA Actuelle</span>
              <span className="font-mono font-bold text-amber-400 block">
                {shipment.estimatedEta}
              </span>
            </div>
          </div>

          {/* Prompt Input Section */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-slate-200 flex items-center gap-2">
                <Navigation className="w-4 h-4 text-cyan-400" />
                <span>1. Consigne de modification d'itinéraire pour l'IA</span>
              </label>
              <span className="text-[11px] text-slate-400">Gemini 3.8 Flash Rerouting</span>
            </div>

            <div className="relative">
              <textarea
                rows={3}
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder="Ex : Éviter le passage par Suez et la Mer Rouge à cause des tensions maritimes, passer par le sud de l'Afrique pour sécuriser la marchandise..."
                className="w-full bg-slate-900 border border-slate-700/80 rounded-xl p-3 text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            {/* Quick Prompt Presets */}
            <div>
              <span className="text-[11px] text-slate-400 font-medium block mb-2">
                Ou sélectionnez un scénario tactique recommandé par Atlas :
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {quickPresets.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setInstruction(preset.text);
                      setPriority(preset.priority);
                      handleSimulate(preset.text);
                    }}
                    className="text-left p-2.5 bg-slate-900/90 hover:bg-slate-850 border border-slate-800 hover:border-cyan-500/40 rounded-xl transition group"
                  >
                    <div className="flex items-center gap-2 font-medium text-white text-xs">
                      <span>{preset.icon}</span>
                      <span className="group-hover:text-cyan-300 transition truncate">{preset.label}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Optimization Priority Selector */}
            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-[11px] text-slate-400 font-medium">Priorité de calcul :</span>
                <div className="flex bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPriority('safety')}
                    className={`px-2.5 py-1 rounded transition ${
                      priority === 'safety' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    🛡️ Sécurité Maximale
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriority('speed')}
                    className={`px-2.5 py-1 rounded transition ${
                      priority === 'speed' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    🚀 Vitesse & Délais
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriority('cost_eco')}
                    className={`px-2.5 py-1 rounded transition ${
                      priority === 'cost_eco' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    🌿 Éco-Carbone & Coût
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSimulate()}
                disabled={isSimulating}
                className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-bold px-4 py-2 rounded-xl shadow-lg shadow-cyan-500/20 text-xs transition"
              >
                {isSimulating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                    <span>Calcul du nouveau trajet en cours...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-slate-950" />
                    <span>Calculer le nouveau trajet avec l'IA</span>
                  </>
                )}
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-xl text-red-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* AI Simulation Results Panel */}
          {simulationResult && (
            <div className="bg-slate-950/90 rounded-2xl border border-cyan-500/40 overflow-hidden shadow-xl space-y-4 p-4 sm:p-5 animate-in fade-in slide-in-from-bottom-3 duration-300">
              {/* Header with Title and Safety Score */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-full font-mono">
                      Simulation IA Prête
                    </span>
                    <h3 className="font-bold text-white text-sm sm:text-base">
                      {simulationResult.summary}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    {simulationResult.aiRationale}
                  </p>
                </div>

                <div className="bg-slate-900 border border-slate-800 px-3.5 py-2 rounded-xl text-center shrink-0">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">Indice Sécurité</span>
                  <span className="font-mono text-base font-extrabold text-emerald-400">
                    {simulationResult.safetyScore}/100
                  </span>
                </div>
              </div>

              {/* KPI Comparison Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 mb-1">
                    <Clock className="w-3.5 h-3.5 text-cyan-400" />
                    Nouvelle ETA Estimée
                  </span>
                  <div className="font-mono text-xs sm:text-sm font-bold text-white">
                    {simulationResult.newEta}
                  </div>
                  <span className={`text-[10px] font-semibold mt-0.5 block ${
                    simulationResult.delayHoursImpact <= 0 ? 'text-emerald-400' : 'text-amber-400'
                  }`}>
                    {simulationResult.delayHoursImpact <= 0
                      ? `Gain de ${Math.abs(simulationResult.delayHoursImpact)}h`
                      : `Allongement de +${simulationResult.delayHoursImpact}h`}
                  </span>
                </div>

                <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 mb-1">
                    <Navigation className="w-3.5 h-3.5 text-blue-400" />
                    Variation Distance
                  </span>
                  <div className="font-mono text-xs sm:text-sm font-bold text-white">
                    {simulationResult.distanceKmDelta > 0 ? `+${simulationResult.distanceKmDelta} km` : `${simulationResult.distanceKmDelta} km`}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Nouveau couloir maritime
                  </span>
                </div>

                <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 mb-1">
                    <Euro className="w-3.5 h-3.5 text-amber-400" />
                    Impact Budgétaire
                  </span>
                  <div className="font-mono text-xs sm:text-sm font-bold text-white">
                    {simulationResult.costDeltaEur > 0 ? `+${simulationResult.costDeltaEur} €` : `${simulationResult.costDeltaEur} €`}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    {simulationResult.costDeltaEur > 0 ? 'Soutes & droits compensés' : 'Économie nette'}
                  </span>
                </div>

                <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 mb-1">
                    <Leaf className="w-3.5 h-3.5 text-emerald-400" />
                    Bilan Émissions CO₂
                  </span>
                  <div className="font-mono text-xs sm:text-sm font-bold text-white">
                    {simulationResult.co2DeltaKg > 0 ? `+${simulationResult.co2DeltaKg} kg` : `${simulationResult.co2DeltaKg} kg`}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Conforme objectifs ESG
                  </span>
                </div>
              </div>

              {/* Waypoints Sequence List */}
              <div className="space-y-2">
                <span className="font-semibold text-slate-300 text-xs flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Nouveaux Waypoints & Jalons GPS Calculés ({simulationResult.waypoints.length} points) :</span>
                </span>

                <div className="bg-slate-900 rounded-xl border border-slate-800 divide-y divide-slate-800/80 overflow-hidden">
                  {simulationResult.waypoints.map((wp, idx) => (
                    <div key={idx} className="p-2.5 flex items-center justify-between text-xs hover:bg-slate-850 transition">
                      <div className="flex items-center gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center font-mono font-bold text-[10px] text-cyan-300 shrink-0">
                          {idx + 1}
                        </span>
                        <div>
                          <div className="font-semibold text-white flex items-center gap-2">
                            <span>{wp.name}</span>
                            {getRoleBadge(wp.role)}
                          </div>
                          {wp.actionNote && (
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {wp.actionNote}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="text-right font-mono text-[11px] text-slate-400 shrink-0">
                        [{wp.coordinates[0]}, {wp.coordinates[1]}]
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Operational Contingency Actions */}
              {simulationResult.contingencySteps && simulationResult.contingencySteps.length > 0 && (
                <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 space-y-1.5">
                  <span className="font-semibold text-slate-300 text-xs flex items-center gap-1.5">
                    <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Actions opérationnelles à déclencher :</span>
                  </span>
                  <ul className="space-y-1 text-slate-300 text-xs list-disc pl-5">
                    {simulationResult.contingencySteps.map((step, idx) => (
                      <li key={idx} className="leading-relaxed">{step}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Action Buttons to Apply or Revert */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {shipment.activeAiReroute && (
                    <button
                      type="button"
                      onClick={handleRevertReroute}
                      disabled={isReverting}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 text-xs font-semibold transition flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Rétablir le trajet d'origine</span>
                    </button>
                  )}

                  {onSendWhatsApp ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSendWhatsApp(
                          `Modification de trajet IA pour le conteneur ${shipment.id} :\n• Plan : ${simulationResult.summary}\n• Nouvelle ETA : ${simulationResult.newEta}\n• Justification : ${simulationResult.aiRationale}`,
                          shipment.id
                        );
                      }}
                      className="px-3 py-2 bg-emerald-600/30 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-300 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
                      title="Envoyer le rapport de reroutage dans le chat WhatsApp interactif"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Partager sur WhatsApp</span>
                    </button>
                  ) : (
                    <a
                      href={`https://wa.me/2290196411801?text=${encodeURIComponent(
                        `Bonjour Ariel, voici la modification de trajet IA validée pour le conteneur ${shipment.id} :\n- Nouveau plan : ${simulationResult.summary}\n- Nouvelle ETA : ${simulationResult.newEta}\n- Rationale : ${simulationResult.aiRationale}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 bg-emerald-600/30 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-300 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
                      title="Partager le rapport de reroutage sur WhatsApp (+229 01 96 41 18 01)"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Partager sur WhatsApp</span>
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleApplyReroute}
                  disabled={isApplying}
                  className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-extrabold px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-500/20 text-xs transition active:scale-95"
                >
                  {isApplying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                      <span>Application du nouveau trajet...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-slate-950" />
                      <span>Valider & Appliquer ce Trajet au Conteneur</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between shrink-0">
          <div className="text-slate-400 text-xs flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>M. Ariel Ahomadegbe • Tour de Contrôle Logistique & Reroutage IA</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
