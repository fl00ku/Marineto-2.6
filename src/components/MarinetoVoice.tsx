import React, { useState, useEffect, useRef } from "react";
import { Send, Sparkles, Music, Sun, Moon } from "lucide-react";
import { Employee } from "../types";

interface MarinetoVoiceProps {
  currentEmployee: Employee | null;
  onPlayMusicRequested: (songName: string) => void;
}

export default function MarinetoVoice({ currentEmployee, onPlayMusicRequested }: MarinetoVoiceProps) {
  const [showBookImage, setShowBookImage] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const saved = localStorage.getItem("marineto-theme");
    return (saved === "light" || saved === "dark") ? saved : "dark";
  });

  const QUICK_QUESTIONS = [
    { label: "Qual meu horário de hoje? ⏰", query: "Qual o meu horário de hoje?" },
    { label: "Como funcionam as pausas? 📱", query: "Como funcionam as pausas para celular?" },
    { label: "Qual regulamento de atrasos? 🚨", query: "Quais são as regras e atrasos?" },
    { label: "Como ganhar medalhas? 🏆", query: "Como ganhar medalhas no aplicativo?" },
    { label: "O que é a Marine Shop? 🌊", query: "O que é a Marine Shop?" }
  ];

  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<Array<{ sender: "user" | "marineto"; text: string; id: string }>>([
    {
      sender: "marineto",
      text: "Olá! Eu sou o Marineto 2.6, o assistente virtual inteligente da Marine Shop. ⚡\n\nComo posso te ajudar hoje? Digite sua dúvida sobre horários, banco de horas, pausas ou regulamentos! Se quiser, também posso colocar uma música relaxante no player para você, basta pedir (ex: 'toque lofi marinho').",
      id: "m0",
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Sync theme to localStorage and dispatch event for MusicPlayer to pick up
  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    localStorage.setItem("marineto-theme", newTheme);
    window.dispatchEvent(new Event("marineto-theme-changed"));
  };

  // Auto-scroll to bottom of chats
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmitMessage = async (text: string) => {
    if (!text.trim()) return;

    const userMsgId = "u" + Date.now();
    setMessages((prev) => [...prev, { sender: "user", text, id: userMsgId }]);
    setQuery("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/marineto/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: currentEmployee?.id || "admin",
          message: text,
        }),
      });

      if (!response.ok) {
        throw new Error("Falha ao comunicar com o Marineto.");
      }

      const data = await response.json();
      const reply = data.text;

      // Extract music tags: e.g., [PLAY_MUSIC:Lofi Marinho]
      const musicMatch = reply.match(/\[PLAY_MUSIC:([^\]]+)\]/);
      if (musicMatch && musicMatch[1]) {
        onPlayMusicRequested(musicMatch[1]);
      }

      const replyMsgId = "m" + Date.now();
      setMessages((prev) => [...prev, { sender: "marineto", text: reply, id: replyMsgId }]);
    } catch (err: any) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          sender: "marineto",
          text: "Ops! Tive um problema de comunicação aqui no convés da Marine Shop. Pode repetir, por favor? 🌊",
          id: "m_err" + Date.now(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Theme-based Styles Dictionary
  const styles = {
    container: theme === "dark" ? "space-y-3 flex flex-col h-[70vh] text-white" : "space-y-3 flex flex-col h-[70vh] text-slate-800",
    headerBg: theme === "dark" ? "bg-[#0B132B] border-[#1E293B]" : "bg-white border-slate-200 shadow-sm",
    headerTitle: theme === "dark" ? "text-white" : "text-slate-800",
    headerSubtitle: theme === "dark" ? "text-[#94A3B8]" : "text-slate-500",
    
    toggleBtn: theme === "dark" ? "bg-[#0B132B] border-[#1E293B] text-[#94A3B8] hover:text-white" : "bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900",
    
    bookBg: theme === "dark" ? "bg-[#0B132B]/80 border-[#1E293B]" : "bg-white border-slate-200 shadow-md",
    bookLabel: theme === "dark" ? "text-blue-400" : "text-blue-600",
    bookFrame: theme === "dark" ? "border-blue-500/30 bg-[#050814]" : "border-blue-500/20 bg-slate-50",
    
    chatArea: theme === "dark" ? "bg-[#050814]/40 border-[#1E293B]" : "bg-slate-100/50 border-slate-200",
    
    bubbleMarineto: theme === "dark" ? "bg-[#0B132B] border-[#1E293B] text-white" : "bg-white border-slate-200 text-slate-800 shadow-sm",
    bubbleUser: theme === "dark" ? "bg-[#050814] border-blue-500/30 text-[#E2E8F0]" : "bg-blue-600 text-white border-blue-600 shadow-sm",
    
    avatarMarineto: theme === "dark" ? "border-blue-500 bg-[#0B132B]" : "border-blue-400 bg-blue-50",
    avatarUser: theme === "dark" ? "border-[#10B981] bg-[#050814]" : "border-emerald-400 bg-emerald-50",
    
    loadingBubble: theme === "dark" ? "bg-[#0B132B] border-[#1E293B] text-[#94A3B8]" : "bg-white border-slate-200 text-slate-500 shadow-sm",
    
    chipsBox: theme === "dark" ? "bg-[#050814]/40 border-white/[0.02]" : "bg-slate-100 border-slate-200/60",
    chipsLabel: theme === "dark" ? "text-slate-400" : "text-slate-500",
    chipBtn: theme === "dark" ? "border-[#1E293B] bg-[#0B132B]/60 hover:bg-blue-950/30 hover:border-blue-500/40 text-[#E2E8F0]" : "border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-700 shadow-sm",
    
    inputBox: theme === "dark" ? "bg-[#0B132B] border-[#1E293B]" : "bg-white border-slate-200 shadow-inner",
    inputText: theme === "dark" ? "text-white placeholder-[#94A3B8]" : "text-slate-800 placeholder-slate-400",
    inputSendBtn: theme === "dark" ? "text-blue-400 disabled:text-[#94A3B8]/20 hover:bg-[#1E293B]" : "text-blue-600 disabled:text-slate-300 hover:bg-slate-100"
  };

  return (
    <div className={`fade-up ${styles.container}`} id="marineto-chat-container">
      {/* Visual Header / Avatar space */}
      <div className={`flex items-center justify-between p-4 rounded-2xl border ${styles.headerBg}`} id="marineto-chat-header">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className={`w-12 h-12 rounded-full border-2 overflow-hidden flex items-center justify-center ${theme === "dark" ? "border-blue-500 bg-[#050814]" : "border-blue-400 bg-slate-100"}`}>
              <img
                src="https://i.ibb.co/NgyT4C3Z/image-27-1.jpg"
                onError={(e) => {
                  e.currentTarget.src = "https://i.ibb.co/NgyT4C3Z/image-27-1.jpg";
                }}
                alt="Marineto Avatar"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-110"
              />
            </div>
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#10B981] border-2 border-white dark:border-[#0B132B] rounded-full animate-pulse" />
          </div>
          <div>
            <h3 className={`font-display text-sm font-semibold flex items-center gap-1.5 ${styles.headerTitle}`}>
              Marineto 2.6 <Sparkles size={13} className="text-blue-500 animate-spin" />
            </h3>
            <p className={`font-body text-[10px] ${styles.headerSubtitle}`}>
              Assistente Virtual de Texto
            </p>
          </div>
        </div>

        {/* Action Controls (Theme, Toggle Book Frame) */}
        <div className="flex items-center gap-2">
          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className={`p-2 rounded-lg border transition-colors cursor-pointer flex items-center justify-center ${styles.toggleBtn}`}
            title={theme === "dark" ? "Ativar Modo Claro" : "Ativar Modo Escuro"}
            id="theme-toggle-btn"
          >
            {theme === "dark" ? <Sun size={15} className="text-yellow-400" /> : <Moon size={15} className="text-blue-600" />}
          </button>

          <button
            onClick={() => setShowBookImage(!showBookImage)}
            className={`p-2 rounded-lg border text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${styles.toggleBtn}`}
            title="Toggle Foto Livro"
            id="book-toggle-btn"
          >
            {showBookImage ? "Ocultar Foto" : "Ver Foto"}
          </button>
        </div>
      </div>

      {/* Book Image Format of Marineto */}
      {showBookImage && (
        <div className={`relative overflow-hidden border-2 rounded-2xl p-4 shadow-xl flex flex-col items-center justify-center text-center fade-up group ${styles.bookBg}`} id="marineto-book-portrait">
          <button 
            onClick={() => setShowBookImage(false)}
            className={`absolute top-2.5 right-3 text-xs font-semibold hover:opacity-80 cursor-pointer ${theme === "dark" ? "text-[#94A3B8]" : "text-slate-400"}`}
          >
            ✕
          </button>
          
          <div className={`relative w-full max-w-[170px] aspect-[3/4] rounded-xl border-4 overflow-hidden shadow-xl mb-2 group-hover:border-blue-500 transition-colors ${styles.bookFrame}`}>
            <img
              src="https://i.ibb.co/NgyT4C3Z/image-27-1.jpg"
              onError={(e) => {
                e.currentTarget.src = "https://i.ibb.co/NgyT4C3Z/image-27-1.jpg";
              }}
              alt="Marineto Book Format"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover select-none scale-100 group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-2 text-center">
              <p className="font-display text-[9px] font-bold text-white tracking-wider uppercase">MARINETO 2.6</p>
            </div>
          </div>
          
          <p className={`font-mono text-[9.5px] uppercase tracking-widest font-bold ${styles.bookLabel}`}>⚡ MARINETO 2.6 (TEXT ENGINE)</p>
        </div>
      )}

      {/* Conversations log */}
      <div className={`flex-1 overflow-y-auto p-4 rounded-2xl border space-y-3 min-h-[150px] ${styles.chatArea}`} id="marineto-messages-log">
        {messages.map((msg) => {
          const isMarineto = msg.sender === "marineto";
          return (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-[85%] ${
                isMarineto ? "self-start" : "self-end ml-auto flex-row-reverse"
              }`}
            >
              {/* Avatar circle */}
              <div className="shrink-0">
                <div
                  className={`w-8 h-8 rounded-full border overflow-hidden flex items-center justify-center text-sm ${
                    isMarineto ? styles.avatarMarineto : styles.avatarUser
                  }`}
                >
                  {isMarineto ? (
                    <img
                      src="https://i.ibb.co/NgyT4C3Z/image-27-1.jpg"
                      onError={(e) => {
                        e.currentTarget.src = "https://i.ibb.co/NgyT4C3Z/image-27-1.jpg";
                      }}
                      alt="Marineto"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    currentEmployee?.emoji || "👤"
                  )}
                </div>
              </div>

              {/* Message Bubble */}
              <div
                className={`rounded-2xl p-3 shadow-sm border ${
                  isMarineto ? styles.bubbleMarineto : styles.bubbleUser
                }`}
              >
                <div className="font-body text-xs whitespace-pre-line leading-relaxed">
                  {msg.text.replace(/\[PLAY_MUSIC:[^\]]+\]/g, "")}
                  
                  {msg.text.includes("[PLAY_MUSIC:") && (
                    <div className={`mt-2 flex items-center gap-1.5 text-[11px] rounded-lg p-2 border ${
                      theme === "dark" 
                        ? "text-blue-400 bg-blue-950/40 border-blue-800/30" 
                        : "text-blue-700 bg-blue-50 border-blue-200"
                    }`}>
                      <Music size={12} className="animate-bounce shrink-0" />
                      <span>Tocando música solicitada...</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex gap-3 max-w-[80%] self-start">
            <div className="shrink-0">
              <div className={`w-8 h-8 rounded-full border overflow-hidden flex items-center justify-center ${styles.avatarMarineto}`}>
                <img
                  src="https://i.ibb.co/NgyT4C3Z/image-27-1.jpg"
                  onError={(e) => {
                    e.currentTarget.src = "https://i.ibb.co/NgyT4C3Z/image-27-1.jpg";
                  }}
                  alt="Marineto"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className={`rounded-2xl p-3 border flex items-center gap-2 ${styles.loadingBubble}`}>
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:100ms]" />
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:250ms]" />
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:400ms]" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Prompt chips grid for fast answers right at the fingertips */}
      <div className={`space-y-1 p-2 rounded-xl border ${styles.chipsBox}`} id="marineto-quick-queries">
        <div className="flex items-center gap-1 px-1.5 mb-1.5">
          <Sparkles size={11} className="text-yellow-500 shrink-0" />
          <span className={`font-mono text-[9px] uppercase tracking-wider font-bold ${styles.chipsLabel}`}>
            Dúvidas Frequentes (Toque para perguntar):
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-[110px] overflow-y-auto pr-1">
          {QUICK_QUESTIONS.map((item, idx) => (
            <button
              key={idx}
              onClick={() => handleSubmitMessage(item.query)}
              disabled={isLoading}
              className={`text-left px-2.5 py-1.5 rounded-lg border text-[10.5px] font-semibold transition-all cursor-pointer disabled:opacity-40 flex items-center gap-1 ${styles.chipBtn}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Input bar */}
      <div className={`flex gap-2 rounded-xl border px-3 py-2.5 items-center ${styles.inputBox}`} id="marineto-input-form">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmitMessage(query)}
          placeholder="Pergunte sobre horário, banco de horas, regras..."
          disabled={isLoading}
          className={`flex-1 font-body text-xs bg-transparent outline-none disabled:opacity-50 ${styles.inputText}`}
        />
        <button
          onClick={() => handleSubmitMessage(query)}
          disabled={!query.trim() || isLoading}
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${styles.inputSendBtn}`}
        >
          <Send size={15} />
        </button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------
MARITIME MUSIC PLAYER COMPONENT (YouTube Mini Player Integration)
--------------------------------------------------------- */
interface MusicPlayerProps {
  songName: string;
  onClose: () => void;
}

export function MaritimeMusicPlayer({ songName, onClose }: MusicPlayerProps) {
  const [isMinimized, setIsMinimized] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    return (localStorage.getItem("marineto-theme") === "light") ? "light" : "dark";
  });

  // Listen to theme change events from the Marineto Chat toggle
  useEffect(() => {
    const handleThemeChange = () => {
      const saved = localStorage.getItem("marineto-theme");
      setTheme((saved === "light" || saved === "dark") ? saved : "dark");
    };
    window.addEventListener("marineto-theme-changed", handleThemeChange);
    return () => window.removeEventListener("marineto-theme-changed", handleThemeChange);
  }, []);

  // Auto-open YouTube search on mount
  useEffect(() => {
    if (songName) {
      try {
        window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(songName)}`, "_blank");
      } catch (e) {
        console.warn("Pop-up blocked by browser settings.", e);
      }
    }
  }, [songName]);

  const handleOpenYouTube = () => {
    window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(songName)}`, "_blank");
  };

  const bgStyle = theme === "dark" 
    ? "bg-[#0B132B] border-blue-500 text-white" 
    : "bg-white border-blue-500 text-slate-800 shadow-2xl";

  const textHeaderStyle = theme === "dark" ? "text-blue-400" : "text-blue-600";
  const songTitleStyle = theme === "dark" ? "text-white" : "text-slate-800";
  const btnStyle = theme === "dark" ? "bg-[#1C2541] text-[#94A3B8] hover:text-white" : "bg-slate-100 text-slate-600 hover:text-slate-900";

  return (
    <div className={`fixed bottom-18 right-4 z-40 border-2 rounded-2xl shadow-2xl transition-all duration-300 flex flex-col overflow-hidden ${
      isMinimized ? "w-72 p-3.5" : "w-80 sm:w-[350px] p-4"
    } ${bgStyle}`} id="maritime-music-player">
      {/* Top Bar / Header of Player */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-lg animate-spin [animation-duration:8s]">🎵</span>
          <div className="min-w-0">
            <p className={`font-mono text-[9px] uppercase tracking-widest font-bold ${textHeaderStyle}`}>Marineto Player</p>
            <p className={`font-display text-xs font-bold truncate max-w-[150px] sm:max-w-[190px] ${songTitleStyle}`} title={songName}>{songName}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className={`px-2 py-1 rounded text-[9px] font-bold cursor-pointer transition-colors ${btnStyle}`}
            title={isMinimized ? "Expandir Player" : "Minimizar Player"}
          >
            {isMinimized ? "🔍 Ver Vídeo" : "➖ Ocultar"}
          </button>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-red-500 p-1 font-bold text-xs cursor-pointer transition-colors"
            title="Fechar Player"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Embedded YouTube Player */}
      {!isMinimized && (
        <div className="space-y-3">
          <div className="w-full aspect-video rounded-xl overflow-hidden border border-blue-500/20 bg-black relative shadow-inner">
            <iframe
              width="100%"
              height="100%"
              src={`https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(songName)}&autoplay=1`}
              title="Marine Shop Player"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full"
            />
          </div>

          <button
            onClick={handleOpenYouTube}
            className="w-full py-2 bg-red-600 hover:bg-red-500 text-white font-display text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-red-600/10"
          >
            🎬 Abrir Pesquisa no YouTube
          </button>
        </div>
      )}

      {isMinimized && (
        <div className="space-y-2 text-center">
          <p className="font-body text-[10px] text-blue-500 italic">
            Pesquisando e tocando no YouTube... 🌊
          </p>
          <button
            onClick={handleOpenYouTube}
            className="text-[10px] text-red-500 hover:text-red-400 hover:underline cursor-pointer"
          >
            Abrir busca no YouTube
          </button>
        </div>
      )}
    </div>
  );
}
