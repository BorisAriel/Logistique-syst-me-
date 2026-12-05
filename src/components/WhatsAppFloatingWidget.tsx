import React, { useState, useEffect, useRef } from 'react';
import {
  Phone,
  PhoneOff,
  MessageSquare,
  X,
  Send,
  ExternalLink,
  Calculator,
  CheckCheck,
  Mic,
  MicOff,
  Volume2,
  RotateCcw,
  Maximize2,
  Minimize2,
  Package,
  Loader2,
} from 'lucide-react';
import { Shipment, Tenant, UserProfile, WhatsAppMessage } from '../data/supplyChainData';

export interface ExternalWhatsAppTrigger {
  text: string;
  shipmentId?: string;
  autoSend?: boolean;
  nonce: number;
}

interface WhatsAppFloatingWidgetProps {
  activeTenant: Tenant;
  shipments: Shipment[];
  userProfile: UserProfile;
  onOpenIncotermCalculator?: () => void;
  onOpenCommissionnaires?: () => void;
  onSelectShipment?: (shipmentId: string) => void;
  externalTrigger?: ExternalWhatsAppTrigger | null;
}

export const WhatsAppFloatingWidget: React.FC<WhatsAppFloatingWidgetProps> = ({
  activeTenant,
  shipments,
  userProfile,
  onOpenIncotermCalculator,
  onOpenCommissionnaires,
  onSelectShipment,
  externalTrigger,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [customMessage, setCustomMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Interactive In-App Voice Call state
  const [callState, setCallState] = useState<'idle' | 'ringing' | 'connected'>('idle');
  const [callDurationSec, setCallDurationSec] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastHandledNonceRef = useRef<number>(0);

  const WHATSAPP_NUMBER_DISPLAY = '+229 01 96 41 18 01';
  const WHATSAPP_DIGITS = '2290196411801';

  // Fetch WhatsApp thread when tenant changes or widget opens
  const fetchMessages = async (tenantId: string) => {
    setIsLoadingHistory(true);
    try {
      const res = await fetch(`/api/whatsapp/messages?tenantId=${encodeURIComponent(tenantId)}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch (e) {
      console.error('Error loading WhatsApp messages:', e);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchMessages(activeTenant.id);
  }, [activeTenant.id]);

  // Scroll to bottom when messages or typing state changes
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setUnreadCount(0);
    }
  }, [messages, isSending, isOpen]);

  // Voice call timer & auto-answer simulation
  useEffect(() => {
    let ringTimer: ReturnType<typeof setTimeout> | undefined;
    let durationTimer: ReturnType<typeof setInterval> | undefined;

    if (callState === 'ringing') {
      ringTimer = setTimeout(() => {
        setCallState('connected');
        setCallDurationSec(0);
      }, 2200);
    } else if (callState === 'connected') {
      durationTimer = setInterval(() => {
        setCallDurationSec((prev) => prev + 1);
      }, 1000);
    }

    return () => {
      if (ringTimer) clearTimeout(ringTimer);
      if (durationTimer) clearInterval(durationTimer);
    };
  }, [callState]);

  // Handle external triggers (from Navbar, ShipmentDetailModal, IncotermCalculator, AiRouteModifier)
  useEffect(() => {
    if (externalTrigger && externalTrigger.nonce !== lastHandledNonceRef.current) {
      lastHandledNonceRef.current = externalTrigger.nonce;
      setIsOpen(true);
      if (externalTrigger.autoSend) {
        sendInteractiveMessage(externalTrigger.text, externalTrigger.shipmentId);
      } else {
        setCustomMessage(externalTrigger.text);
      }
    }
  }, [externalTrigger]);

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const sendInteractiveMessage = async (
    textToSend: string,
    relatedShipmentId?: string,
    isCallLog = false
  ) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;

    const nowTime = new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    // Optimistic outgoing user bubble
    const tempUserMsg: WhatsAppMessage = {
      id: `temp-${Date.now()}`,
      sender: 'user',
      senderName: userProfile.fullName,
      phoneNumber: WHATSAPP_NUMBER_DISPLAY,
      content: trimmed,
      timestamp: nowTime,
      status: 'sent',
      relatedShipmentId,
      isCallLog,
    };

    setMessages((prev) => [...prev, tempUserMsg]);
    if (!isCallLog) setCustomMessage('');
    setIsSending(true);

    try {
      const res = await fetch('/api/whatsapp/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: trimmed,
          tenantId: activeTenant.id,
          shipmentId: relatedShipmentId,
          isCallLog,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
        if (!isOpen) {
          setUnreadCount((c) => c + 1);
        }
      } else {
        throw new Error('Erreur serveur WhatsApp');
      }
    } catch (err) {
      // Local fallback reply if backend unreachable
      const fallbackReply: WhatsAppMessage = {
        id: `local-reply-${Date.now()}`,
        sender: 'contact',
        senderName: `Desk WhatsApp ATLAS (${WHATSAPP_NUMBER_DISPLAY})`,
        phoneNumber: WHATSAPP_NUMBER_DISPLAY,
        content: `✅ Message reçu sur le ${WHATSAPP_NUMBER_DISPLAY}. Nos équipes traitent votre demande pour ${activeTenant.name}.`,
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        status: 'read',
      };
      setMessages((prev) => [...prev, fallbackReply]);
    } finally {
      setIsSending(false);
    }
  };

  const handleStartCall = () => {
    if (callState === 'idle') {
      setCallState('ringing');
      setCallDurationSec(0);
    }
  };

  const handleEndCall = () => {
    const duration = callDurationSec;
    const wasConnected = callState === 'connected';
    setCallState('idle');
    setCallDurationSec(0);
    setIsMuted(false);

    if (wasConnected) {
      sendInteractiveMessage(
        `📞 Appel vocal WhatsApp terminé (${formatDuration(duration)}) avec ${WHATSAPP_NUMBER_DISPLAY}`,
        undefined,
        true
      );
    }
  };

  const handleResetChat = async () => {
    try {
      const res = await fetch('/api/whatsapp/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId: activeTenant.id }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch (e) {
      // ignore
    }
  };

  // Render simple bold formatting **text**
  const formatMessageText = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, lIdx) => {
      const parts = line.split(/(\*\*.*?\*\*)/g);
      return (
        <React.Fragment key={lIdx}>
          {parts.map((part, pIdx) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return (
                <strong key={pIdx} className="font-bold text-white">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            return <span key={pIdx}>{part}</span>;
          })}
          {lIdx < lines.length - 1 && <br />}
        </React.Fragment>
      );
    });
  };

  const primaryShipmentId = shipments[0]?.id || 'ATL-8942-FR';
  const quickPrompts = [
    {
      label: `🚢 Statut ${primaryShipmentId}`,
      text: `Quel est le statut et la position GPS de l'expédition ${primaryShipmentId} ?`,
      shipmentId: primaryShipmentId,
    },
    {
      label: '🚨 Alerte & retards',
      text: 'Y a-t-il des retards ou alertes critiques sur mes conteneurs ?',
    },
    {
      label: '💰 Devis Incoterm',
      text: 'Je souhaite une cotation rapide en CIF / DDP pour mon prochain fret.',
    },
    {
      label: '📄 Liasse douane',
      text: 'Pouvez-vous vérifier la liasse documentaire douanière (BL / CMR) ?',
    },
  ];

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end pointer-events-none">
      {/* Expanded Interactive WhatsApp Chat Window */}
      {isOpen && (
        <div
          className={`pointer-events-auto mb-3 bg-slate-950 border border-emerald-500/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col transition-all duration-200 ${
            isExpanded
              ? 'w-[92vw] sm:w-[480px] h-[80vh] max-h-[680px]'
              : 'w-[92vw] sm:w-[400px] h-[560px] max-h-[82vh]'
          }`}
        >
          {/* WhatsApp Header */}
          <div className="p-3.5 bg-gradient-to-r from-emerald-950 via-[#075E54]/80 to-slate-900 border-b border-emerald-500/30 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0">
                <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-emerald-500/30">
                  <MessageSquare className="w-5 h-5 text-slate-950" />
                </div>
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 border-2 border-slate-900 rounded-full" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-white text-xs sm:text-sm truncate">
                    WhatsApp Direct ATLAS
                  </h3>
                  <span className="bg-emerald-500/20 text-emerald-300 text-[9px] px-1.5 py-0.5 rounded border border-emerald-500/30 font-mono shrink-0">
                    Interactif
                  </span>
                </div>
                <p className="text-[11px] font-mono truncate">
                  {isSending ? (
                    <span className="text-emerald-300 animate-pulse">en train d'écrire...</span>
                  ) : (
                    <span className="text-emerald-300/90">
                      {WHATSAPP_NUMBER_DISPLAY} • En ligne
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {/* Interactive Voice Call Button */}
              <button
                type="button"
                onClick={callState === 'idle' ? handleStartCall : handleEndCall}
                className={`p-1.5 rounded-lg transition flex items-center gap-1 text-[11px] font-semibold ${
                  callState === 'idle'
                    ? 'bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 border border-emerald-500/40'
                    : 'bg-red-600 hover:bg-red-500 text-white animate-pulse'
                }`}
                title="Démarrer un appel vocal WhatsApp interactif"
              >
                {callState === 'idle' ? (
                  <>
                    <Phone className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Appeler</span>
                  </>
                ) : (
                  <>
                    <PhoneOff className="w-3.5 h-3.5" />
                    <span>Raccrocher</span>
                  </>
                )}
              </button>

              {/* External native WhatsApp fallback link */}
              <a
                href={`https://wa.me/${WHATSAPP_DIGITS}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 text-slate-300 hover:text-emerald-300 rounded-lg hover:bg-slate-800/80 transition"
                title="Ouvrir également dans l'application externe WhatsApp"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                onClick={handleResetChat}
                className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800/80 transition"
                title="Réinitialiser la discussion"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="hidden sm:inline-flex p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800/80 transition"
                title={isExpanded ? 'Réduire' : 'Agrandir'}
              >
                {isExpanded ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800/80 transition"
                title="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive In-App Voice Call Banner */}
          {callState !== 'idle' && (
            <div className="bg-gradient-to-r from-emerald-900/95 via-teal-900/95 to-slate-900 border-b border-emerald-500/40 px-4 py-2.5 flex items-center justify-between text-xs shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center">
                  <Phone className="w-4 h-4 text-emerald-300 animate-pulse" />
                </div>
                <div>
                  <div className="font-bold text-white">
                    {callState === 'ringing'
                      ? 'Appel WhatsApp en cours...'
                      : `En ligne • ${WHATSAPP_NUMBER_DISPLAY}`}
                  </div>
                  <div className="text-[11px] font-mono text-emerald-300">
                    {callState === 'ringing'
                      ? 'Connexion chiffrée de bout en bout'
                      : `Durée : ${formatDuration(callDurationSec)} • Ariel Ahomadegbe`}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsMuted(!isMuted)}
                  className={`p-1.5 rounded-lg border transition ${
                    isMuted
                      ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                      : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:text-white'
                  }`}
                  title={isMuted ? 'Activer le micro' : 'Couper le micro'}
                >
                  {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </button>
                <span
                  className="p-1.5 rounded-lg bg-slate-800/80 border border-slate-700 text-emerald-300"
                  title="Audio actif"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </span>
                <button
                  type="button"
                  onClick={handleEndCall}
                  className="p-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white transition"
                  title="Terminer l'appel"
                >
                  <PhoneOff className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Chat Thread Area (WhatsApp Dark Wallpaper aesthetic) */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#0b141a] custom-scrollbar">
            {/* Encryption notice pill */}
            <div className="flex justify-center">
              <span className="text-[10px] text-amber-200/80 bg-slate-900/90 border border-slate-800 px-3 py-1 rounded-lg text-center">
                🔒 Messagerie interactive synchronisée • {activeTenant.name} • {WHATSAPP_NUMBER_DISPLAY}
              </span>
            </div>

            {isLoadingHistory && messages.length === 0 ? (
              <div className="flex items-center justify-center py-10 text-slate-400 text-xs gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                <span>Chargement de la conversation WhatsApp...</span>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs shadow-md relative ${
                        isUser
                          ? 'bg-[#005c4b] text-slate-100 rounded-tr-sm border border-emerald-600/30'
                          : 'bg-[#202c33] text-slate-200 rounded-tl-sm border border-slate-700/60'
                      }`}
                    >
                      {!isUser && (
                        <div className="text-[10px] font-bold text-emerald-400 mb-1">
                          {msg.senderName}
                        </div>
                      )}

                      <div className="leading-relaxed whitespace-pre-wrap break-words">
                        {formatMessageText(msg.content)}
                      </div>

                      {/* Clickable shipment badge if linked */}
                      {msg.relatedShipmentId && onSelectShipment && (
                        <div className="mt-2 pt-1.5 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => onSelectShipment(msg.relatedShipmentId!)}
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-900/70 hover:bg-slate-900 text-cyan-300 border border-cyan-500/30 text-[10px] font-mono font-semibold transition"
                          >
                            <Package className="w-3 h-3 text-cyan-400" />
                            <span>Ouvrir le suivi {msg.relatedShipmentId}</span>
                          </button>
                        </div>
                      )}

                      <div className="flex items-center justify-end gap-1 mt-1 text-[9px] text-slate-300/70 font-mono">
                        <span>{msg.timestamp}</span>
                        {isUser && (
                          <CheckCheck
                            className={`w-3.5 h-3.5 ${
                              msg.status === 'read' ? 'text-sky-400' : 'text-slate-400'
                            }`}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {/* Typing indicator */}
            {isSending && (
              <div className="flex items-start">
                <div className="bg-[#202c33] border border-slate-700/60 rounded-2xl rounded-tl-sm px-3.5 py-2.5 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce"
                    style={{ animationDelay: '150ms' }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce"
                    style={{ animationDelay: '300ms' }}
                  />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Replies & Tool Shortcuts */}
          <div className="px-3 py-2 bg-slate-900 border-t border-slate-800 space-y-2 shrink-0">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
              {quickPrompts.map((qp, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isSending}
                  onClick={() => sendInteractiveMessage(qp.text, qp.shipmentId)}
                  className="shrink-0 px-2.5 py-1 bg-slate-800 hover:bg-emerald-950/80 border border-slate-700 hover:border-emerald-500/40 rounded-full text-[10px] font-medium text-slate-200 hover:text-emerald-200 transition disabled:opacity-50"
                >
                  {qp.label}
                </button>
              ))}
            </div>

            {/* Action links to Incoterm & Commissionnaires */}
            <div className="grid grid-cols-2 gap-1.5">
              {onOpenIncotermCalculator && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenIncotermCalculator();
                    setIsOpen(false);
                  }}
                  className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-indigo-950/70 hover:bg-indigo-900/80 border border-indigo-500/40 text-indigo-300 rounded-lg text-[10px] font-semibold transition"
                >
                  <Calculator className="w-3 h-3 text-indigo-400" />
                  <span>Calcul Fret Incoterm</span>
                </button>
              )}

              {onOpenCommissionnaires && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenCommissionnaires();
                    setIsOpen(false);
                  }}
                  className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-blue-950/70 hover:bg-blue-900/80 border border-blue-500/40 text-blue-300 rounded-lg text-[10px] font-semibold transition"
                >
                  <MessageSquare className="w-3 h-3 text-blue-400" />
                  <span>Hub Commissionnaires</span>
                </button>
              )}
            </div>
          </div>

          {/* Interactive Message Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendInteractiveMessage(customMessage);
            }}
            className="p-2.5 bg-slate-950 border-t border-slate-800 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              placeholder="Écrivez votre message WhatsApp ici..."
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              disabled={isSending}
              className="flex-1 bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={!customMessage.trim() || isSending}
              className="p-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl transition shadow-md shadow-emerald-600/20 shrink-0"
              title="Envoyer le message dans WhatsApp"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Trigger FAB Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) setUnreadCount(0);
        }}
        className="pointer-events-auto flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-full shadow-2xl shadow-emerald-500/30 border border-emerald-400/40 transition transform active:scale-95 group"
        title="Ouvrir le chat WhatsApp interactif (+229 01 96 41 18 01)"
      >
        <div className="relative">
          <MessageSquare className="w-5 h-5 text-white" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-300 rounded-full animate-ping" />
          {unreadCount > 0 && !isOpen && (
            <span className="absolute -top-2 -right-2 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border border-slate-900">
              {unreadCount}
            </span>
          )}
        </div>
        <span className="text-xs tracking-tight font-sans">
          WhatsApp Direct{' '}
          <span className="hidden sm:inline font-mono font-bold">{WHATSAPP_NUMBER_DISPLAY}</span>
        </span>
      </button>
    </div>
  );
};
