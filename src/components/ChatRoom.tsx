import React, { useState, useRef, useEffect } from "react";
import { 
  MessageSquare, Send, FileText, Download, Paperclip, Loader2, 
  Bell, BellOff, Volume2, VolumeX, MessageCircle, AlertCircle, Sparkles, Lock, Trash2
} from "lucide-react";
import { Employee, ChatMessage } from "../types";

interface ChatRoomProps {
  chatMessages: ChatMessage[];
  currentEmployee: Employee | null;
  isAdmin: boolean;
  adminName: string;
  isChatMuted?: boolean;
  onSendMessage: (text: string, fileUrl?: string, fileName?: string, channelId?: string) => void;
  onDeleteMessage?: (id: string) => void;
  onUpdateEmployee?: (emp: Partial<Employee>) => void;
}

const CHANNELS = [
  { id: "geral", name: "Canal Geral", description: "Canal corporativo da Marine Shop para avisos e debates", emoji: "🦈" },
  { id: "sala22", name: "Sala 22", description: "Chat exclusivo da Sala de Desenvolvimento e Operações 22", emoji: "🚪" },
  { id: "colaboradores", name: "Colaboradores Room", description: "Chat aberto de estagiários e funcionários para conversas gerais", emoji: "👥" }
];

export default function ChatRoom({ 
  chatMessages = [], 
  currentEmployee, 
  isAdmin, 
  adminName, 
  isChatMuted, 
  onSendMessage,
  onDeleteMessage,
  onUpdateEmployee
}: ChatRoomProps) {
  const [text, setText] = useState("");
  const [uploading, setUploading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Active Chat Category/Channel
  const [activeChannel, setActiveChannel] = useState<string>("geral");

  // Nickname form state for the collaborators chat room
  const [nicknameInput, setNicknameInput] = useState(currentEmployee?.nickname || "");

  useEffect(() => {
    if (currentEmployee) {
      setNicknameInput(currentEmployee.nickname || "");
    }
  }, [currentEmployee]);

  const handleSaveNickname = () => {
    if (onUpdateEmployee && currentEmployee) {
      onUpdateEmployee({ id: currentEmployee.id, nickname: nicknameInput.trim() || undefined });
      alert("Apelido de chat salvo com sucesso!");
    }
  };

  // Sala 22 lock status
  const [isSala22Unlocked, setIsSala22Unlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem("marine_sala22_unlocked") === "true";
    } catch {
      return false;
    }
  });
  const [sala22Password, setSala22Password] = useState("");
  const [sala22Error, setSala22Error] = useState("");

  // Notifications State - muted channels stored in localStorage
  const [mutedChannels, setMutedChannels] = useState<Record<string, boolean>>(() => {
    try {
      const stored = localStorage.getItem("marine_chat_muted_channels");
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  // Track the last seen timestamp or message ID per channel to show unread indicators
  const [lastSeenMessageId, setLastSeenMessageId] = useState<Record<string, string>>(() => {
    try {
      const stored = localStorage.getItem("marine_chat_last_seen");
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  // Local state for temporary banner toast notification inside the chat room
  const [activeToast, setActiveToast] = useState<{
    id: string;
    text: string;
    senderName: string;
    channelId: string;
    channelName: string;
    emoji: string;
  } | null>(null);

  const isSupervisor = isAdmin || (currentEmployee && ["Robert", "Patrícia", "Kauan", "Kaue", "admin"].includes(currentEmployee.id));
  const isMutedForUser = isChatMuted && !isAdmin;

  // Sound Cue Synthesizer (Web Audio API) so it never fails on broken files
  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.type = "sine";
      // Sweet high-pitched gentle notification chord
      oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime); // E5
      gainNode.gain.setValueAtTime(0.04, audioCtx.currentTime);
      
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.12);
    } catch (e) {
      console.warn("Audio Context is blocked or not supported", e);
    }
  };

  // Keep track of messages count to detect new messages
  const prevMessagesLength = useRef(chatMessages.length);

  useEffect(() => {
    if (chatMessages.length > prevMessagesLength.current) {
      const newMessages = chatMessages.slice(prevMessagesLength.current);
      prevMessagesLength.current = chatMessages.length;

      newMessages.forEach((msg) => {
        const msgChannel = msg.channelId || "geral";
        const isMsgAdmin = ["Robert", "Patrícia", "Kauan", "Kaue", "admin"].includes(msg.employeeId) || msg.name.includes("Admin");
        const isSelf = currentEmployee ? msg.employeeId === currentEmployee.id : isAdmin && isMsgAdmin;

        if (!isSelf) {
          // Play sound and trigger toast only if this channel is NOT muted
          if (!mutedChannels[msgChannel]) {
            playBeep();

            // Only show toast if they are not actively viewing this channel
            if (msgChannel !== activeChannel) {
              const targetChan = CHANNELS.find(c => c.id === msgChannel);
              setActiveToast({
                id: msg.id,
                text: msg.text,
                senderName: msg.name,
                channelId: msgChannel,
                channelName: targetChan?.name || "Outro",
                emoji: targetChan?.emoji || "💬"
              });
            }
          }
        }
      });
    } else {
      prevMessagesLength.current = chatMessages.length;
    }
  }, [chatMessages, activeChannel, mutedChannels, currentEmployee, isAdmin]);

  // Update last seen message ID for current channel
  useEffect(() => {
    const channelMessages = chatMessages.filter(
      (m) => (m.channelId || "geral") === activeChannel
    );
    if (channelMessages.length > 0) {
      const lastMsg = channelMessages[channelMessages.length - 1];
      const updated = { ...lastSeenMessageId, [activeChannel]: lastMsg.id };
      setLastSeenMessageId(updated);
      localStorage.setItem("marine_chat_last_seen", JSON.stringify(updated));
    }
  }, [activeChannel, chatMessages]);

  // Auto-dismiss toast banner after 4.5 seconds
  useEffect(() => {
    if (activeToast) {
      const timer = setTimeout(() => {
        setActiveToast(null);
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [activeToast]);

  // Scroll to bottom on switch channel or new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeChannel, chatMessages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (activeChannel === "geral" && !isSupervisor) {
      alert("Apenas administradores/supervisores podem enviar mensagens no Canal Geral.");
      return;
    }
    onSendMessage(text, undefined, undefined, activeChannel);
    setText("");
  };

  const handleUnlockSala22 = (e: React.FormEvent) => {
    e.preventDefault();
    if (sala22Password === "marinetes22") {
      setIsSala22Unlocked(true);
      setSala22Error("");
      try {
        localStorage.setItem("marine_sala22_unlocked", "true");
      } catch (err) {
        console.error(err);
      }
    } else {
      setSala22Error("Senha incorreta. Verifique e tente novamente.");
    }
  };

  // Toggle mute for a channel
  const handleToggleMute = (chanId: string) => {
    const updated = { ...mutedChannels, [chanId]: !mutedChannels[chanId] };
    setMutedChannels(updated);
    localStorage.setItem("marine_chat_muted_channels", JSON.stringify(updated));
  };

  // Filter messages for active channel
  const filteredMessages = chatMessages.filter((msg) => {
    const mChan = msg.channelId || "geral";
    return mChan === activeChannel;
  });

  // Calculate unread message badge count per channel
  const getUnreadCount = (chanId: string) => {
    const lastSeenId = lastSeenMessageId[chanId];
    const chanMsgs = chatMessages.filter((m) => (m.channelId || "geral") === chanId);
    
    if (chanMsgs.length === 0) return 0;
    if (!lastSeenId) return chanMsgs.length;

    const lastIndex = chanMsgs.findIndex((m) => m.id === lastSeenId);
    if (lastIndex === -1) return chanMsgs.length;
    
    // Count messages after the last seen one, excluding user's own
    return chanMsgs.slice(lastIndex + 1).filter((m) => {
      const isMsgAdmin = ["Robert", "Patrícia", "Kauan", "Kaue", "admin"].includes(m.employeeId) || m.name.includes("Admin");
      const isSelf = currentEmployee ? m.employeeId === currentEmployee.id : isAdmin && isMsgAdmin;
      return !isSelf;
    }).length;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.includes("pdf") && !file.name.endsWith(".pdf")) {
      alert("Por favor, selecione um arquivo no formato PDF.");
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      alert("O arquivo excede o limite recomendado de 4MB para PDFs.");
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      onSendMessage(
        `📄 Documento Oficial Compartilhado: "${file.name}"`,
        base64,
        file.name,
        activeChannel
      );
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.onerror = () => {
      alert("Falha ao ler o arquivo.");
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const triggerDownload = (base64Data: string, filename: string) => {
    try {
      const link = document.createElement("a");
      link.href = base64Data;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error("Download failed:", e);
    }
  };

  const currentChanMeta = CHANNELS.find((c) => c.id === activeChannel) || CHANNELS[0];

  return (
    <div className="fade-up flex flex-col h-[75vh] space-y-4 text-white relative" id="chat-container-root">
      
      {/* Toast Notification Banner (Floating Alert at top) */}
      {activeToast && (
        <div 
          onClick={() => {
            setActiveChannel(activeToast.channelId);
            setActiveToast(null);
          }}
          className="absolute top-2 left-1/2 -translate-x-1/2 z-50 w-[90%] sm:w-auto sm:min-w-[320px] bg-slate-900/95 border border-[#B8823F]/60 shadow-2xl p-3 rounded-2xl flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-800 transition-all animate-bounce"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xl shrink-0">{activeToast.emoji}</span>
            <div className="min-w-0">
              <span className="text-[9px] uppercase tracking-wider text-[#B8823F] font-bold font-mono">Novo em {activeToast.channelName}</span>
              <p className="text-[10px] text-white font-semibold truncate">
                <strong className="text-blue-300 font-bold">{activeToast.senderName}:</strong> {activeToast.text}
              </p>
            </div>
          </div>
          <span className="text-[8px] uppercase tracking-widest font-mono text-emerald-400 font-bold border border-emerald-500/30 px-2 py-0.5 rounded bg-emerald-950/40 shrink-0">
            Ver ➔
          </span>
        </div>
      )}

      {/* Category / Channel Switcher Navigation */}
      <div className="grid grid-cols-2 gap-2 p-1 bg-[#090D1A] rounded-xl border border-[#1E293B]">
        {CHANNELS.map((chan) => {
          const isActive = chan.id === activeChannel;
          const unreadCount = getUnreadCount(chan.id);
          const isMuted = mutedChannels[chan.id];

          return (
            <button
              key={chan.id}
              onClick={() => setActiveChannel(chan.id)}
              className={`py-2 px-3 rounded-lg text-xs font-semibold font-display flex items-center justify-center gap-2 transition-all cursor-pointer relative ${
                isActive 
                  ? "bg-blue-600 text-white shadow" 
                  : "text-[#94A3B8] hover:bg-slate-800/40"
              }`}
            >
              <span>{chan.emoji}</span>
              <span>{chan.name}</span>
              
              {/* Unread Message count indicator */}
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white font-mono font-bold text-[8px] w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-md animate-pulse">
                  {unreadCount}
                </span>
              )}

              {/* Mute icon indicator */}
              {isMuted && (
                <BellOff size={10} className="text-slate-500 shrink-0 ml-1" />
              )}
            </button>
          );
        })}
      </div>

      {/* Header section */}
      <div className="flex items-center justify-between p-4 rounded-2xl border bg-[#0B132B] border-[#1E293B]">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-semibold text-white flex items-center gap-1.5 uppercase">
            <MessageSquare size={16} className="text-blue-400" /> {currentChanMeta.name}
          </h3>
          <p className="font-body text-[10px] text-[#94A3B8] truncate">{currentChanMeta.description}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Channel Notification Mute Toggle */}
          <button
            onClick={() => handleToggleMute(activeChannel)}
            className={`p-1.5 rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 text-[10px] font-bold ${
              mutedChannels[activeChannel]
                ? "bg-rose-950/40 border-rose-800/40 text-rose-300 hover:bg-rose-900/30"
                : "bg-emerald-950/40 border-emerald-800/40 text-emerald-300 hover:bg-emerald-900/30"
            }`}
            title={mutedChannels[activeChannel] ? "Ativar notificações" : "Silenciar notificações"}
          >
            {mutedChannels[activeChannel] ? (
              <>
                <BellOff size={13} />
                <span className="hidden sm:inline">Silenciado</span>
              </>
            ) : (
              <>
                <Bell size={13} />
                <span className="hidden sm:inline">Notificar</span>
              </>
            )}
          </button>

          {isAdmin && (
            <span className="hidden md:flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-wider text-blue-400 px-2.5 py-1 rounded-full bg-blue-950/40 border border-blue-800/30">
              Modo Administrador
            </span>
          )}
        </div>
      </div>

      {/* Nickname Banner inside Colaboradores Room */}
      {activeChannel === "colaboradores" && currentEmployee && (
        <div className="p-3 bg-blue-950/20 border border-blue-500/20 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xl shrink-0">👥</span>
            <div className="min-w-0">
              <p className="font-bold text-white text-xs">Apelido para o Chat de Colaboradores</p>
              <p className="text-[10px] text-[#94A3B8]">Defina um apelido para esconder seu nome completo neste canal de bate-papo.</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              type="text"
              placeholder="Ex: Kaue, Pat..."
              value={nicknameInput}
              onChange={(e) => setNicknameInput(e.target.value)}
              className="bg-[#050814] border border-[#1E293B] text-white px-2.5 py-1 rounded-xl text-xs outline-none max-w-[130px]"
            />
            <button
              onClick={handleSaveNickname}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[10px] font-bold transition-all cursor-pointer shrink-0"
            >
              Salvar
            </button>
          </div>
        </div>
      )}

      {/* Message List or Password Gate */}
      {activeChannel === "sala22" && !isSala22Unlocked && !isAdmin ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 rounded-2xl border bg-[#050814]/80 border-[#1E293B] text-center space-y-6 min-h-[300px]">
          <div className="w-16 h-16 rounded-full bg-slate-900 flex items-center justify-center border border-[#B8823F]/40 shadow-inner text-amber-500 animate-pulse">
            <Lock size={32} />
          </div>
          <div className="space-y-2 max-w-sm">
            <h4 className="font-display text-base font-bold text-white uppercase tracking-wider">Acesso Restrito: Sala 22 🔒</h4>
            <p className="font-body text-xs text-[#94A3B8] leading-relaxed">
              Este canal é restrito a colaboradores autorizados da Sala de Desenvolvimento e Operações 22. Digite a senha corporativa para liberar o acesso.
            </p>
          </div>

          <form onSubmit={handleUnlockSala22} className="w-full max-w-xs space-y-3">
            <input
              type="password"
              placeholder="Digite a senha de acesso..."
              value={sala22Password}
              onChange={(e) => setSala22Password(e.target.value)}
              className="w-full font-mono text-center tracking-widest text-xs rounded-xl px-4 py-3 outline-none bg-slate-950 text-white border border-[#1E293B] focus:border-[#B8823F] transition-all"
            />
            {sala22Error && (
              <p className="text-[10px] text-rose-500 font-semibold">{sala22Error}</p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl font-display text-xs font-bold bg-blue-600 hover:bg-blue-700 hover:scale-105 active:scale-95 transition-all text-white cursor-pointer"
            >
              Liberar Canal
            </button>
          </form>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto p-4 rounded-2xl border bg-[#050814]/40 border-[#1E293B] space-y-3.5 min-h-[150px]">
            {filteredMessages.length === 0 ? (
              <div className="text-center py-12 space-y-2">
                <p className="text-2xl">☕</p>
                <p className="font-body text-xs text-[#94A3B8]">
                  Nenhuma mensagem enviada na {currentChanMeta.name} ainda. Escreva algo para iniciar!
                </p>
              </div>
            ) : (
              filteredMessages.map((msg) => {
                const isMsgAdmin = ["Robert", "Patrícia", "Kauan", "Kaue", "admin"].includes(msg.employeeId) || msg.name.includes("Admin");
                const isSelf = currentEmployee ? msg.employeeId === currentEmployee.id : isAdmin && isMsgAdmin;

                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 max-w-[85%] ${
                      isSelf ? "self-end ml-auto flex-row-reverse" : "self-start"
                    }`}
                  >
                    {/* Emoji indicator */}
                    <div className="shrink-0">
                      <div
                        className={`w-8 h-8 rounded-full border overflow-hidden flex items-center justify-center text-sm ${
                          isMsgAdmin
                            ? "border-blue-500 bg-[#0B132B]"
                            : "border-[#10B981] bg-[#050814]"
                        }`}
                      >
                        {isMsgAdmin ? "👑" : msg.emoji || "👤"}
                      </div>
                    </div>

                    {/* Bubble details */}
                    <div className="space-y-1">
                      <div
                        className={`flex items-center gap-1.5 text-[10px] font-mono ${
                          isSelf ? "justify-end text-right" : ""
                        }`}
                      >
                        <span className="font-bold text-white">{msg.name}</span>
                        {isMsgAdmin && (
                          <span className="text-[9px] font-bold uppercase text-blue-400 px-1 bg-blue-950/40 rounded border border-blue-800/30">
                            ADMIN
                          </span>
                        )}
                        <span className="text-[#94A3B8]">
                          {new Date(msg.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        {isSupervisor && onDeleteMessage && (
                          <button
                            onClick={() => {
                              if (confirm("Deseja realmente excluir esta mensagem?")) {
                                onDeleteMessage(msg.id);
                              }
                            }}
                            className="text-rose-400 hover:text-rose-500 hover:bg-rose-950/20 p-1 rounded transition-colors ml-1 cursor-pointer"
                            title="Excluir mensagem (Supervisor)"
                          >
                            <Trash2 size={10} />
                          </button>
                        )}
                      </div>

                      {/* Document Card vs Standard text */}
                      {msg.fileUrl ? (
                        <div className="rounded-2xl border border-blue-500/40 p-3.5 bg-[#0B132B] shadow-md space-y-2">
                          <div className="flex items-center gap-3">
                            <div className="p-2.5 rounded-lg bg-red-950/40 text-red-400">
                              <FileText size={20} />
                            </div>
                            <div className="min-w-0">
                              <p className="font-display text-xs font-semibold text-white truncate">
                                {msg.fileName}
                              </p>
                              <p className="font-body text-[9px] text-[#94A3B8]">Documento PDF Oficial</p>
                            </div>
                          </div>
                          <button
                            onClick={() => triggerDownload(msg.fileUrl!, msg.fileName!)}
                            className="w-full mt-2 py-1.5 rounded-lg bg-blue-600 text-white font-body text-[10px] font-bold flex items-center justify-center gap-1.5 transition-colors hover:bg-blue-700 cursor-pointer"
                          >
                            <Download size={12} /> Baixar PDF Oficial
                          </button>
                        </div>
                      ) : (
                        <div
                          className={`rounded-2xl p-3 shadow-sm border text-xs leading-relaxed font-body ${
                            isMsgAdmin
                              ? "bg-[#0B132B] border-blue-500/30 text-[#F8FAFC]" // Admin: blue look
                              : "bg-[#050814] border-[#1E293B] text-slate-200" // Employee: dark slate look
                          }`}
                        >
                          {msg.text}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form onSubmit={handleSend} className="flex gap-2">
            {isAdmin && (
              <div className="shrink-0">
                <input
                  type="file"
                  accept=".pdf"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                  id="pdf-chat-uploader-v2"
                />
                <label
                  htmlFor="pdf-chat-uploader-v2"
                  className={`p-3 rounded-xl border border-[#1E293B] bg-[#0B132B] text-blue-400 cursor-pointer hover:bg-[#1E293B] transition-all flex items-center justify-center ${
                    uploading ? "animate-pulse" : ""
                  }`}
                  title="Compartilhar diretrizes PDF da Marine Shop"
                >
                  {uploading ? <Loader2 size={16} className="animate-spin" /> : <Paperclip size={16} />}
                </label>
              </div>
            )}

            <div className="flex-1 flex gap-2 rounded-xl border bg-[#0B132B] border-[#1E293B] px-3.5 py-2.5 items-center opacity-80">
              <input
                type="text"
                disabled={isMutedForUser || (activeChannel === "geral" && !isSupervisor)}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={
                  isMutedForUser
                    ? `🔇 Canal silenciado temporariamente.`
                    : activeChannel === "geral" && !isSupervisor
                    ? `🔒 Canal Geral: Apenas Administradores/Supervisores podem enviar mensagens.`
                    : `Escreva sua mensagem no ${currentChanMeta.name.toLowerCase()}...`
                }
                className="flex-1 font-body text-xs bg-transparent outline-none text-white placeholder-[#94A3B8] disabled:cursor-not-allowed"
              />
              <button
                type="submit"
                disabled={!text.trim() || isMutedForUser || (activeChannel === "geral" && !isSupervisor)}
                className="p-1.5 rounded-lg text-blue-400 disabled:text-[#94A3B8]/40 hover:bg-[#1E293B] transition-colors cursor-pointer"
              >
                <Send size={15} />
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
