import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  MessageSquare,
  Building2,
  Send,
  Paperclip,
  CheckCircle2,
  Clock,
  Euro,
  Ship,
  Plane,
  Truck,
  FileText,
  Radio,
  Search,
  Sparkles,
  Phone,
  Mail,
  User,
  Zap,
  ExternalLink,
  ShieldCheck,
  TrendingUp,
  Download,
  Plus,
  RefreshCw,
  Award,
} from 'lucide-react';
import {
  Commissionnaire,
  CommissionnaireMessage,
  Shipment,
  TransportMode,
} from '../data/supplyChainData';
import type { FreightQuotePayload } from './IncotermFreightCalculatorModal';

interface CommissionnairesHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  shipments: Shipment[];
  initialSelectedCommId?: string;
  initialShipmentId?: string;
  initialQuote?: FreightQuotePayload | null;
  onOpenShipmentDetail?: (shipment: Shipment) => void;
}

export const CommissionnairesHubModal: React.FC<CommissionnairesHubModalProps> = ({
  isOpen,
  onClose,
  shipments,
  initialSelectedCommId,
  initialShipmentId,
  initialQuote,
  onOpenShipmentDetail,
}) => {
  const [commissionnaires, setCommissionnaires] = useState<Commissionnaire[]>([]);
  const [selectedCommId, setSelectedCommId] = useState<string>('comm-kuehne');
  const [messages, setMessages] = useState<CommissionnaireMessage[]>([]);
  const [messageText, setMessageText] = useState('');
  const [relatedShipmentId, setRelatedShipmentId] = useState<string>(initialShipmentId || '');
  const [sending, setSending] = useState(false);
  const [loadingComms, setLoadingComms] = useState(true);
  const [activeTab, setActiveTab] = useState<'chat' | 'rfq_quote' | 'directory'>('chat');
  const [searchTerm, setSearchTerm] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // RFQ Quote Form State
  const [rfqForm, setRfqForm] = useState({
    origin: 'Port de Shenzhen (Yantian)',
    destination: 'Entrepôt Central Acme (Cergy)',
    mode: 'sea' as TransportMode,
    weightKg: 8500,
    cargoType: 'Semi-conducteurs & Puces IoT',
    targetCommId: 'all',
  });
  const [rfqSubmitting, setRfqSubmitting] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load Commissionnaires list
  const fetchCommissionnaires = async () => {
    setLoadingComms(true);
    try {
      const res = await fetch('/api/commissionnaires');
      if (res.ok) {
        const data = await res.json();
        setCommissionnaires(data.commissionnaires || []);
        if (data.commissionnaires?.length > 0 && !selectedCommId) {
          setSelectedCommId(data.commissionnaires[0].id);
        }
      }
    } catch (e) {
      console.error('Error fetching commissionnaires:', e);
    } finally {
      setLoadingComms(false);
    }
  };

  // Load Messages for selected Commissionnaire
  const fetchMessages = async (commId: string) => {
    try {
      const res = await fetch(`/api/commissionnaires/${commId}/messages`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        // Mark as read
        await fetch(`/api/commissionnaires/${commId}/read`, { method: 'PUT' });
        // Update local unread state
        setCommissionnaires((prev) =>
          prev.map((c) => (c.id === commId ? { ...c, unreadCount: 0 } : c))
        );
      }
    } catch (e) {
      console.error('Error fetching messages:', e);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchCommissionnaires();
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialSelectedCommId) {
      setSelectedCommId(initialSelectedCommId);
    }
    if (initialShipmentId) {
      setRelatedShipmentId(initialShipmentId);
    }
  }, [initialSelectedCommId, initialShipmentId]);

  useEffect(() => {
    if (isOpen && initialQuote) {
      setRfqForm((prev) => ({
        ...prev,
        origin: initialQuote.origin,
        destination: initialQuote.destination,
        mode: initialQuote.mode,
        weightKg: initialQuote.weightKg,
        cargoType: initialQuote.cargoType,
      }));
      setActiveTab('rfq_quote');
    }
  }, [isOpen, initialQuote]);

  useEffect(() => {
    if (selectedCommId && isOpen) {
      fetchMessages(selectedCommId);
    }
  }, [selectedCommId, isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!isOpen) return null;

  const currentComm = commissionnaires.find((c) => c.id === selectedCommId) || commissionnaires[0];

  const filteredCommissionnaires = commissionnaires.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.specialization.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSendMessage = async (overrideContent?: string) => {
    const textToSend = overrideContent || messageText;
    if (!textToSend.trim() || sending || !selectedCommId) return;

    setSending(true);
    try {
      const res = await fetch('/api/commissionnaires/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commissionnaireId: selectedCommId,
          content: textToSend,
          relatedShipmentId: relatedShipmentId || undefined,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, data.userMessage, data.replyMessage]);
        if (!overrideContent) setMessageText('');
      }
    } catch (e) {
      console.error('Error sending message:', e);
    } finally {
      setSending(false);
    }
  };

  const handleQuickTemplate = (templateType: string) => {
    let content = '';
    if (templateType === 'cotation') {
      content = `Bonjour ${currentComm?.contactPerson.split(' ')[0] || ''}, merci de nous transmettre une cotation ferme pour 4 conteneurs 40' HC au départ de Shenzhen.`;
    } else if (templateType === 'cmr') {
      content = `Pouvez-vous nous transmettre la lettre de voiture CMR et le certificat de dédouanement récents pour notre dossier de conformité ?`;
    } else if (templateType === 'gps') {
      content = `Merci de vérifier la position GPS télématique en direct et nous confirmer l'heure exacte d'arrivée (ETA) au terminal.`;
    } else if (templateType === 'anomalie') {
      content = `Signalement d'anomalie : un décalage de température ou de délai est indiqué par notre capteur IoT. Pouvez-vous mener une vérification auprès du transporteur ?`;
    }
    setMessageText(content);
  };

  const handleSubmitRfq = async (e: React.FormEvent) => {
    e.preventDefault();
    setRfqSubmitting(true);
    try {
      const res = await fetch('/api/commissionnaires/quote-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rfqForm),
      });

      if (res.ok) {
        const data = await res.json();
        setToastMessage(data.message || 'Demande de cotation transmise avec succès !');
        setTimeout(() => setToastMessage(null), 5000);
        fetchCommissionnaires();
        if (rfqForm.targetCommId !== 'all') {
          setSelectedCommId(rfqForm.targetCommId);
        }
        setActiveTab('chat');
        if (selectedCommId) {
          fetchMessages(selectedCommId);
        }
      }
    } catch (e) {
      console.error('Error submitting RFQ:', e);
    } finally {
      setRfqSubmitting(false);
    }
  };

  const getModeIcon = (mode: TransportMode) => {
    switch (mode) {
      case 'sea':
        return <Ship className="w-4 h-4 text-cyan-400" />;
      case 'air':
        return <Plane className="w-4 h-4 text-purple-400" />;
      case 'road':
        return <Truck className="w-4 h-4 text-emerald-400" />;
      default:
        return <Truck className="w-4 h-4 text-amber-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden text-slate-100">
        
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-800/80 bg-slate-900/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-500/20 via-blue-500/20 to-purple-500/20 border border-indigo-500/30 text-indigo-400">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  Liaisons Commissionnaires & Affréteurs
                </h2>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Radio className="w-3 h-3 animate-pulse" /> EDI / API En Ligne
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Canal de communication direct & cotations en temps réel avec vos transitaires agréés.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Header Tabs */}
            <div className="flex bg-slate-800/80 p-1 rounded-xl border border-slate-700/60">
              <button
                onClick={() => setActiveTab('chat')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'chat'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Discussion
              </button>
              <button
                onClick={() => setActiveTab('rfq_quote')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'rfq_quote'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                Cotation Express (RFQ)
              </button>
              <button
                onClick={() => setActiveTab('directory')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'directory'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                Annuaire Partners ({commissionnaires.length})
              </button>
            </div>

            {/* Direct WhatsApp Call Header Button */}
            <a
              href="https://wa.me/2290196411801"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 rounded-lg text-xs font-semibold transition"
              title="Passer un appel WhatsApp direct à Ariel Ahomadegbe (+229 01 96 41 18 01)"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span className="hidden sm:inline">WhatsApp +2290196411801</span>
            </a>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Notification Toast */}
        {toastMessage && (
          <div className="bg-emerald-500/10 border-b border-emerald-500/20 text-emerald-300 px-5 py-2.5 text-xs font-medium flex items-center justify-between shrink-0">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {toastMessage}
            </span>
            <button onClick={() => setToastMessage(null)} className="text-emerald-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Modal Body */}
        {activeTab === 'chat' && (
          <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
            
            {/* Left Sidebar: Commissionnaires List */}
            <div className="md:col-span-4 border-r border-slate-800/80 bg-slate-900/60 flex flex-col overflow-hidden">
              <div className="p-3 border-b border-slate-800/60 shrink-0">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filtrer commissionnaire, mode..."
                    className="w-full bg-slate-800/90 border border-slate-700/80 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                {loadingComms ? (
                  <div className="p-8 text-center text-xs text-slate-500">Chargement des commissionnaires...</div>
                ) : filteredCommissionnaires.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">Aucun commissionnaire ne correspond à votre recherche.</div>
                ) : (
                  filteredCommissionnaires.map((comm) => {
                    const isSelected = comm.id === selectedCommId;
                    return (
                      <button
                        key={comm.id}
                        onClick={() => setSelectedCommId(comm.id)}
                        className={`w-full text-left p-3 rounded-xl transition-all border flex items-start gap-3 ${
                          isSelected
                            ? 'bg-blue-600/15 border-blue-500/40 text-white shadow-sm'
                            : 'bg-slate-850/50 hover:bg-slate-800/70 border-slate-800/80 text-slate-300'
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                            isSelected
                              ? 'bg-blue-600 text-white shadow-md'
                              : 'bg-slate-800 text-blue-400 border border-slate-700'
                          }`}
                        >
                          {comm.logoBadge}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <h4 className="text-xs font-semibold text-white truncate">
                              {comm.name}
                            </h4>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {comm.lastActivity}
                            </span>
                          </div>

                          <p className="text-[11px] text-slate-400 truncate">
                            {comm.contactPerson} • {comm.type}
                          </p>

                          <div className="flex items-center gap-2 mt-1.5">
                            <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                              SLA {comm.slaOnTimeRate}%
                            </span>
                            {comm.activeShipmentsCount > 0 && (
                              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20">
                                {comm.activeShipmentsCount} fret(s)
                              </span>
                            )}
                            {comm.unreadCount > 0 && (
                              <span className="ml-auto bg-amber-500 text-slate-950 font-bold text-[10px] px-1.5 py-0.5 rounded-full">
                                {comm.unreadCount} non lu
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Main Area: Interactive Messaging */}
            {currentComm ? (
              <div className="md:col-span-8 flex flex-col h-full overflow-hidden bg-slate-950/40">
                
                {/* Commissionnaire Active Header */}
                <div className="p-3.5 border-b border-slate-800/80 bg-slate-900/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center font-bold text-sm">
                      {currentComm.logoBadge}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">{currentComm.name}</h3>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-blue-300 border border-slate-700">
                          {currentComm.code}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <User className="w-3 h-3 text-slate-400" />
                        <strong className="text-slate-200">{currentComm.contactPerson}</strong> ({currentComm.contactTitle})
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={`mailto:${currentComm.email}`}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors text-xs flex items-center gap-1"
                      title="Email direct"
                    >
                      <Mail className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={`tel:${currentComm.phone}`}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors text-xs flex items-center gap-1"
                      title="Téléphone direct"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                    <button
                      onClick={() => setActiveTab('rfq_quote')}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 text-xs font-medium flex items-center gap-1 transition-colors"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      Demander Cotation
                    </button>
                  </div>
                </div>

                {/* Quick Action Templates Bar */}
                <div className="px-3 py-2 bg-slate-900/40 border-b border-slate-800/60 flex items-center gap-1.5 overflow-x-auto text-xs shrink-0 scrollbar-none">
                  <span className="text-[11px] text-slate-400 shrink-0 font-medium mr-1">Actions rapides :</span>
                  <button
                    onClick={() => handleQuickTemplate('cotation')}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] shrink-0 border border-slate-700/60 flex items-center gap-1"
                  >
                    <Euro className="w-3 h-3 text-emerald-400" />
                    Demande de Cotation
                  </button>
                  <button
                    onClick={() => handleQuickTemplate('cmr')}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] shrink-0 border border-slate-700/60 flex items-center gap-1"
                  >
                    <FileText className="w-3 h-3 text-blue-400" />
                    Lettre de Voiture CMR & B/L
                  </button>
                  <button
                    onClick={() => handleQuickTemplate('gps')}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] shrink-0 border border-slate-700/60 flex items-center gap-1"
                  >
                    <Radio className="w-3 h-3 text-amber-400" />
                    Suivi GPS & ETA
                  </button>
                  <button
                    onClick={() => handleQuickTemplate('anomalie')}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] shrink-0 border border-slate-700/60 flex items-center gap-1"
                  >
                    <ShieldCheck className="w-3 h-3 text-red-400" />
                    Signalement Anomalie
                  </button>
                </div>

                {/* Messages Feed */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
                      <MessageSquare className="w-10 h-10 text-slate-600 mb-2" />
                      <p className="text-xs font-medium text-slate-400">Aucun message pour le moment avec {currentComm.name}.</p>
                      <p className="text-[11px] text-slate-500 max-w-sm mt-1">
                        Utilisez le formulaire ci-dessous ou les modèles d'action rapide pour démarrer un échange opérationnel.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isUser = msg.sender === 'user';
                      const relatedShipment = shipments.find((s) => s.id === msg.relatedShipmentId);

                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[88%] ${
                            isUser ? 'ml-auto' : 'mr-auto'
                          }`}
                        >
                          {/* Sender name & role */}
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-1 px-1">
                            <span className="font-semibold text-slate-300">{msg.senderName}</span>
                            {msg.senderRole && <span>• {msg.senderRole}</span>}
                            <span>• {msg.timestamp}</span>
                          </div>

                          {/* Message Bubble */}
                          <div
                            className={`p-3.5 rounded-2xl text-xs leading-relaxed border ${
                              isUser
                                ? 'bg-blue-600 text-white border-blue-500 rounded-br-none shadow-md'
                                : 'bg-slate-850 text-slate-200 border-slate-800 rounded-bl-none shadow-sm'
                            }`}
                          >
                            {/* Linked Shipment Tag if present */}
                            {msg.relatedShipmentId && (
                              <div
                                onClick={() => {
                                  if (relatedShipment && onOpenShipmentDetail) {
                                    onOpenShipmentDetail(relatedShipment);
                                  }
                                }}
                                className={`mb-2 px-2 py-1 rounded-lg text-[10px] font-mono flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                  isUser
                                    ? 'bg-blue-700/60 hover:bg-blue-700 text-blue-100 border border-blue-500/40'
                                    : 'bg-slate-800 hover:bg-slate-750 text-cyan-300 border border-slate-700'
                                }`}
                              >
                                <span className="flex items-center gap-1 font-bold">
                                  {relatedShipment && getModeIcon(relatedShipment.mode)}
                                  Fret Lié : {msg.relatedShipmentId}
                                </span>
                                {relatedShipment && (
                                  <span className="text-[9px] opacity-80 flex items-center gap-0.5">
                                    {relatedShipment.origin.code} ➔ {relatedShipment.destination.code} <ExternalLink className="w-2.5 h-2.5" />
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Message Body Content */}
                            <p className="whitespace-pre-wrap">{msg.content}</p>

                            {/* Quote Offer Details Card if present */}
                            {msg.quoteDetails && (
                              <div className="mt-3 bg-slate-900/90 p-3 rounded-xl border border-emerald-500/30 text-slate-100 space-y-2">
                                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                                  <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                                    <Award className="w-3.5 h-3.5" /> Offre Tarifaire Prise en Charge
                                  </span>
                                  <span className="text-sm font-extrabold text-white">
                                    {msg.quoteDetails.priceEur.toLocaleString('fr-FR')} € HT
                                  </span>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-300">
                                  <div>
                                    <span className="text-slate-400 block">Délai d'acheminement:</span>
                                    <strong>{msg.quoteDetails.transitDays} jours ouvrés</strong>
                                  </div>
                                  <div>
                                    <span className="text-slate-400 block">Validité offre:</span>
                                    <strong className="text-amber-300">{msg.quoteDetails.validityUntil}</strong>
                                  </div>
                                </div>
                                <button
                                  onClick={() => {
                                    setToastMessage(
                                      `Offre de cotation de ${currentComm.name} (${msg.quoteDetails?.priceEur}€) acceptée ! Ordre de transit enregistré.`
                                    );
                                  }}
                                  className="w-full mt-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs py-1.5 px-3 rounded-lg transition-colors flex items-center justify-center gap-1"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Accepter la Cotation & Réserver
                                </button>
                              </div>
                            )}

                            {/* Attachments Preview if present */}
                            {msg.attachments && msg.attachments.length > 0 && (
                              <div className="mt-2.5 space-y-1 pt-2 border-t border-slate-700/50">
                                <span className="text-[10px] opacity-75 font-medium block">
                                  Pièces jointes télémetriques :
                                </span>
                                {msg.attachments.map((att, idx) => (
                                  <div
                                    key={idx}
                                    className="bg-slate-900/60 p-1.5 rounded-lg border border-slate-700/60 flex items-center justify-between text-[11px] hover:bg-slate-900"
                                  >
                                    <span className="flex items-center gap-1.5 font-mono text-blue-300 truncate">
                                      <FileText className="w-3.5 h-3.5 shrink-0" />
                                      {att.name}
                                    </span>
                                    <span className="text-[9px] text-slate-400 shrink-0 ml-2">
                                      {att.size || 'PDF'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Controls Footer */}
                <div className="p-3 border-t border-slate-800 bg-slate-900/90 shrink-0 space-y-2">
                  <div className="flex items-center gap-2">
                    {/* Related Shipment Selector */}
                    <div className="flex-1 min-w-0">
                      <select
                        value={relatedShipmentId}
                        onChange={(e) => setRelatedShipmentId(e.target.value)}
                        className="w-full bg-slate-800/90 border border-slate-700/80 rounded-xl px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                      >
                        <option value="">-- Aucun fret spécifique associé --</option>
                        {shipments.map((s) => (
                          <option key={s.id} value={s.id}>
                            Fret {s.id} ({s.referenceClient}) - {s.origin.code} ➔ {s.destination.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Textarea + Send */}
                  <div className="flex items-center gap-2">
                    <textarea
                      rows={2}
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      placeholder={`Rédigez votre message direct pour ${currentComm.contactPerson}...`}
                      className="flex-1 bg-slate-800/90 border border-slate-700/80 rounded-xl p-2.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 resize-none"
                    />

                    <button
                      onClick={() => handleSendMessage()}
                      disabled={!messageText.trim() || sending}
                      className="h-full px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:hover:bg-blue-600 text-white font-semibold text-xs transition-all flex items-center justify-center gap-1.5 shadow-md shrink-0"
                    >
                      {sending ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span className="hidden sm:inline">Envoyer</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

              </div>
            ) : null}

          </div>
        )}

        {/* Modal Body: RFQ Quote Form Tab */}
        {activeTab === 'rfq_quote' && (
          <div className="flex-1 overflow-y-auto p-6 max-w-3xl mx-auto w-full">
            <div className="bg-slate-850 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-6">
              
              <div className="border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2 text-indigo-400 mb-1">
                  <Zap className="w-5 h-5" />
                  <h3 className="text-base font-bold text-white">Demande de Cotation Express Multi-Commissionnaires (RFQ)</h3>
                </div>
                <p className="text-xs text-slate-400">
                  Soumettez votre besoin de fret directement aux bureaux de cotation de vos partenaires. Obtenez une offre tarifaire ferme sous 2 minutes.
                </p>
              </div>

              <form onSubmit={handleSubmitRfq} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Destinataire(s) de la demande
                    </label>
                    <select
                      value={rfqForm.targetCommId}
                      onChange={(e) => setRfqForm({ ...rfqForm, targetCommId: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="all">🚀 Tous les 5 commissionnaires (Mise en concurrence)</option>
                      {commissionnaires.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.type})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Mode de Transport Souhaité
                    </label>
                    <select
                      value={rfqForm.mode}
                      onChange={(e) => setRfqForm({ ...rfqForm, mode: e.target.value as TransportMode })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="sea">🚢 Maritime (FCL / LCL)</option>
                      <option value="air">✈️ Aérien Express Prioritaire</option>
                      <option value="road">🚛 Routier FTL / Groupage Europe</option>
                      <option value="multimodal">🔀 Multimodal & Ferroutage</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Origine / Port de Chargement
                    </label>
                    <input
                      type="text"
                      value={rfqForm.origin}
                      onChange={(e) => setRfqForm({ ...rfqForm, origin: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Destination / Hub de Livraison
                    </label>
                    <input
                      type="text"
                      value={rfqForm.destination}
                      onChange={(e) => setRfqForm({ ...rfqForm, destination: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Nature de la Marchandise
                    </label>
                    <input
                      type="text"
                      value={rfqForm.cargoType}
                      onChange={(e) => setRfqForm({ ...rfqForm, cargoType: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Poids Bruta (Kg)
                    </label>
                    <input
                      type="number"
                      value={rfqForm.weightKg}
                      onChange={(e) => setRfqForm({ ...rfqForm, weightKg: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setActiveTab('chat')}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={rfqSubmitting}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2"
                  >
                    {rfqSubmitting ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Zap className="w-4 h-4" /> Transmettre la Demande de Cotation
                      </>
                    )}
                  </button>
                </div>
              </form>

            </div>
          </div>
        )}

        {/* Modal Body: Directory Tab */}
        {activeTab === 'directory' && (
          <div className="flex-1 overflow-y-auto p-6 max-w-5xl mx-auto w-full">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Annuaire des Commissionnaires Agrées</h3>
                <p className="text-xs text-slate-400">Gérez vos contrats-cadres et privilèges de transitaires.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {commissionnaires.map((comm) => (
                <div
                  key={comm.id}
                  className="bg-slate-850 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between hover:border-slate-700 transition-all shadow-sm"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center font-extrabold text-sm">
                          {comm.logoBadge}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white">{comm.name}</h4>
                          <span className="text-[10px] text-slate-400 font-mono">{comm.code} • {comm.type}</span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        SLA {comm.slaOnTimeRate}%
                      </span>
                    </div>

                    <div className="bg-slate-900/70 p-3 rounded-xl border border-slate-800 space-y-1.5 text-xs text-slate-300">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Interlocuteur dédié :</span>
                        <strong className="text-white">{comm.contactPerson}</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Fonction :</span>
                        <span>{comm.contactTitle}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Spécialisation :</span>
                        <span className="text-cyan-300">{comm.specialization}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-400">
                      {comm.activeShipmentsCount} expédition(s) sous mandat
                    </span>
                    <button
                      onClick={() => {
                        setSelectedCommId(comm.id);
                        setActiveTab('chat');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 font-semibold text-xs flex items-center gap-1.5 transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Ouvrir Discussion
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
