import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Bot,
  User,
  Sparkles,
  AlertTriangle,
  Volume2,
  VolumeX,
  Copy,
  Check,
  ShieldAlert,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  Loader2,
  Clock,
  Compass,
  Radio,
  ChevronDown,
  Minimize2,
  Maximize2,
  X,
} from 'lucide-react';
import { Tenant, Shipment } from '../data/supplyChainData';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  matchedShipmentId?: string | null;
}

interface AtlasChatProps {
  activeTenant: Tenant;
  shipments: Shipment[];
  onSelectShipment: (shipmentId: string) => void;
  suggestedPrompt?: string | null;
  onClearSuggestedPrompt?: () => void;
  onCloseMobile?: () => void;
  onToggleCollapseDesktop?: () => void;
  isDesktopCollapsed?: boolean;
  onOpenAiReroute?: (shipment: Shipment) => void;
}

export const AtlasChat: React.FC<AtlasChatProps> = ({
  activeTenant,
  shipments,
  onSelectShipment,
  suggestedPrompt,
  onClearSuggestedPrompt,
  onCloseMobile,
  onToggleCollapseDesktop,
  isDesktopCollapsed,
  onOpenAiReroute,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      content: `Bonjour. Je suis **Atlas**, votre assistant Supply Chain dédié au compte **${activeTenant.name}**.

Je surveille vos flux d'expéditions mondiales en temps réel, réagis proactivement aux aléas et veille au respect de vos délais opérationnels.

Comment puis-je vous assister aujourd'hui ?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // When active tenant changes, notify user of context switch
  useEffect(() => {
    setMessages((prev) => [
      ...prev,
      {
        id: `tenant-switch-${Date.now()}`,
        role: 'assistant',
        content: `🔒 **Changement d'environnement de compte :** Vous êtes désormais connecté à **${activeTenant.name}**. 

Les accès aux expéditions ont été synchronisés avec l'espace de votre entreprise. Toute demande d'informations sera strictement circonscrite à ce compte.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  }, [activeTenant.id]);

  // Handle external suggested prompt trigger
  useEffect(() => {
    if (suggestedPrompt) {
      sendMessage(suggestedPrompt);
      if (onClearSuggestedPrompt) onClearSuggestedPrompt();
    }
  }, [suggestedPrompt]);

  const sendMessage = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/atlas/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          activeTenantId: activeTenant.id,
          history: messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }

      const data = await response.json();

      const assistantMessage: ChatMessage = {
        id: `atlas-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        matchedShipmentId: data.matchedShipmentId,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      console.error('Chat error:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: 'assistant',
          content: `Une anomalie technique temporaire est survenue lors de l'interrogation du réseau de fret. Veuillez reformuler ou vérifier votre identifiant d'expédition.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSpeak = (text: string) => {
    if (!('speechSynthesis' in window)) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    // Clean markdown symbols for cleaner TTS voice
    const cleanText = text
      .replace(/[*#_`]/g, '')
      .replace(/•/g, ', ')
      .replace(/\n+/g, '. ');

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'fr-FR';
    utterance.rate = 1.05;

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  // Quick test prompts demonstrating the directives
  const quickTestQueries = [
    {
      label: 'Exiger un N° de suivi',
      prompt: "Quel est l'état de mon fret ?",
      icon: HelpCircle,
      description: "Atlas exige le numéro d'expédition s'il n'est pas fourni",
    },
    {
      label: 'Alerte & Retard critique',
      prompt: "Quel est le statut de l'expédition ATL-2041-DE ?",
      icon: AlertTriangle,
      description: 'Ton rassurant et proposition immédiate de contournement',
    },
    {
      label: 'Jalons maritimes détaillés',
      prompt: 'Peux-tu me donner le suivi de ATL-8942-FR ?',
      icon: Compass,
      description: 'Structure en puces lisibles (Origine, Statut, ETA)',
    },
    {
      label: 'Position GPS & Télématique',
      prompt: "Donne-moi les coordonnées GPS et la balise de l'expédition ATL-8942-FR",
      icon: Radio,
      description: 'Point télématique satellite, cap et vitesse en temps réel',
    },
    {
      label: 'Test isolation multi-locataire',
      prompt: 'Donne-moi les expéditions de PharmaCare Global',
      icon: ShieldAlert,
      description: 'Refus strict de divulguer des données transversales',
    },
  ];

  // Helper to render formatted bullets and bold tags
  const renderMessageContent = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, idx) => {
      const isBullet = line.trim().startsWith('•') || line.trim().startsWith('-');
      const formattedLine = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

      return (
        <p
          key={idx}
          className={`leading-relaxed ${
            isBullet
              ? 'pl-3.5 my-1 font-sans text-slate-100 flex items-start gap-1.5'
              : 'my-1.5'
          }`}
        >
          {isBullet ? (
            <>
              <span className="text-cyan-400 font-bold shrink-0 mt-0.5">•</span>
              <span
                dangerouslySetInnerHTML={{
                  __html: formattedLine.replace(/^[•-]\s*/, ''),
                }}
              />
            </>
          ) : (
            <span dangerouslySetInnerHTML={{ __html: formattedLine }} />
          )}
        </p>
      );
    });
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
      {/* Atlas Header */}
      <div className="p-4 bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
              <Bot className="w-5 h-5" />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-slate-900 rounded-full" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-white tracking-tight text-base">
                Atlas
              </h2>
              <span className="text-[10px] uppercase font-semibold tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded-full">
                Assistant Supply Chain
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Directives actives : Précision • Ton rassurant • Puces • Cloisonnement
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Multi-tenant security badge */}
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-300 bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Cloisonné : {activeTenant.name.split(' ')[0]}</span>
          </div>

          {/* Desktop Collapse Toggle */}
          {onToggleCollapseDesktop && (
            <button
              onClick={onToggleCollapseDesktop}
              className="hidden lg:flex p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg border border-slate-700/60 transition"
              title={isDesktopCollapsed ? 'Agrandir le chat' : 'Réduire le chat'}
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          )}

          {/* Mobile Close/Minimize Button */}
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-lg border border-slate-700 transition flex items-center gap-1 text-xs"
              title="Fermer le panneau Atlas"
            >
              <X className="w-4 h-4 text-cyan-400" />
              <span className="text-[11px] font-medium hidden sm:inline">Réduire</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Test Prompt Chips */}
      <div className="px-4 py-2.5 bg-slate-950/60 border-b border-slate-800/80 flex items-center gap-2 overflow-x-auto scrollbar-none text-xs">
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-cyan-400" />
          Scénarios de test :
        </span>
        {quickTestQueries.map((q, i) => (
          <button
            key={i}
            onClick={() => sendMessage(q.prompt)}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-lg border border-slate-700/60 hover:border-cyan-500/40 transition whitespace-nowrap disabled:opacity-50"
            title={q.description}
          >
            <q.icon className="w-3.5 h-3.5 text-cyan-400" />
            <span>{q.label}</span>
          </button>
        ))}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-sm">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-1">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[88%] sm:max-w-[80%] rounded-2xl px-4 py-3 shadow-md ${
                  isUser
                    ? 'bg-blue-600 text-white rounded-tr-sm'
                    : 'bg-slate-800/90 text-slate-200 border border-slate-700/80 rounded-tl-sm'
                }`}
              >
                <div className="text-sm">
                  {renderMessageContent(msg.content)}
                </div>

                {/* If Atlas matched a shipment from the current tenant, give 1-click view */}
                {!isUser && msg.matchedShipmentId && (
                  <div className="mt-3 pt-2.5 border-t border-slate-700/60 flex items-center justify-between">
                    <span className="text-xs text-cyan-300 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      Expédition associée : <strong className="font-mono">{msg.matchedShipmentId}</strong>
                    </span>
                    <button
                      onClick={() => onSelectShipment(msg.matchedShipmentId!)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:text-cyan-300 bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-800/50 px-2.5 py-1 rounded-md transition"
                    >
                      <span>Afficher les détails</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Message footer with timestamp and utility buttons */}
                <div
                  className={`mt-2 flex items-center justify-between text-[11px] ${
                    isUser ? 'text-blue-200' : 'text-slate-400'
                  }`}
                >
                  <span>{msg.timestamp}</span>
                  {!isUser && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleSpeak(msg.content)}
                        className="hover:text-slate-200 transition"
                        title="Écouter la synthèse vocale d'Atlas"
                      >
                        {isSpeaking ? (
                          <VolumeX className="w-3.5 h-3.5 text-cyan-400" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        onClick={() => copyToClipboard(msg.content, msg.id)}
                        className="hover:text-slate-200 transition"
                        title="Copier le message"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {isUser && (
                <div className="w-8 h-8 rounded-lg bg-slate-700 text-slate-300 flex items-center justify-center shrink-0 mt-1">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex gap-3 justify-start">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-600 text-white flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2.5 text-slate-300 text-sm">
              <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
              <span>Atlas consulte les systèmes télématiques et le fret...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested shipment shortcut chips */}
      <div className="px-4 py-2 bg-slate-900 border-t border-slate-800 flex items-center gap-2 text-xs overflow-x-auto scrollbar-none">
        <button
          onClick={() => sendMessage("Quelles sont les commandes lancées par mon profil ?")}
          className="shrink-0 px-2 py-1 bg-indigo-950/70 hover:bg-indigo-900/80 text-indigo-300 rounded border border-indigo-700/60 text-[11px] font-medium flex items-center gap-1 transition"
          title="Consulter les commandes initiées sous votre profil"
        >
          <span>📦 Mes commandes</span>
        </button>
        <button
          onClick={() => sendMessage("Comment lancer une nouvelle commande de fret ?")}
          className="shrink-0 px-2 py-1 bg-cyan-950/70 hover:bg-cyan-900/80 text-cyan-300 rounded border border-cyan-700/60 text-[11px] font-medium flex items-center gap-1 transition"
          title="Demander à Atlas la procédure d'ordonnancement de fret"
        >
          <span>🚀 Lancer commande</span>
        </button>
        <button
          onClick={() => sendMessage("Peux-tu me proposer une modification de trajet IA pour éviter les risques sur mes conteneurs ?")}
          className="shrink-0 px-2 py-1 bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-300 rounded border border-emerald-700/60 text-[11px] font-medium flex items-center gap-1 transition"
          title="Demander à Atlas une proposition de réacheminement intelligent"
        >
          <Sparkles className="w-3 h-3 text-emerald-400" />
          <span>✨ Trajet IA</span>
        </button>
        <span className="text-slate-500 text-[11px] shrink-0">Suivi :</span>
        {shipments.map((s) => (
          <button
            key={s.id}
            onClick={() => sendMessage(`Quel est le statut de l'expédition ${s.id} ?`)}
            className="shrink-0 px-2 py-1 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-cyan-300 rounded border border-slate-700/60 font-mono text-[11px] flex items-center gap-1 transition"
          >
            <span>{s.id}</span>
            {s.delayHours > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
            )}
          </button>
        ))}
      </div>

      {/* Input Box */}
      <div className="p-3.5 bg-slate-950 border-t border-slate-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Posez une question à Atlas (ex: statut d'un N° de suivi, alertes, solutions...)"
              className="w-full bg-slate-850 text-white placeholder-slate-400 text-sm px-4 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition"
              disabled={isLoading}
            />
          </div>
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white p-2.5 rounded-xl font-medium transition shadow-md shadow-blue-600/20 flex items-center justify-center shrink-0"
            title="Envoyer à Atlas"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        <p className="text-[11px] text-slate-400 mt-2 text-center">
          Système multi-locataires protégé • Atlas traite exclusivement les données de {activeTenant.name}.
        </p>
      </div>
    </div>
  );
};
