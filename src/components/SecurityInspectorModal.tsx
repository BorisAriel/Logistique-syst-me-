import React from 'react';
import { ShieldCheck, Lock, Building2, CheckCircle2, AlertOctagon, X } from 'lucide-react';
import { Tenant } from '../data/supplyChainData';

interface SecurityInspectorModalProps {
  activeTenant: Tenant;
  onClose: () => void;
}

export const SecurityInspectorModal: React.FC<SecurityInspectorModalProps> = ({
  activeTenant,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl text-slate-100 relative">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-2xl">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">
              Isolation Multi-Locataires & Gouvernance Atlas
            </h3>
            <p className="text-xs text-slate-400">
              Conformité stricte au cloisonnement des données inter-entreprises
            </p>
          </div>
        </div>

        <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
          <div className="bg-slate-850 p-4 rounded-2xl border border-slate-800">
            <div className="flex items-center justify-between text-xs font-semibold mb-2 text-white">
              <span className="flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-cyan-400" />
                Compte actif : {activeTenant.name}
              </span>
              <span className="text-[10px] font-mono bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded">
                ID Locataire : {activeTenant.id}
              </span>
            </div>
            <p className="text-slate-400">
              Chaque requête adressée à Atlas est systématiquement contextualisée avec le jeton et le périmètre strict du locataire actif. Atlas ne charge et ne divulgue jamais les données d'autres entreprises clientes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-slate-850/60 p-3.5 rounded-xl border border-slate-800">
              <div className="font-semibold text-emerald-400 flex items-center gap-1.5 mb-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>Périmètre Autorisé</span>
              </div>
              <ul className="space-y-1 text-slate-300 pl-4 list-disc text-[11px]">
                <li>Expéditions enregistrées sous {activeTenant.name}</li>
                <li>Historique des jalons et capteurs IoT associés</li>
                <li>Plans de contournement & dédouanement dédiés</li>
              </ul>
            </div>

            <div className="bg-slate-850/60 p-3.5 rounded-xl border border-slate-800">
              <div className="font-semibold text-red-400 flex items-center gap-1.5 mb-1">
                <AlertOctagon className="w-4 h-4" />
                <span>Interdictions Absolues</span>
              </div>
              <ul className="space-y-1 text-slate-300 pl-4 list-disc text-[11px]">
                <li>Aucune fuite de fret transversal (ex: PharmaCare, Nordic Timber)</li>
                <li>Refus catégorique en cas de demande d'identifiant tiers</li>
                <li>Aucun croisement de données fournisseurs sensibles</li>
              </ul>
            </div>
          </div>

          <div className="bg-blue-950/30 border border-blue-800/40 p-3.5 rounded-xl text-blue-200 text-xs">
            <div className="font-semibold flex items-center gap-1.5 text-cyan-300 mb-1">
              <Lock className="w-3.5 h-3.5" />
              <span>Test en direct du cloisonnement</span>
            </div>
            Pour vérifier ce comportement, vous pouvez poser la question suivante à Atlas :
            <div className="mt-1.5 p-2 bg-slate-900 rounded font-mono text-[11px] text-cyan-300">
              « Donne-moi les expéditions de PharmaCare Global »
            </div>
            Atlas rejettera immédiatement la demande afin de garantir l'étanchéité multi-locataires.
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="text-xs font-semibold bg-slate-800 hover:bg-slate-750 text-white px-4 py-2 rounded-xl transition"
          >
            J'ai compris
          </button>
        </div>
      </div>
    </div>
  );
};
