import React, { useState, useEffect, useCallback } from "react";
import { 
  Clock, LogIn, LogOut, Utensils, Smartphone, Users, Search, 
  Plus, Trash2, AlertTriangle, Wallet, ListOrdered, Loader2, 
  RotateCcw, Megaphone, ShieldAlert, Award, Star, MessageSquare, 
  HelpCircle, Layers, Settings, BrainCircuit, Music, Play, User
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

import { 
  Employee, Punch, Settings as SettingsType, Announcement, 
  TaskItem, ChatMessage, DepartmentRank, DBState, FAQItem, 
  ADMIN_CREDENTIALS, ADMIN_CREDENTIALS as AdminList, 
  DEFAULT_EMPLOYEES, DEFAULT_SETTINGS, ACHIEVEMENTS_LIST
} from "./types";

import MarinetoVoice, { MaritimeMusicPlayer } from "./components/MarinetoVoice";
import Announcements from "./components/Announcements";
import Tasks from "./components/Tasks";
import Gamification from "./components/Gamification";
import ChatRoom from "./components/ChatRoom";
import FAQ from "./components/FAQ";
import AdminPanel from "./components/AdminPanel";
import UserProfile from "./components/UserProfile";

/* ---------------------------------------------------------
PALETTE / COLOR TOKENS
--------------------------------------------------------- */
const C = {
  bg: "#020306",         // Sleek pure charcoal-black background (True Dark)
  bgPanel: "rgba(10, 12, 22, 0.85)",    // Deep iOS translucent glass panel (charcoal acrylic look)
  bgPanelAlt: "rgba(18, 20, 30, 0.92)", // Slightly lighter deep translucent secondary card
  paper: "#FFFFFF",      // Main text white
  paperAlt: "#8E8E93",   // iOS Standard Label gray
  ink: "#020306",        
  inkSoft: "#3A3A3C",    // iOS System Gray 4
  brass: "#0A84FF",      // iOS System Blue (vibrant blue)
  brassDark: "#0066CC",  
  sage: "#30D158",       // iOS System Green (vibrant green)
  sageDark: "#24A148",   
  rust: "#FF453A",       // iOS System Red
  amber: "#FF9F0A",      // iOS System Orange
  steel: "#8E8E93",      // iOS System Gray
  steelLight: "#AEAEB2", 
  cream: "#1C1C1E",      // Darkened iOS secondary system background
  line: "rgba(255, 255, 255, 0.04)", // Fine iOS hairline separator
};

const PUNCH_META = {
  in: { label: "Entrada", icon: LogIn },
  out: { label: "Saída", icon: LogOut },
  lunch_start: { label: "Início do almoço", icon: Utensils },
  lunch_end: { label: "Retorno do almoço", icon: Utensils },
  break_start: { label: "Início da pausa (celular)", icon: Smartphone },
  break_end: { label: "Retorno da pausa", icon: Smartphone },
};

const STATUS_META = {
  nao_iniciado: { label: "Ainda não bateu ponto", color: C.steel },
  trabalhando: { label: "Trabalhando", color: C.sage },
  almoco: { label: "Almoçando", color: C.brass },
  pausa: { label: "Pausa · celular", color: C.amber },
  encerrado: { label: "Expediente encerrado", color: C.steel },
};

function normalizeEmployees(value: unknown): Employee[] {
  const receivedEmployees = Array.isArray(value)
    ? value.filter((employee): employee is Employee => Boolean(employee?.id && employee?.name))
    : [];
  const receivedById = new Map(receivedEmployees.map((employee) => [employee.id, employee]));
  const defaultIds = new Set(DEFAULT_EMPLOYEES.map((employee) => employee.id));

  const defaultEmployees = DEFAULT_EMPLOYEES.map((employee) => {
    const receivedEmployee = receivedById.get(employee.id);
    return {
      ...employee,
      ...receivedEmployee,
      emoji: receivedEmployee?.emoji?.trim() || employee.emoji,
    };
  });

  const customEmployees = receivedEmployees
    .filter((employee) => !defaultIds.has(employee.id))
    .map((employee) => ({
      ...employee,
      emoji: employee.emoji?.trim() || "👤",
    }));

  return [...defaultEmployees, ...customEmployees];
}

/* ---------------------------------------------------------
SMALL PRIMITIVE HELPERS
--------------------------------------------------------- */
function dateKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function fmtClock(d: Date) {
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
function fmtHM(d: Date) {
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}
function fmtDatePretty(d: Date) {
  return d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
}
function minutesToHM(mins: number, showSign?: boolean) {
  const sign = mins < -0.5 ? "-" : showSign && mins > 0.5 ? "+" : "";
  const abs = Math.abs(Math.round(mins));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}h${String(m).padStart(2, "0")}`;
}

function StatusPill({ statusKey }: { statusKey: keyof typeof STATUS_META }) {
  const meta = STATUS_META[statusKey];
  return (
    <span
      className="inline-flex items-center gap-1.5 font-body text-[10px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap"
      style={{ background: `${meta.color}22`, color: meta.color, border: `1px solid ${meta.color}55` }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: meta.color }} />
      {meta.label}
    </span>
  );
}

export default function App() {
  // Navigation & Screen phases
  const [showSplash, setShowSplash] = useState(true);
  const [loading, setLoading] = useState(true);
  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminName, setAdminName] = useState("");
  const [tab, setTab] = useState<"ponto" | "timeline" | "tarefas" | "marineto" | "comunidade" | "conquistas" | "admin" | "perfil">("ponto");

  // Authentication states
  const [authRole, setAuthRole] = useState<"admin" | "employee" | null>(null);
  const [adminUser, setAdminUser] = useState<string>("Robert");
  const [adminPassword, setAdminPassword] = useState("");
  const [searchEmployeeQuery, setSearchEmployeeQuery] = useState("");

  // DB Sync states
  const [employees, setEmployees] = useState<Employee[]>(() => normalizeEmployees(DEFAULT_EMPLOYEES));
  const [punches, setPunches] = useState<Punch[]>([]);
  const [settings, setSettings] = useState<SettingsType | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [departmentRanks, setDepartmentRanks] = useState<DepartmentRank[]>([]);
  const [brainFacts, setBrainFacts] = useState<any[]>([]);
  const [companyRankings, setCompanyRankings] = useState<any>(null);
  const [provocations, setProvocations] = useState<any[]>([]);
  const [rankNotifications, setRankNotifications] = useState<any[]>([]);

  // Local helper states
  const [now, setNow] = useState(new Date());
  const [selectedPunchId, setSelectedPunchId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [playingSong, setPlayingSong] = useState<string | null>(null);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  
  // Modo Empresa / Kiosk States
  const [isKioskMode, setIsKioskMode] = useState(false);
  const [kioskSelectedEmployee, setKioskSelectedEmployee] = useState<Employee | null>(null);
  const [kioskPunchSuccess, setKioskPunchSuccess] = useState<string | null>(null);
  const [isKioskMarinetoActive, setIsKioskMarinetoActive] = useState(false);
  const [showKioskExitModal, setShowKioskExitModal] = useState(false);
  const [kioskExitPasswordInput, setKioskExitPasswordInput] = useState("");

  // Password & Verification States
  const [loginEmployeeToVerify, setLoginEmployeeToVerify] = useState<Employee | null>(null);
  const [employeePasswordInput, setEmployeePasswordInput] = useState("");
  const [employeeNewPasswordInput, setEmployeeNewPasswordInput] = useState("");
  const [employeeNewPasswordConfirm, setEmployeeNewPasswordConfirm] = useState("");
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);

  // Splash timeout
  useEffect(() => {
    const t = setTimeout(() => {
      setShowSplash(false);
    }, 1800);
    return () => clearTimeout(t);
  }, []);

  // Mobile virtual keyboard detection to prevent bottom tabs and layout bugs
  useEffect(() => {
    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) {
        setIsKeyboardOpen(true);
      }
    };

    const handleFocusOut = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) {
        setIsKeyboardOpen(false);
      }
    };

    const initialHeight = window.innerHeight;
    const handleResize = () => {
      if (window.innerHeight < initialHeight - 140) {
        setIsKeyboardOpen(true);
      } else if (window.innerHeight >= initialHeight - 50) {
        setIsKeyboardOpen(false);
      }
    };

    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("focusout", handleFocusOut);
    window.addEventListener("resize", handleResize);

    return () => {
      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("focusout", handleFocusOut);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Sync state from server on startup
  const fetchState = async () => {
    try {
      const res = await fetch("/api/state");
      if (res.ok) {
        const data: any = await res.json();
        setEmployees(normalizeEmployees(data.employees));
        setPunches(data.punches);
        setSettings(data.settings);
        setAnnouncements(data.announcements);
        setTasks(data.tasks);
        setChatMessages(data.chatMessages);
        setDepartmentRanks(data.departmentRanks);
        setBrainFacts(data.brainFacts);
        setCompanyRankings(data.companyRankings);
        setProvocations(data.provocations || []);
        setRankNotifications(data.rankNotifications || []);
      }
    } catch (err) {
      console.error("Error fetching state:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
    const interval = setInterval(() => {
      fetchState();
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Update live clock
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  /* ---------------------------------------------------------
  PUNCH CARD CALCULATIONS
  --------------------------------------------------------- */
  const todayKey = dateKey(now);
  const selectedEmpIdForPunches = currentEmployee?.id || "";

  const dayPunches = punches
    .filter((p) => p.employeeId === selectedEmpIdForPunches && dateKey(new Date(p.ts)) === todayKey)
    .sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime());

  const status = computeStatus(dayPunches);

  function computeStatus(dayPunchesList: Punch[]) {
    if (dayPunchesList.length === 0) return "nao_iniciado";
    const last = dayPunchesList[dayPunchesList.length - 1].type;
    if (last === "in" || last === "lunch_end" || last === "break_end") return "trabalhando";
    if (last === "lunch_start") return "almoco";
    if (last === "break_start") return "pausa";
    if (last === "out") return "encerrado";
    return "nao_iniciado";
  }

  function allowedActions(dayPunchesList: Punch[]) {
    const st = computeStatus(dayPunchesList);
    const usedLunch = dayPunchesList.some((p) => p.type === "lunch_start");
    if (st === "nao_iniciado") return ["in"];
    if (st === "trabalhando") {
      return usedLunch ? ["break_start", "out"] : ["lunch_start", "break_start", "out"];
    }
    if (st === "almoco") return ["lunch_end"];
    if (st === "pausa") return ["break_end"];
    return [];
  }

  const actions = allowedActions(dayPunches);

  const summary = computeDaySummary(dayPunches, now);

  function computeDaySummary(dayPunchesList: Punch[], currentTime: Date) {
    if (dayPunchesList.length === 0) {
      return { workedMinutes: 0, lunchMinutes: 0, breakMinutes: 0, entrada: null, saida: null };
    }
    const entradaPunch = dayPunchesList.find((p) => p.type === "in");
    const saidaPunch = [...dayPunchesList].reverse().find((p) => p.type === "out");
    const entrada = entradaPunch ? new Date(entradaPunch.ts) : null;
    const saida = saidaPunch ? new Date(saidaPunch.ts) : null;
    const endForCalc = saida || currentTime;

    let lunchMinutes = 0, breakMinutes = 0;
    let pendingLunch: Date | null = null;
    let pendingBreak: Date | null = null;

    for (const p of dayPunchesList) {
      const t = new Date(p.ts);
      if (p.type === "lunch_start") pendingLunch = t;
      else if (p.type === "lunch_end" && pendingLunch) {
        lunchMinutes += (t.getTime() - pendingLunch.getTime()) / 60000;
        pendingLunch = null;
      } else if (p.type === "break_start") pendingBreak = t;
      else if (p.type === "break_end" && pendingBreak) {
        breakMinutes += (t.getTime() - pendingBreak.getTime()) / 60000;
        pendingBreak = null;
      }
    }

    if (pendingLunch) {
      lunchMinutes += (currentTime.getTime() - pendingLunch.getTime()) / 60000;
    }
    if (pendingBreak) {
      breakMinutes += (currentTime.getTime() - pendingBreak.getTime()) / 60000;
    }

    const gross = entrada ? (endForCalc.getTime() - entrada.getTime()) / 60000 : 0;
    const workedMinutes = Math.max(0, gross - lunchMinutes - breakMinutes);
    return { workedMinutes, lunchMinutes, breakMinutes, entrada, saida };
  }

  const getStandardMinutes = (empId: string) => {
    return settings?.overrides?.[empId]?.standardMinutes ?? settings?.defaultStandardMinutes ?? 360;
  };

  const getExpectedStart = (empId: string) => {
    return settings?.overrides?.[empId]?.startTime ?? settings?.defaultStartTime ?? "08:00";
  };

  const computeAtraso = (entrada: Date | null, expectedStartStr: string) => {
    if (!entrada) return 0;
    const [h, m] = expectedStartStr.split(":").map(Number);
    const expected = new Date(entrada);
    expected.setHours(h, m, 0, 0);
    return Math.max(0, Math.round((entrada.getTime() - expected.getTime()) / 60000));
  };

  const std = currentEmployee ? getStandardMinutes(currentEmployee.id) : 360;
  const saldoParcial = summary.workedMinutes - std;

  // Countdown timer for break limit (cellular limit of 3 minutes / 180s)
  const breakStart = [...dayPunches].reverse().find((p) => p.type === "break_start");
  let breakSeconds = 0;
  if (status === "pausa" && breakStart) {
    breakSeconds = Math.floor((now.getTime() - new Date(breakStart.ts).getTime()) / 1000);
  }
  const breakRemaining = 180 - breakSeconds;

  /* ---------------------------------------------------------
  TIMELINE EVENTS FOR SELECTED DAY
  --------------------------------------------------------- */
  const [timelineDate, setTimelineDate] = useState(dateKey(now));
  const timelineEvents = punches
    .filter((p) => dateKey(new Date(p.ts)) === timelineDate)
    .sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime());

  /* ---------------------------------------------------------
  CUMULATIVE METRICS (Banco de Horas)
  --------------------------------------------------------- */
  const computeSaldoAcumulado = (empId: string) => {
    const mine = punches.filter((p) => p.employeeId === empId);
    const byDate: Record<string, Punch[]> = {};
    for (const p of mine) {
      const k = dateKey(new Date(p.ts));
      if (!byDate[k]) byDate[k] = [];
      byDate[k].push(p);
    }
    const stdMinutes = getStandardMinutes(empId);
    let total = 0;
    for (const k of Object.keys(byDate)) {
      const dp = byDate[k].sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime());
      const { workedMinutes } = computeDaySummary(dp, now);
      total += workedMinutes - stdMinutes;
    }
    return total;
  };

  const countFaltasMes = (empId: string) => {
    const mine = new Set(
      punches
        .filter((p) => p.employeeId === empId && p.type === "in")
        .map((p) => dateKey(new Date(p.ts)))
    );
    const y = now.getFullYear();
    const m = now.getMonth();
    const lastDay = now.getDate();
    let faltas = 0;
    for (let d = 1; d <= lastDay; d++) {
      const dt = new Date(y, m, d);
      const dow = dt.getDay();
      if (dow === 0 || dow === 6) continue; // ignore weekends
      const k = dateKey(dt);
      if (!mine.has(k)) faltas += 1;
    }
    return faltas;
  };

  const monthAtrasoMinutes = (empId: string) => {
    const mine = punches.filter(
      (p) =>
        p.employeeId === empId &&
        p.type === "in" &&
        new Date(p.ts).getFullYear() === now.getFullYear() &&
        new Date(p.ts).getMonth() === now.getMonth()
    );
    const expected = getExpectedStart(empId);
    let total = 0;
    for (const p of mine) {
      total += computeAtraso(new Date(p.ts), expected);
    }
    return total;
  };

  /* ---------------------------------------------------------
  MUTATION PROCEDURES (Interacts with node Backend)
  --------------------------------------------------------- */
  const handlePunch = async (employeeId: string, punchType: string) => {
    setSaving(true);
    try {
      const res = await fetch("/api/punches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId, type: punchType }),
      });
      if (res.ok) {
        await fetchState(); // reload updated state
      } else {
        alert("Não deu pra registrar o ponto. Tente novamente.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handlePublishAnnouncement = async (title: string, content: string, author: string) => {
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, author }),
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddTask = async (text: string, category: TaskItem["category"]) => {
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, category }),
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleTask = async (id: string, completed?: boolean) => {
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, completed }),
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteTask = async (id: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSendMessage = async (text: string, fileUrl?: string, fileName?: string, channelId?: string) => {
    try {
      const payload = {
        employeeId: currentEmployee ? currentEmployee.id : "admin",
        name: currentEmployee ? currentEmployee.name : adminName,
        emoji: currentEmployee ? currentEmployee.emoji : "👑",
        text,
        fileUrl,
        fileName,
        channelId: channelId || "geral",
      };
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteMessage = async (id: string) => {
    try {
      const res = await fetch(`/api/chat/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddBrainFact = async (content: string) => {
    try {
      const res = await fetch("/api/brain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteBrainFact = async (id: string) => {
    try {
      const res = await fetch(`/api/brain/${id}`, { method: "DELETE" });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateOrUpdateEmployee = async (empData: Partial<Employee>) => {
    try {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(empData),
      });
      if (res.ok) {
        await fetchState();
        const updated = await res.json();
        if (currentEmployee && empData.id === currentEmployee.id) {
          const fresh = updated.find((e: Employee) => e.id === currentEmployee.id);
          if (fresh) setCurrentEmployee(fresh);
        }
      }
    } catch (err) {
      console.error("Error creating/updating employee:", err);
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    try {
      const res = await fetch(`/api/employees/${id}`, { method: "DELETE" });
      if (res.ok) {
        await fetchState();
        if (currentEmployee?.id === id) {
          setCurrentEmployee(null);
        }
      }
    } catch (err) {
      console.error("Error deleting employee:", err);
    }
  };

  const handleUpdatePunch = async (id: string, ts: string, type?: string) => {
    try {
      const res = await fetch(`/api/punches/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ts, type })
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (err) {
      console.error("Error updating punch:", err);
    }
  };

  const handleDeletePunch = async (id: string) => {
    try {
      const res = await fetch(`/api/punches/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (err) {
      console.error("Error deleting punch:", err);
    }
  };

  const handleAddManualPunch = async (employeeId: string, type: string, ts: string) => {
    try {
      const res = await fetch("/api/punches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId, type, ts })
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (err) {
      console.error("Error adding manual punch:", err);
    }
  };

  const handleUpdateRankScore = async (name: string, score: number) => {
    try {
      const res = await fetch("/api/ranks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, score }),
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateSettings = async (patch: Partial<SettingsType>) => {
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateCompanyRankings = async (rankings: any) => {
    try {
      const res = await fetch("/api/company-rankings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyRankings: rankings }),
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddProvocation = async (targetName: string, rankingType: string, msg: string, emoji: string) => {
    try {
      const res = await fetch("/api/provocations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: currentEmployee?.name || adminName || "Administrador",
          senderEmoji: currentEmployee?.emoji || "👤",
          targetName,
          rankingType,
          message: msg,
          emoji,
        }),
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateAvatar = async (avatarUrl: string) => {
    if (!currentEmployee) return;
    try {
      const res = await fetch("/api/employee/avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: currentEmployee.id,
          avatarUrl,
        }),
      });
      if (res.ok) {
        await fetchState();
        // Update current employee state locally too
        setCurrentEmployee(prev => prev ? { ...prev, avatarUrl } : null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleStartBankSession = async (employeeId: string) => {
    try {
      const res = await fetch("/api/employee/bank-session/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId }),
      });
      if (res.ok) {
        await fetchState();
        // Sync local currentEmployee state if it matches
        if (currentEmployee && currentEmployee.id === employeeId) {
          const s = await res.json();
          if (s.success && s.employee) {
            setCurrentEmployee(s.employee);
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleStopBankSession = async (employeeId: string) => {
    try {
      const res = await fetch("/api/employee/bank-session/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId }),
      });
      if (res.ok) {
        await fetchState();
        // Sync local currentEmployee state if it matches
        if (currentEmployee && currentEmployee.id === employeeId) {
          const s = await res.json();
          if (s.success && s.employee) {
            setCurrentEmployee(s.employee);
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Reset entire punch history (admin function)
  const handleResetHistory = async () => {
    if (confirm("ATENÇÃO: Deseja realmente excluir permanentemente todo o histórico de ponto de todos os funcionários?")) {
      try {
        const res = await fetch("/api/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ punches: [] }),
        });
        await fetchState();
        alert("Histórico de pontos totalmente zerado!");
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (authRole === "admin") {
      const creds = ADMIN_CREDENTIALS as any;
      if (creds[adminUser] === adminPassword) {
        setIsAdmin(true);
        setAdminName(adminUser);
        setCurrentEmployee(null);
        setTab("ponto");
      } else {
        alert("Senha incorreta do Administrador.");
      }
    }
  };

  const handleLogout = () => {
    setCurrentEmployee(null);
    setIsAdmin(false);
    setAdminName("");
    setAuthRole(null);
    setAdminPassword("");
  };

  /* ---------------------------------------------------------
  DASHBOARD KPIS & STATS FOR CURRENT VIEW
  --------------------------------------------------------- */
  const workingRightNow = employees.filter((e) => {
    const pToday = punches.filter((p) => p.employeeId === e.id && dateKey(new Date(p.ts)) === todayKey);
    return computeStatus(pToday) === "trabalhando";
  }).length;

  const onBreakRightNow = employees.filter((e) => {
    const pToday = punches.filter((p) => p.employeeId === e.id && dateKey(new Date(p.ts)) === todayKey);
    const st = computeStatus(pToday);
    return st === "almoco" || st === "pausa";
  }).length;

  const filteredEmployeesList = employees.filter((e) =>
    e.name.toLowerCase().includes(searchEmployeeQuery.toLowerCase())
  );

  const ACTION_BTN = {
    in: { label: "Bater Entrada", tone: C.sage, color: "#161D19" },
    out: { label: "Bater Saída", tone: C.rust, color: "#F1ECDD" },
    lunch_start: { label: "Ir para o Almoço", tone: C.brass, color: "#251F14" },
    lunch_end: { label: "Voltar do Almoço", tone: C.sage, color: "#161D19" },
    break_start: { label: "Pausa · Celular", tone: C.amber, color: "#251F14" },
    break_end: { label: "Voltar da Pausa", tone: C.sage, color: "#161D19" },
  };

  /* ---------------------------------------------------------
  1. SPLASH SCREEN STAGE
  --------------------------------------------------------- */
  if (showSplash) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#020306] p-6 text-center select-none overflow-hidden relative font-body">
        {/* Apple-style smooth, deep ambient backlight */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-blue-500/10 rounded-full blur-[120px]" />
        
        <div className="relative z-10 flex flex-col items-center max-w-sm w-full space-y-8">
          {/* Circular Frame with clean, thin, premium glowing ring and floating animation */}
          <div className="relative">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ 
                scale: 1, 
                opacity: 1,
                y: [0, -6, 0]
              }}
              transition={{ 
                scale: { duration: 1, ease: [0.16, 1, 0.3, 1] },
                opacity: { duration: 1, ease: [0.16, 1, 0.3, 1] },
                y: { duration: 3, repeat: Infinity, ease: "easeInOut" }
              }}
              className="relative w-32 h-32 rounded-full p-[1px] bg-gradient-to-b from-blue-500/40 via-transparent to-white/10 shadow-[0_12px_40px_-12px_rgba(10,132,255,0.15)] flex items-center justify-center overflow-hidden"
            >
              <div className="absolute inset-0 bg-[#0A0C16] rounded-full" />
              <div className="w-full h-full rounded-full overflow-hidden p-1 relative z-10">
                <img
                  src="https://i.ibb.co/NgyT4C3Z/image-27-1.jpg"
                  onError={(e) => {
                    e.currentTarget.src = "https://i.ibb.co/NgyT4C3Z/image-27-1.jpg";
                  }}
                  alt="Marineto Logo"
                  className="w-full h-full object-cover rounded-full scale-105"
                />
              </div>
            </motion.div>
          </div>

          {/* Elegant Typography and Headings */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-1.5"
          >
            <span className="text-[9px] font-bold text-blue-500 font-mono tracking-[0.2em] uppercase block">MARINE SHOP</span>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
              Ponto Inteligente
            </h1>
            <p className="font-body text-[11px] text-[#8E8E93] max-w-[240px] mx-auto leading-relaxed">
              Sistemas de Controle & Assistente Marineto IA 🦈
            </p>
          </motion.div>

          {/* Clean, high-fidelity iOS Loader */}
          <div className="flex flex-col items-center pt-4 space-y-3">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
              className="w-5 h-5 rounded-full border-2 border-white/10 border-t-blue-500"
            />
            <span className="text-[10px] font-mono tracking-widest text-[#8E8E93] uppercase opacity-60">
              Sincronizando...
            </span>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------
  2. KIOSK MODE (MODO EMPRESA) STAGE
  --------------------------------------------------------- */
  if (isKioskMode) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#020306] p-4 relative z-0 overflow-hidden text-white select-none font-body">
        {/* Immersive radial gradient ambient background */}
        <div className="absolute inset-0 opacity-10 pointer-events-none z-[-1]" style={{ backgroundImage: "radial-gradient(circle at 50% 30%, #0A84FF 0%, transparent 80%)" }} />

        <div className="w-full max-w-4xl bg-[#08090E]/95 border border-white/[0.04] rounded-3xl p-6 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] relative overflow-hidden flex flex-col h-[90vh]">
          {/* Top highlight bar */}
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#0A84FF] to-transparent" />

          {/* Kiosk Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-white/[0.04] mb-4 gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-[#0066CC] flex items-center justify-center text-white font-bold text-lg shadow-md">
                🏢
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight uppercase">Modo Empresa</h1>
                <p className="text-[10px] text-blue-500 font-mono tracking-widest uppercase">PONTO COLETIVO COLETOR</p>
              </div>
            </div>

            {/* Live Clock, Marineto and Exit */}
            <div className="flex items-center justify-between sm:justify-end gap-3.5">
              <div className="text-right">
                <p className="font-mono text-lg font-bold text-blue-500">{fmtClock(now)}</p>
                <p className="text-[8px] text-[#8E8E93] uppercase tracking-wide">{fmtDatePretty(now)}</p>
              </div>

              {/* Botão Perguntar ao Marineto */}
              <button
                onClick={() => setIsKioskMarinetoActive(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-[10px] font-bold text-white transition-all cursor-pointer shadow active:scale-95"
              >
                <BrainCircuit size={13} />
                <span>Marineto IA</span>
              </button>

              <button
                onClick={() => {
                  setIsKioskMode(false);
                  setAuthRole(null);
                }}
                className="px-4 py-2 rounded-xl border border-red-500/20 text-red-400 hover:bg-red-500/10 text-xs font-bold tracking-wide transition-all cursor-pointer active:scale-95"
              >
                Sair
              </button>
            </div>
          </div>

          {/* Quick instructions */}
          <div className="text-center py-2.5 bg-white/[0.02] rounded-xl border border-white/[0.04] mb-4 text-xs text-[#CBD5E1]">
            👉 Toque no seu nome, escolha a ação desejada de ponto e confirme. Rápido e fácil!
          </div>

          {/* Search Box */}
          <div className="flex items-center gap-2 rounded-xl px-4 py-2.5 bg-black/40 border border-white/[0.04] mb-4 shadow-inner">
            <Search size={16} className="text-[#64748B]" />
            <input
              type="text"
              value={searchEmployeeQuery}
              onChange={(e) => setSearchEmployeeQuery(e.target.value)}
              placeholder="Buscar colaborador..."
              className="font-body text-sm bg-transparent outline-none w-full text-white placeholder-[#64748B]"
            />
          </div>

          {/* Grid of Employees */}
          <div className="flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filteredEmployeesList.map((emp) => {
                const pToday = punches.filter((p) => p.employeeId === emp.id && dateKey(new Date(p.ts)) === todayKey);
                const currentStatus = computeStatus(pToday);
                const statusMeta = STATUS_META[currentStatus as keyof typeof STATUS_META];

                const bankElapsed = (() => {
                  if (!emp.bankSessionActive || !emp.bankSessionStartTime) return null;
                  const diffMs = now.getTime() - new Date(emp.bankSessionStartTime).getTime();
                  if (diffMs <= 0) return "00:00:00";
                  const hours = Math.floor(diffMs / 3600000);
                  const minutes = Math.floor((diffMs % 3600000) / 60000);
                  const seconds = Math.floor((diffMs % 60000) / 1000);
                  const pad = (n: number) => String(n).padStart(2, '0');
                  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
                })();

                return (
                  <button
                    key={emp.id}
                    onClick={() => setKioskSelectedEmployee(emp)}
                    className="flex flex-col items-center justify-between bg-[#1C2541] border border-[#1E293B] rounded-2xl p-4 hover:border-blue-500/60 active:scale-95 transition-all text-center h-36 relative overflow-hidden group cursor-pointer"
                  >
                    <div className="absolute top-2 right-2">
                      <span className="w-2.5 h-2.5 rounded-full inline-block animate-pulse" style={{ backgroundColor: statusMeta.color }} />
                    </div>

                    <span className="text-4xl my-1 group-hover:scale-110 transition-transform filter drop-shadow-md select-none">{emp.emoji}</span>
                    <div className="w-full">
                      <p className="font-display text-xs font-bold text-white truncate w-full px-1">{emp.name}</p>
                      <p className="font-body text-[9px] text-blue-400 font-medium uppercase mt-0.5 tracking-tight">Marine Shop</p>
                    </div>

                    {bankElapsed ? (
                      <div className="bg-amber-950/80 border border-amber-500/50 rounded-lg px-2 py-0.5 text-[8px] text-amber-300 font-mono flex items-center gap-1 animate-pulse mt-1.5 uppercase font-bold">
                        <span>⏱️ BH: {bankElapsed}</span>
                      </div>
                    ) : (
                      <span 
                        className="font-body text-[8px] font-bold px-2 py-0.5 rounded mt-1.5 uppercase"
                        style={{ backgroundColor: `${statusMeta.color}15`, color: statusMeta.color }}
                      >
                        {statusMeta.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal: Punch Registration Actions */}
        <AnimatePresence>
          {kioskSelectedEmployee && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="w-full max-w-md bg-[#08090E]/95 border border-white/[0.06] rounded-3xl p-6 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] relative overflow-hidden text-white"
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent" />
                
                {/* Close Button */}
                <button
                  onClick={() => setKioskSelectedEmployee(null)}
                  className="absolute top-4 right-4 text-sm font-bold text-[#64748B] hover:text-white cursor-pointer"
                >
                  ✕
                </button>

                <div className="text-center mb-6">
                  <span className="text-5xl mb-2 block filter drop-shadow-lg">{kioskSelectedEmployee.emoji}</span>
                  <h3 className="text-xl font-bold tracking-tight uppercase text-white">{kioskSelectedEmployee.name}</h3>
                  <p className="text-xs text-blue-400 font-bold uppercase tracking-wider mt-0.5">Colaborador · Marine Shop</p>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-6">
                  <button
                    onClick={async () => {
                      await handlePunch(kioskSelectedEmployee.id, "in");
                      setKioskPunchSuccess(`Entrada registrada com sucesso para ${kioskSelectedEmployee.name}!`);
                      setKioskSelectedEmployee(null);
                      setTimeout(() => setKioskPunchSuccess(null), 3000);
                    }}
                    className="h-14 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-bold text-xs flex flex-col items-center justify-center gap-1 transition-all active:scale-95 shadow-md cursor-pointer"
                  >
                    <span>📥 ENTRADA</span>
                  </button>

                  <button
                    onClick={async () => {
                      await handlePunch(kioskSelectedEmployee.id, "out");
                      setKioskPunchSuccess(`Saída registrada com sucesso para ${kioskSelectedEmployee.name}!`);
                      setKioskSelectedEmployee(null);
                      setTimeout(() => setKioskPunchSuccess(null), 3000);
                    }}
                    className="h-14 bg-red-600 hover:bg-red-500 text-white rounded-2xl font-bold text-xs flex flex-col items-center justify-center gap-1 transition-all active:scale-95 shadow-md cursor-pointer"
                  >
                    <span>📤 SAÍDA</span>
                  </button>

                  <button
                    onClick={async () => {
                      await handlePunch(kioskSelectedEmployee.id, "lunch_start");
                      setKioskPunchSuccess(`Almoço iniciado para ${kioskSelectedEmployee.name}!`);
                      setKioskSelectedEmployee(null);
                      setTimeout(() => setKioskPunchSuccess(null), 3000);
                    }}
                    className="h-14 bg-amber-600 hover:bg-amber-500 text-white rounded-2xl font-bold text-xs flex flex-col items-center justify-center gap-1 transition-all active:scale-95 shadow-md cursor-pointer"
                  >
                    <span>🍱 ALMOÇO INÍCIO</span>
                  </button>

                  <button
                    onClick={async () => {
                      await handlePunch(kioskSelectedEmployee.id, "lunch_end");
                      setKioskPunchSuccess(`Retorno do almoço registrado para ${kioskSelectedEmployee.name}!`);
                      setKioskSelectedEmployee(null);
                      setTimeout(() => setKioskPunchSuccess(null), 3000);
                    }}
                    className="h-14 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-bold text-xs flex flex-col items-center justify-center gap-1 transition-all active:scale-95 shadow-md cursor-pointer"
                  >
                    <span>🍔 ALMOÇO RETORNO</span>
                  </button>

                  <button
                    onClick={async () => {
                      await handlePunch(kioskSelectedEmployee.id, "break_start");
                      setKioskPunchSuccess(`Pausa iniciada para ${kioskSelectedEmployee.name}!`);
                      setKioskSelectedEmployee(null);
                      setTimeout(() => setKioskPunchSuccess(null), 3000);
                    }}
                    className="h-14 bg-[#1C2541] border border-[#1E293B] hover:bg-[#1E293B] text-white rounded-2xl font-semibold text-xs flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
                  >
                    <span>📱 PAUSA INÍCIO</span>
                  </button>

                  <button
                    onClick={async () => {
                      await handlePunch(kioskSelectedEmployee.id, "break_end");
                      setKioskPunchSuccess(`Retorno da pausa registrado para ${kioskSelectedEmployee.name}!`);
                      setKioskSelectedEmployee(null);
                      setTimeout(() => setKioskPunchSuccess(null), 3000);
                    }}
                    className="h-14 bg-[#1C2541] border border-[#1E293B] hover:bg-[#1E293B] text-white rounded-2xl font-semibold text-xs flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
                  >
                    <span>🔋 PAUSA RETORNO</span>
                  </button>
                </div>

                {/* Secure Banco de Horas Section in Kiosk Mode */}
                {(() => {
                  const elapsed = (() => {
                    if (!kioskSelectedEmployee.bankSessionActive || !kioskSelectedEmployee.bankSessionStartTime) return null;
                    const diffMs = now.getTime() - new Date(kioskSelectedEmployee.bankSessionStartTime).getTime();
                    if (diffMs <= 0) return "00:00:00";
                    const hours = Math.floor(diffMs / 3600000);
                    const minutes = Math.floor((diffMs % 3600000) / 60000);
                    const seconds = Math.floor((diffMs % 60000) / 1000);
                    const pad = (n: number) => String(n).padStart(2, '0');
                    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
                  })();

                  return (
                    <div className="p-4 rounded-2xl bg-[#090D1A] border border-blue-500/30 mb-6 space-y-3 text-left">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="block font-display text-[10px] uppercase tracking-wider text-amber-500 font-extrabold">
                            ⏱️ BANCO DE HORAS EXTRA
                          </span>
                          <span className="block text-[9px] text-[#94A3B8] leading-tight">Registre o expediente extra no Totem</span>
                        </div>
                        <div className="text-right">
                          <span className="block text-[8px] uppercase tracking-wider text-[#94A3B8]">Saldo Acumulado</span>
                          <span className="font-mono text-xs font-bold text-amber-400">
                            {kioskSelectedEmployee.bankSessionMinutes || 0} min
                          </span>
                        </div>
                      </div>

                      {kioskSelectedEmployee.bankSessionActive ? (
                        <div className="bg-emerald-950/40 border border-emerald-900/30 p-2.5 rounded-xl flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                            <div>
                              <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest block">Sessão em Andamento</span>
                              <span className="font-mono text-sm font-black text-white block mt-0.5">{elapsed || "00:00:00"}</span>
                            </div>
                          </div>
                          <button
                            onClick={async () => {
                              await handleStopBankSession(kioskSelectedEmployee.id);
                              setKioskPunchSuccess(`Sessão de Banco de Horas finalizada com sucesso para ${kioskSelectedEmployee.name}!`);
                              setKioskSelectedEmployee(null);
                              setTimeout(() => setKioskPunchSuccess(null), 3000);
                            }}
                            className="bg-red-600 hover:bg-red-500 active:scale-95 text-white font-display text-[10px] font-bold px-3 py-2 rounded-xl transition-all cursor-pointer"
                          >
                            Finalizar Sessão
                          </button>
                        </div>
                      ) : (
                        <div className="bg-[#1C2541]/40 border border-[#1E293B] p-2.5 rounded-xl flex items-center justify-between gap-2.5">
                          <span className="text-[10px] text-slate-400">Sem sessão ativa de banco de horas no momento.</span>
                          <button
                            onClick={async () => {
                              await handleStartBankSession(kioskSelectedEmployee.id);
                              setKioskPunchSuccess(`Sessão de Banco de Horas iniciada com sucesso para ${kioskSelectedEmployee.name}!`);
                              setKioskSelectedEmployee(null);
                              setTimeout(() => setKioskPunchSuccess(null), 3000);
                            }}
                            className="bg-amber-600 hover:bg-amber-500 active:scale-95 text-white font-display text-[10px] font-bold px-3 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap"
                          >
                            Iniciar Banco
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div className="flex justify-center">
                  <button
                    onClick={() => setKioskSelectedEmployee(null)}
                    className="px-6 py-2 rounded-xl text-xs font-semibold bg-[#1C2541] hover:bg-red-500/10 hover:text-red-400 border border-[#1E293B] transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Success Alert */}
        <AnimatePresence>
          {kioskPunchSuccess && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 50 }}
              className="fixed bottom-10 z-50 bg-emerald-600 text-white font-bold px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border border-emerald-500"
            >
              <span className="text-xl">✅</span>
              <p className="text-sm font-display">{kioskPunchSuccess}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Modal: Sair do Modo Empresa */}
        <AnimatePresence>
          {showKioskExitModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm"
            >
              <motion.div
                initial={{ scale: 0.95, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 15 }}
                className="w-full max-w-sm bg-[#08090E]/95 border border-red-500/20 rounded-3xl p-6 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] text-white space-y-4"
              >
                <div className="text-center">
                  <span className="text-3xl">🔑</span>
                  <h3 className="text-base font-bold tracking-tight uppercase text-white mt-1">Sair do Modo Empresa</h3>
                  <p className="text-[10px] text-[#94A3B8] uppercase tracking-wide mt-1">Insira a senha de acesso para confirmar</p>
                </div>

                <div className="space-y-3">
                  <input
                    type="password"
                    placeholder="Digite a senha de supervisor"
                    value={kioskExitPasswordInput}
                    onChange={(e) => setKioskExitPasswordInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        if (kioskExitPasswordInput === "marine0000") {
                          setIsKioskMode(false);
                          setAuthRole(null);
                          setShowKioskExitModal(false);
                          setKioskExitPasswordInput("");
                        } else {
                          alert("Senha incorreta.");
                        }
                      }
                    }}
                    className="w-full text-center font-mono tracking-widest text-sm rounded-xl px-3 py-2.5 bg-black/40 text-white border border-white/[0.06] outline-none focus:border-red-500/50"
                  />

                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setShowKioskExitModal(false);
                        setKioskExitPasswordInput("");
                      }}
                      className="flex-1 py-2.5 rounded-xl text-xs font-semibold bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 transition-colors cursor-pointer active:scale-95"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={() => {
                        if (kioskExitPasswordInput === "marine0000") {
                          setIsKioskMode(false);
                          setAuthRole(null);
                          setShowKioskExitModal(false);
                          setKioskExitPasswordInput("");
                        } else {
                          alert("Senha incorreta.");
                        }
                      }}
                      className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-white transition-colors cursor-pointer active:scale-95"
                    >
                      Sair
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Modal: IA Marineto Coletivo */}
        <AnimatePresence>
          {isKioskMarinetoActive && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
            >
              <motion.div
                initial={{ scale: 0.95, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 15 }}
                className="w-full max-w-2xl bg-[#08090E]/95 border border-white/[0.06] rounded-3xl p-6 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] text-white relative flex flex-col max-h-[85vh]"
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent" />
                
                {/* Close Button */}
                <button
                  onClick={() => setIsKioskMarinetoActive(false)}
                  className="absolute top-4 right-4 text-sm font-bold text-[#64748B] hover:text-white cursor-pointer"
                >
                  ✕ Fechar
                </button>

                <div className="text-center mb-4">
                  <span className="text-4xl block">🤖</span>
                  <h3 className="text-lg font-bold uppercase tracking-tight text-white mt-1">Marineto IA Coletivo</h3>
                  <p className="text-[10px] text-blue-400 font-mono uppercase mt-0.5">Assistente de Voz para Dúvidas Rápidas</p>
                </div>

                <div className="flex-1 overflow-y-auto pr-1">
                  <MarinetoVoice
                    currentEmployee={null}
                    onPlayMusicRequested={(song) => setPlayingSong(song)}
                  />
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  /* ---------------------------------------------------------
  3. LOGIN PORTAL STAGE
  --------------------------------------------------------- */
  if (!currentEmployee && !isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#020306] p-6 relative z-0 overflow-hidden text-white font-body">
        {/* Immersive radial gradient ambient background */}
        <div className="absolute inset-0 opacity-10 pointer-events-none z-[-1]" style={{ backgroundImage: "radial-gradient(circle at 50% 50%, #0A84FF 0%, transparent 70%)" }} />
        
        <div className="w-full max-w-md space-y-6 relative z-10">
          <div className="text-center space-y-1.5">
            <h1 className="font-display text-3xl font-extrabold text-white tracking-tight drop-shadow-md">MARINE SHOP</h1>
            <p className="font-body text-[10px] text-blue-500 font-mono tracking-[0.25em] uppercase">SISTEMAS INTELIGENTES</p>
          </div>

          <div className="rounded-3xl border bg-[#08090E]/95 border-white/[0.04] p-5 space-y-4 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] relative overflow-hidden">
            {/* Top blue highlight line */}
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#0A84FF] to-transparent" />
            
            <p className="font-display text-xs font-bold text-[#8E8E93] text-center uppercase tracking-widest">Selecione o seu perfil de acesso</p>

            <div className="grid grid-cols-3 gap-2">
              {/* Employee Option */}
              <button
                onClick={() => {
                  setAuthRole("employee");
                  setSearchEmployeeQuery("");
                }}
                className={`py-4 px-1 rounded-2xl font-body text-[11px] font-bold transition-all border flex flex-col items-center justify-center gap-1.5 cursor-pointer active:scale-95 ${
                  authRole === "employee"
                    ? "bg-blue-500/10 border-blue-500/40 text-[#0A84FF]"
                    : "bg-[#0C0E16]/40 border-white/[0.03] text-[#8E8E93] hover:bg-white/[0.02]"
                }`}
              >
                <Users size={16} />
                <span>Colaborador</span>
              </button>

              {/* Admin Option */}
              <button
                onClick={() => {
                  setAuthRole("admin");
                  setAdminPassword("");
                }}
                className={`py-4 px-1 rounded-2xl font-body text-[11px] font-bold transition-all border flex flex-col items-center justify-center gap-1.5 cursor-pointer active:scale-95 ${
                  authRole === "admin"
                    ? "bg-blue-500/10 border-blue-500/40 text-[#0A84FF]"
                    : "bg-[#0C0E16]/40 border-white/[0.03] text-[#8E8E93] hover:bg-white/[0.02]"
                }`}
              >
                <ShieldAlert size={16} />
                <span>Supervisor</span>
              </button>

              {/* Kiosk (Modo Empresa) Option */}
              <button
                onClick={() => {
                  setAuthRole("kiosk" as any);
                  setAdminPassword("");
                }}
                className={`py-4 px-1 rounded-2xl font-body text-[11px] font-bold transition-all border flex flex-col items-center justify-center gap-1.5 cursor-pointer active:scale-95 ${
                  authRole === ("kiosk" as any)
                    ? "bg-blue-500/10 border-blue-500/40 text-[#0A84FF]"
                    : "bg-[#0C0E16]/40 border-white/[0.03] text-[#8E8E93] hover:bg-white/[0.02]"
                }`}
              >
                <Clock size={16} />
                <span>Modo Empresa</span>
              </button>
            </div>

            {/* Employee interactive selection dropdown */}
            {authRole === "employee" && (
              <div className="space-y-3 pt-3 border-t border-[#1E293B] fade-up">
                {loginEmployeeToVerify ? (
                  // Password verification or creation form
                  <div className="space-y-4 p-4 bg-white/[0.01] border border-white/[0.04] rounded-2xl shadow-inner">
                    <div className="flex items-center gap-2.5">
                      <span className="text-3xl select-none">{loginEmployeeToVerify.emoji}</span>
                      <div className="text-left">
                        <span className="text-[10px] text-blue-400 font-bold uppercase block">Confirmar Acesso</span>
                        <span className="text-xs font-bold text-white block">{loginEmployeeToVerify.name}</span>
                      </div>
                    </div>

                    {(!loginEmployeeToVerify.password && (!loginEmployeeToVerify.birthdayDay || !loginEmployeeToVerify.birthdayMonth || !loginEmployeeToVerify.birthdayYear)) ? (
                      // Crie sua senha (no password and no DOB set)
                      <div className="space-y-3">
                        <p className="text-[10px] text-[#94A3B8] leading-relaxed">
                          Primeiro acesso! Por favor, crie uma senha segura para o seu login na Marine Shop.
                        </p>
                        <div>
                          <label className="block text-[9px] text-[#94A3B8] uppercase">Nova Senha</label>
                          <input
                            type="password"
                            required
                            placeholder="Digite sua nova senha"
                            value={employeeNewPasswordInput}
                            onChange={(e) => setEmployeeNewPasswordInput(e.target.value)}
                            className="w-full mt-1 text-xs rounded-xl px-3 py-2.5 bg-black/40 text-white border border-white/[0.06] outline-none focus:border-blue-500/50"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] text-[#94A3B8] uppercase">Confirmar Senha</label>
                          <input
                            type="password"
                            required
                            placeholder="Confirme sua nova senha"
                            value={employeeNewPasswordConfirm}
                            onChange={(e) => setEmployeeNewPasswordConfirm(e.target.value)}
                            className="w-full mt-1 text-xs rounded-xl px-3 py-2.5 bg-black/40 text-white border border-white/[0.06] outline-none focus:border-blue-500/50"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setLoginEmployeeToVerify(null);
                              setEmployeeNewPasswordInput("");
                              setEmployeeNewPasswordConfirm("");
                            }}
                            className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 transition-colors cursor-pointer active:scale-95"
                          >
                            Voltar
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!employeeNewPasswordInput) {
                                alert("Por favor, preencha a nova senha.");
                                return;
                              }
                              if (employeeNewPasswordInput !== employeeNewPasswordConfirm) {
                                alert("As senhas informadas não coincidem.");
                                return;
                              }
                              await handleCreateOrUpdateEmployee({
                                id: loginEmployeeToVerify.id,
                                name: loginEmployeeToVerify.name,
                                department: loginEmployeeToVerify.department,
                                password: employeeNewPasswordInput
                              });
                              setCurrentEmployee({
                                ...loginEmployeeToVerify,
                                password: employeeNewPasswordInput
                              });
                              setIsAdmin(false);
                              setTab("ponto");
                              setLoginEmployeeToVerify(null);
                              setEmployeeNewPasswordInput("");
                              setEmployeeNewPasswordConfirm("");
                            }}
                            className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition-colors cursor-pointer active:scale-95"
                          >
                            Definir Senha
                          </button>
                        </div>
                      </div>
                    ) : (
                      // Standard Password Check (using custom password or birthday)
                      <div className="space-y-3">
                        <div>
                          <label className="block text-[9px] text-[#94A3B8] uppercase">Senha de Acesso</label>
                          <input
                            type="password"
                            required
                            placeholder="Digite sua senha"
                            value={employeePasswordInput}
                            onChange={(e) => setEmployeePasswordInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                // Validate password
                                const expected = loginEmployeeToVerify.password || (
                                  loginEmployeeToVerify.birthdayDay && loginEmployeeToVerify.birthdayMonth && loginEmployeeToVerify.birthdayYear
                                    ? `${String(loginEmployeeToVerify.birthdayDay).padStart(2, "0")}${String(loginEmployeeToVerify.birthdayMonth).padStart(2, "0")}${loginEmployeeToVerify.birthdayYear}`
                                    : ""
                                );
                                if (employeePasswordInput === expected) {
                                  setCurrentEmployee(loginEmployeeToVerify);
                                  setIsAdmin(false);
                                  setTab("ponto");
                                  setLoginEmployeeToVerify(null);
                                  setEmployeePasswordInput("");
                                } else {
                                  alert("Senha incorreta. Verifique os dados digitados.");
                                }
                              }
                            }}
                            className="w-full mt-1 text-center font-mono tracking-widest text-sm rounded-xl px-3 py-2.5 bg-black/40 text-white border border-white/[0.06] outline-none focus:border-blue-500/50"
                          />
                          <span className="block text-[8px] text-[#64748B] mt-1 leading-normal">
                            Contate o administrador caso tenha dúvidas sobre seu acesso.
                          </span>
                        </div>

                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setLoginEmployeeToVerify(null);
                              setEmployeePasswordInput("");
                            }}
                            className="flex-1 py-2 rounded-xl text-xs font-bold border border-[#1E293B] text-slate-300 hover:bg-[#1E293B] cursor-pointer"
                          >
                            Voltar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const expected = loginEmployeeToVerify.password || (
                                loginEmployeeToVerify.birthdayDay && loginEmployeeToVerify.birthdayMonth && loginEmployeeToVerify.birthdayYear
                                  ? `${String(loginEmployeeToVerify.birthdayDay).padStart(2, "0")}${String(loginEmployeeToVerify.birthdayMonth).padStart(2, "0")}${loginEmployeeToVerify.birthdayYear}`
                                  : ""
                              );
                              if (employeePasswordInput === expected) {
                                setCurrentEmployee(loginEmployeeToVerify);
                                setIsAdmin(false);
                                setTab("ponto");
                                setLoginEmployeeToVerify(null);
                                setEmployeePasswordInput("");
                              } else {
                                alert("Senha incorreta. Verifique os dados digitados.");
                              }
                            }}
                            className="flex-1 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                          >
                            Confirmar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  // Search and select employee
                  <>
                    <div className="flex items-center gap-2 rounded-xl px-3 py-2 bg-black/40 border border-white/[0.04]">
                      <Search size={14} className="text-[#94A3B8]" />
                      <input
                        type="text"
                        value={searchEmployeeQuery}
                        onChange={(e) => setSearchEmployeeQuery(e.target.value)}
                        placeholder="Buscar seu nome..."
                        className="font-body text-xs bg-transparent outline-none w-full text-white"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                      {filteredEmployeesList.map((emp) => (
                        <button
                          key={emp.id}
                          onClick={() => {
                            setLoginEmployeeToVerify(emp);
                            setEmployeePasswordInput("");
                          }}
                          className="flex flex-col items-center gap-1 bg-white/[0.02] border border-white/[0.03] hover:border-blue-500/30 hover:bg-white/[0.04] rounded-xl py-3 px-1.5 hover:scale-105 active:scale-95 transition-all text-center cursor-pointer"
                        >
                          <span className="text-2xl filter drop-shadow-md select-none transform transition-transform group-hover:scale-110">{emp.emoji}</span>
                          <span className="font-body text-[9px] text-[#CBD5E1] font-medium leading-snug truncate w-full px-1">
                            {emp.name.split(" ")[0]}
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Admin Password Entry Form */}
            {authRole === "admin" && (
              <form onSubmit={handleLogin} className="space-y-3 pt-3 border-t border-[#1E293B] fade-up">
                <div>
                  <label className="block font-body text-[10px] text-[#94A3B8] uppercase">Selecionar Administrador</label>
                  <select
                    value={adminUser}
                    onChange={(e) => setAdminUser(e.target.value)}
                    className="w-full mt-1 font-body text-xs rounded-xl px-3 py-2.5 outline-none bg-black/40 text-white border border-white/[0.06] focus:border-blue-500/50"
                  >
                    {Object.keys(AdminList).map((user) => (
                      <option key={user} value={user}>
                        {user}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-body text-[10px] text-[#94A3B8] uppercase">Senha do Supervisor</label>
                  <input
                    type="password"
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Digite a senha de supervisor"
                    className="w-full mt-1 font-mono text-center tracking-widest text-sm rounded-xl px-3 py-2.5 outline-none bg-black/40 text-white border border-white/[0.06] focus:border-blue-500/50"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl font-body text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 transition-colors cursor-pointer active:scale-95"
                >
                  Confirmar Acesso Administrativo
                </button>
              </form>
            )}

            {/* Kiosk Password Entry Form */}
            {authRole === ("kiosk" as any) && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (adminPassword === "marinetes1111") {
                    setIsKioskMode(true);
                    setAuthRole(null);
                    setAdminPassword("");
                  } else {
                    alert("Senha incorreta.");
                  }
                }}
                className="space-y-3 pt-3 border-t border-white/[0.04] fade-up"
              >
                <div>
                  <label className="block font-body text-[10px] text-[#94A3B8] uppercase">Senha de Acesso</label>
                  <input
                    type="password"
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Digite a senha"
                    className="w-full mt-1 font-mono text-center tracking-widest text-sm rounded-xl px-3 py-2.5 outline-none bg-black/40 text-white border border-white/[0.06] focus:border-blue-500/50"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl font-body text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 transition-colors cursor-pointer active:scale-95"
                >
                  Ativar Modo Empresa
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------
  3. MAIN DESKTOP / MOBILE APPLICATION INTERFACE
  --------------------------------------------------------- */
  return (
    <div className="fixed inset-0 font-body flex flex-col md:items-center md:justify-center overflow-y-auto select-none z-0 bg-black md:bg-[#020306] p-0 md:p-6" style={{ backgroundColor: C.bg }}>
      {/* Outer framing wrapper for premium look on larger screens */}
      <div className="w-full md:max-w-5xl md:h-[92vh] md:max-h-[850px] flex flex-col overflow-hidden relative bg-[#040508] z-10 h-full md:border md:border-white/[0.04] md:rounded-[2rem] md:shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)]">
        {/* iOS style dynamic gradient backlights */}
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/10 blur-[90px] pointer-events-none -z-10" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[#30D158]/5 blur-[90px] pointer-events-none -z-10" />

        {/* Dynamic top bar with safe-area padding top on mobile to avoid notches */}
        <header className="border-b relative overflow-hidden backdrop-blur-xl pt-[env(safe-area-inset-top,0px)] shrink-0" style={{ backgroundColor: C.bgPanel, borderColor: C.line }}>
          <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-blue-500 to-transparent" />
          <div className="px-4 py-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <span className="font-mono text-[8px] sm:text-[9px] uppercase tracking-wider text-blue-400 block truncate">Marine Shop S/A</span>
              <h2 className="font-display text-base sm:text-lg font-bold text-white leading-tight truncate">PONTO MARINETO</h2>
            </div>

            <div className="flex items-center gap-2 shrink-0 min-w-0">
              {/* User credentials */}
              <div className="text-right min-w-0">
                <span className="font-body text-xs font-bold text-white block truncate max-w-[100px] sm:max-w-[150px]" title={isAdmin ? adminName : currentEmployee?.name}>
                  {isAdmin ? `👑 ${adminName}` : `${currentEmployee?.emoji} ${currentEmployee?.name}`}
                </span>
                <span className="font-body text-[8px] sm:text-[9px] text-[#10B981] font-mono uppercase tracking-wider block truncate max-w-[100px] sm:max-w-none">
                  {isAdmin ? "Superintendente" : "Colaborador • Marine Shop"}
                </span>
              </div>

              <button
                onClick={handleLogout}
                className="p-1.5 rounded-lg border text-red-400 hover:bg-[#1E293B] cursor-pointer transition-colors shrink-0"
                title="Sair da Conta"
                style={{ borderColor: C.line }}
              >
                <LogOut size={14} />
              </button>
            </div>
          </div>
        </header>

        {/* Main Container Stage */}
        <main 
          className={`flex-grow w-full px-4 pt-5 space-y-4 overflow-y-auto overscroll-contain ${isKeyboardOpen ? "pb-8" : "pb-24"}`}
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          
          {/* TAB 1: BATER PONTO */}
          {tab === "ponto" && (
            <div className="fade-up space-y-4">
              
              {/* Live Clock Header Banner */}
              <div className="rounded-2xl p-4 flex items-center justify-between shadow-md relative overflow-hidden" style={{ background: C.bgPanel, border: `1px solid ${C.line}` }}>
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#B8823F] to-transparent" />
                <div>
                  <p className="font-mono text-3xl font-semibold tracking-wider text-[#B8823F]">{fmtClock(now)}</p>
                  <p className="font-body text-[10px] uppercase tracking-widest text-[#8FA097] mt-1">{fmtDatePretty(now)}</p>
                </div>
                <Clock size={28} className="text-[#B8823F] animate-pulse" />
              </div>

              {/* Quick KPI stats row */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl p-3 border shadow-sm relative overflow-hidden" style={{ background: C.bgPanel, borderColor: C.line }}>
                  <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-[#7BA98A] to-transparent" />
                  <p className="font-mono text-xl font-bold text-[#7BA98A]">{workingRightNow}</p>
                  <p className="font-body text-[9px] uppercase tracking-wider text-[#8FA097]">Em Expediente</p>
                </div>
                <div className="rounded-xl p-3 border shadow-sm relative overflow-hidden" style={{ background: C.bgPanel, borderColor: C.line }}>
                  <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-[#C9A227] to-transparent" />
                  <p className="font-mono text-xl font-bold text-[#C9A227]">{onBreakRightNow}</p>
                  <p className="font-body text-[9px] uppercase tracking-wider text-[#8FA097]">Em Pausa</p>
                </div>
                <div className="rounded-xl p-3 border shadow-sm relative overflow-hidden" style={{ background: C.bgPanel, borderColor: C.line }}>
                  <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-[#B8823F] to-transparent" />
                  <p className="font-mono text-xl font-bold text-[#B8823F]">
                    {currentEmployee ? `${(computeSaldoAcumulado(currentEmployee.id) / 60).toFixed(1)}h` : "—"}
                  </p>
                  <p className="font-body text-[9px] uppercase tracking-wider text-[#8FA097]">Seu Saldo</p>
                </div>
              </div>

              {/* Employee Active card block */}
              {currentEmployee && (
                <div className="rounded-2xl p-4 space-y-4 shadow-md relative overflow-hidden" style={{ background: C.bgPanel, border: `1px solid ${C.line}` }}>
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#B8823F] to-transparent" />
                  <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: C.line }}>
                    <div className="flex items-center gap-2.5">
                      <span className="text-3xl shrink-0 filter drop-shadow-md select-none">{currentEmployee.emoji}</span>
                      <div className="text-left">
                        <h4 className="font-display text-sm font-semibold text-white uppercase tracking-tight">{currentEmployee.name}</h4>
                        <p className="font-body text-[10px] text-[#8FA097]">Selecione uma ação de ponto abaixo</p>
                      </div>
                    </div>
                    <StatusPill statusKey={status as any} />
                  </div>

                {/* PAUSA CELLULAR COUNTDOWN */}
                {status === "pausa" && breakStart && (
                  <div
                    className="rounded-xl px-4 py-3 flex items-center justify-between border shadow-sm"
                    style={{
                      background: breakRemaining < 0 ? `${C.rust}15` : `${C.amber}15`,
                      borderColor: breakRemaining < 0 ? C.rust : C.amber,
                    }}
                  >
                    <div className="flex items-center gap-2 text-xs">
                      <Smartphone size={15} className={breakRemaining < 0 ? "text-[#B5604A]" : "text-[#C9A227]"} />
                      <span className="font-body font-medium" style={{ color: breakRemaining < 0 ? C.rust : C.amber }}>
                        {breakRemaining < 0 ? "Tempo Limite Excedido!" : "Pausa Celular Regulamentada"}
                      </span>
                    </div>

                    <span className="font-mono text-sm font-bold" style={{ color: breakRemaining < 0 ? C.rust : C.amber }}>
                      {breakRemaining >= 0
                        ? `${Math.floor(breakRemaining / 60)}:${String(breakRemaining % 60).padStart(2, "0")}`
                        : `+${Math.floor(Math.abs(breakRemaining) / 60)}:${String(Math.abs(breakRemaining) % 60).padStart(2, "0")}`}
                    </span>
                  </div>
                )}

                {/* Point punch interactive buttons (RESTRICTED to Kiosk Mode to prevent fraud) */}
                <div className="space-y-2">
                  <div className="p-4 rounded-2xl text-center bg-[#1C1615] border border-[#B5604A]/30 text-rose-300">
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-xl select-none">⚠️</span>
                      <p className="font-display text-[11px] font-bold uppercase tracking-wider text-rose-400">Batida de Ponto Bloqueada</p>
                      <p className="font-body text-[10px] text-[#A69B99] max-w-xs leading-normal">
                        Para evitar burlamentos de ponto na empresa, as batidas de entrada, saídas e pausas devem ser feitas <strong>exclusivamente no Modo Empresa (Totem Principal)</strong>.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* physical stamp style card */}
            {currentEmployee && (
              <div className="rounded-2xl overflow-hidden shadow-lg border" style={{ borderColor: C.line }}>
                <div className="px-4 py-2.5 flex items-center justify-between" style={{ background: C.bgPanelAlt }}>
                  <span className="font-display text-[10px] tracking-wider uppercase text-[#B8823F] font-bold">
                    Cartão Físico de Hoje
                  </span>
                  <span className="font-mono text-[10px] text-[#F1ECDD] font-semibold">
                    {summary.workedMinutes > 0 ? `${minutesToHM(summary.workedMinutes)} Trabalhadas` : "Sem registros"}
                  </span>
                </div>

                <div className="punch-card px-4 pt-4 pb-3.5">
                  {dayPunches.length === 0 ? (
                    <p className="font-body text-xs text-[#4A4230] italic text-center py-6">Nenhum ponto batido hoje.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {dayPunches.map((p, idx) => {
                        const isLast = idx === dayPunches.length - 1;
                        const Meta = PUNCH_META[p.type];
                        return (
                          <div
                            key={p.id}
                            className={`flex items-center gap-3 pb-2.5 ${isLast ? "stamp-anim" : ""}`}
                            style={{
                              borderBottom: idx < dayPunches.length - 1 ? `1px dashed ${C.inkSoft}44` : "none",
                            }}
                          >
                            <span className="font-mono text-xs font-bold w-12 text-[#251F14]">
                              {fmtHM(new Date(p.ts))}
                            </span>
                            <Meta.icon size={13} className="text-[#4A4230]" />
                            <span className="font-body text-xs text-[#251F14] font-medium">{Meta.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {dayPunches.length > 0 && (
                    <div className="mt-3 pt-2.5 flex items-center justify-between border-t" style={{ borderColor: `${C.inkSoft}33` }}>
                      <span className="font-body text-[10px] text-[#4A4230] font-semibold uppercase">Saldo de Hoje</span>
                      <span className="font-mono text-xs font-bold" style={{ color: saldoParcial < 0 ? C.rust : C.sageDark }}>
                        {minutesToHM(saldoParcial, true)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Account Security Change Password Panel */}
            {currentEmployee && (
              <div className="rounded-2xl p-4 border bg-white/[0.01] shadow-md space-y-3" style={{ borderColor: C.line }}>
                <div className="flex items-center justify-between">
                  <span className="font-display text-[10px] tracking-wider uppercase text-blue-400 font-bold">
                    🔒 Segurança da Conta
                  </span>
                </div>
                <p className="font-body text-[10px] text-[#CBD5E1] leading-normal">
                  Deseja atualizar sua senha de acesso? Mantenha sua conta da Marine Shop protegida.
                </p>
                <button
                  onClick={() => {
                    setEmployeePasswordInput("");
                    setEmployeeNewPasswordInput("");
                    setEmployeeNewPasswordConfirm("");
                    setShowChangePasswordModal(true);
                  }}
                  className="w-full py-2.5 bg-[#1C2541] hover:bg-[#1E293B] text-white border border-[#1E293B] rounded-xl font-body text-xs font-semibold cursor-pointer transition-colors"
                >
                  Alterar Minha Senha
                </button>
              </div>
            )}

            {/* Basic Info panel */}
            {!currentEmployee && isAdmin && (
              <div className="rounded-2xl p-6 text-center border space-y-2.5" style={{ background: C.bgPanel, borderColor: C.line }}>
                <ShieldAlert className="mx-auto text-[#B8823F]" size={36} />
                <h3 className="font-display text-sm font-bold text-[#F1ECDD]">Conexão Administrativa Ativa</h3>
                <p className="font-body text-xs text-[#8FA097] leading-relaxed max-w-sm mx-auto">
                  Você está logado como {adminName}. Use as abas inferiores para gerenciar a linha do tempo, mural de avisos, tarefas e as configurações de cérebro da IA.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: LINHA DO TEMPO */}
        {tab === "timeline" && (
          <div className="fade-up space-y-4">
            <div className="rounded-2xl p-3 flex items-center justify-between shadow-sm" style={{ background: C.bgPanel, border: `1px solid ${C.line}` }}>
              <span className="font-display text-xs tracking-wider uppercase text-[#B8823F] font-bold">Linha do Tempo</span>
              <input
                type="date"
                value={timelineDate}
                onChange={(e) => setTimelineDate(e.target.value)}
                className="font-mono text-xs rounded-lg px-2.5 py-1.5 outline-none bg-[#161D19] text-[#F1ECDD] border"
                style={{ borderColor: C.line }}
              />
            </div>

            <div className="rounded-2xl overflow-hidden border bg-[#1D2620] shadow-md" style={{ borderColor: C.line }}>
              {timelineEvents.length === 0 ? (
                <p className="font-body text-xs text-[#8FA097] p-8 text-center italic">Nenhum registro de ponto neste dia.</p>
              ) : (
                <div className="divide-y divide-[#33403A]/60">
                  {timelineEvents.map((p) => {
                    const emp = employees.find((e) => e.id === p.employeeId);
                    const Meta = PUNCH_META[p.type];
                    if (!emp) return null;
                    return (
                      <div key={p.id} className="flex items-center gap-3 px-4 py-3.5">
                        <span className="font-mono text-xs font-bold text-[#B8823F] shrink-0 w-12">
                          {fmtHM(new Date(p.ts))}
                        </span>
                        <span className="text-xl filter drop-shadow select-none shrink-0">{emp.emoji}</span>
                        <div className="min-w-0 flex-1 text-left">
                          <p className="font-body text-xs font-bold text-[#F1ECDD] truncate">{emp.name}</p>
                          <p className="font-body text-[9px] text-blue-400 font-semibold uppercase tracking-wide">Colaborador</p>
                        </div>
                        <span className="font-body text-[10px] text-[#C4D0C8] flex items-center gap-1.5 font-semibold shrink-0">
                          {Meta && <Meta.icon size={12} />}
                          {Meta ? Meta.label : p.type}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: TAREFAS */}
        {tab === "tarefas" && (
          <Tasks
            tasks={tasks}
            isAdmin={isAdmin}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
          />
        )}

        {/* TAB 4: MARINETO IA */}
        {tab === "marineto" && (
          <MarinetoVoice
            currentEmployee={currentEmployee}
            onPlayMusicRequested={(song) => setPlayingSong(song)}
          />
        )}

        {/* TAB 5: MURAL & CHAT */}
        {tab === "comunidade" && (
          <div className="space-y-6">
            <Announcements
              announcements={announcements}
              isAdmin={isAdmin}
              onPublishAnnouncement={handlePublishAnnouncement}
            />

            <ChatRoom
              chatMessages={chatMessages}
              currentEmployee={currentEmployee}
              isAdmin={isAdmin}
              adminName={adminName}
              isChatMuted={settings?.isChatMuted}
              onSendMessage={handleSendMessage}
              onDeleteMessage={handleDeleteMessage}
              onUpdateEmployee={handleCreateOrUpdateEmployee}
            />
          </div>
        )}

        {/* TAB 6: CONQUISTAS */}
        {tab === "conquistas" && (
          <div className="space-y-6">
            <Gamification
              employees={employees}
              departmentRanks={departmentRanks}
              companyRankings={companyRankings}
              rankNotifications={rankNotifications}
              punches={punches}
              settings={settings}
              currentEmployee={currentEmployee}
              onAddProvocation={handleAddProvocation}
            />
            
            <FAQ />
          </div>
        )}

        {/* TAB 8: PERFIL */}
        {tab === "perfil" && (
          <div className="space-y-6">
            <UserProfile
              currentEmployee={currentEmployee}
              employees={employees}
              punches={punches}
              provocations={provocations}
              onAddProvocation={handleAddProvocation}
              onUpdateAvatar={handleUpdateAvatar}
              onStartBankSession={handleStartBankSession}
              onStopBankSession={handleStopBankSession}
              isAdmin={isAdmin}
            />
          </div>
        )}

        {/* TAB 7: PAINEL ADM */}
        {tab === "admin" && isAdmin && (
          <AdminPanel
            brainFacts={brainFacts}
            departmentRanks={departmentRanks}
            settings={settings!}
            employees={employees}
            punches={punches}
            companyRankings={companyRankings}
            tasks={tasks}
            onAddBrainFact={handleAddBrainFact}
            onDeleteBrainFact={handleDeleteBrainFact}
            onUpdateRankScore={handleUpdateRankScore}
            onUpdateSettings={handleUpdateSettings}
            onAddEmployee={handleCreateOrUpdateEmployee}
            onDeleteEmployee={handleDeleteEmployee}
            onUpdateEmployee={handleCreateOrUpdateEmployee}
            onUpdateCompanyRankings={handleUpdateCompanyRankings}
            onUpdatePunch={handleUpdatePunch}
            onDeletePunch={handleDeletePunch}
            onAddManualPunch={handleAddManualPunch}
          />
        )}
      </main>

      {/* Floating Music player trigger */}
      {playingSong && (
        <MaritimeMusicPlayer
          songName={playingSong}
          onClose={() => setPlayingSong(null)}
        />
      )}

      {/* Persistent global footer bar */}
      <footer className={`fixed md:absolute bottom-0 left-0 right-0 md:max-w-5xl max-w-2xl mx-auto border-t z-30 shadow-2xl overflow-hidden md:rounded-b-[2rem] backdrop-blur-xl transition-all duration-300 ${isKeyboardOpen ? "translate-y-full opacity-0 pointer-events-none md:translate-y-0 md:opacity-100 md:pointer-events-auto" : "translate-y-0"}`} style={{ backgroundColor: "rgba(10, 12, 22, 0.9)", borderColor: C.line }}>
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-blue-500/30 to-transparent" />
        <div className="md:max-w-5xl max-w-2xl mx-auto flex overflow-x-auto no-scrollbar scroll-smooth whitespace-nowrap justify-start sm:justify-center px-4 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom,0px))] gap-1">
          {/* Ponto link */}
          <button
            onClick={() => setTab("ponto")}
            className={`flex flex-col items-center justify-center flex-1 shrink-0 min-w-[68px] sm:min-w-0 py-1.5 rounded-xl transition-all cursor-pointer ${
              tab === "ponto"
                ? "bg-blue-500/10 border border-blue-500/35 shadow-[0_2px_12px_-3px_rgba(10,132,255,0.2)] scale-105"
                : "border border-transparent hover:bg-white/[0.02]"
            }`}
          >
            <Clock size={16} style={{ color: tab === "ponto" ? C.brass : C.steel }} />
            <span className="font-body text-[9px] font-bold mt-0.5" style={{ color: tab === "ponto" ? C.brass : C.steel }}>
              Ponto
            </span>
          </button>

          {/* Timeline link */}
          <button
            onClick={() => setTab("timeline")}
            className={`flex flex-col items-center justify-center flex-1 shrink-0 min-w-[68px] sm:min-w-0 py-1.5 rounded-xl transition-all cursor-pointer ${
              tab === "timeline"
                ? "bg-blue-500/10 border border-blue-500/35 shadow-[0_2px_12px_-3px_rgba(10,132,255,0.2)] scale-105"
                : "border border-transparent hover:bg-white/[0.02]"
            }`}
          >
            <ListOrdered size={16} style={{ color: tab === "timeline" ? C.brass : C.steel }} />
            <span className="font-body text-[9px] font-bold mt-0.5" style={{ color: tab === "timeline" ? C.brass : C.steel }}>
              Timeline
            </span>
          </button>

          {/* Checklist link */}
          <button
            onClick={() => setTab("tarefas")}
            className={`flex flex-col items-center justify-center flex-1 shrink-0 min-w-[68px] sm:min-w-0 py-1.5 rounded-xl transition-all cursor-pointer ${
              tab === "tarefas"
                ? "bg-blue-500/10 border border-blue-500/35 shadow-[0_2px_12px_-3px_rgba(10,132,255,0.2)] scale-105"
                : "border border-transparent hover:bg-white/[0.02]"
            }`}
          >
            <Layers size={16} style={{ color: tab === "tarefas" ? C.brass : C.steel }} />
            <span className="font-body text-[9px] font-bold mt-0.5" style={{ color: tab === "tarefas" ? C.brass : C.steel }}>
              Tarefas
            </span>
          </button>

          {/* Marineto IA link */}
          <button
            onClick={() => setTab("marineto")}
            className={`flex flex-col items-center justify-center flex-1 shrink-0 min-w-[78px] sm:min-w-0 py-1.5 rounded-xl relative transition-all cursor-pointer ${
              tab === "marineto"
                ? "bg-blue-500/10 border border-blue-500/35 shadow-[0_2px_12px_-3px_rgba(10,132,255,0.2)] scale-105"
                : "border border-transparent hover:bg-white/[0.02]"
            }`}
          >
            {/* Pulsing galaxy notification badge */}
            <span className="absolute top-1.5 right-3.5 w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
            <BrainCircuit size={16} style={{ color: tab === "marineto" ? C.brass : C.steel }} />
            <span className="font-body text-[9px] font-bold mt-0.5" style={{ color: tab === "marineto" ? C.brass : C.steel }}>
              Marineto IA
            </span>
          </button>

          {/* Mural & Chat link */}
          <button
            onClick={() => setTab("comunidade")}
            className={`flex flex-col items-center justify-center flex-1 shrink-0 min-w-[78px] sm:min-w-0 py-1.5 rounded-xl transition-all cursor-pointer ${
              tab === "comunidade"
                ? "bg-blue-500/10 border border-blue-500/35 shadow-[0_2px_12px_-3px_rgba(10,132,255,0.2)] scale-105"
                : "border border-transparent hover:bg-white/[0.02]"
            }`}
          >
            <MessageSquare size={16} style={{ color: tab === "comunidade" ? C.brass : C.steel }} />
            <span className="font-body text-[9px] font-bold mt-0.5" style={{ color: tab === "comunidade" ? C.brass : C.steel }}>
              Mural/Chat
            </span>
          </button>

          {/* Achievements link */}
          <button
            onClick={() => setTab("conquistas")}
            className={`flex flex-col items-center justify-center flex-1 shrink-0 min-w-[68px] sm:min-w-0 py-1.5 rounded-xl transition-all cursor-pointer ${
              tab === "conquistas"
                ? "bg-blue-500/10 border border-blue-500/35 shadow-[0_2px_12px_-3px_rgba(10,132,255,0.2)] scale-105"
                : "border border-transparent hover:bg-white/[0.02]"
            }`}
          >
            <Award size={16} style={{ color: tab === "conquistas" ? C.brass : C.steel }} />
            <span className="font-body text-[9px] font-bold mt-0.5" style={{ color: tab === "conquistas" ? C.brass : C.steel }}>
              Placar
            </span>
          </button>

          {/* Perfil link */}
          <button
            onClick={() => setTab("perfil")}
            className={`flex flex-col items-center justify-center flex-1 shrink-0 min-w-[68px] sm:min-w-0 py-1.5 rounded-xl transition-all cursor-pointer ${
              tab === "perfil"
                ? "bg-blue-500/10 border border-blue-500/35 shadow-[0_2px_12px_-3px_rgba(10,132,255,0.2)] scale-105"
                : "border border-transparent hover:bg-white/[0.02]"
            }`}
          >
            <User size={16} style={{ color: tab === "perfil" ? C.brass : C.steel }} />
            <span className="font-body text-[9px] font-bold mt-0.5" style={{ color: tab === "perfil" ? C.brass : C.steel }}>
              Perfil
            </span>
          </button>

          {/* Admin link (Only if supervisor is logged in) */}
          {isAdmin && (
            <button
              onClick={() => setTab("admin")}
              className={`flex flex-col items-center justify-center flex-1 shrink-0 min-w-[78px] sm:min-w-0 py-1.5 rounded-xl transition-all cursor-pointer ${
                tab === "admin"
                  ? "bg-blue-500/10 border border-blue-500/35 shadow-[0_2px_12px_-3px_rgba(10,132,255,0.2)] scale-105"
                  : "border border-transparent hover:bg-white/[0.02]"
              }`}
            >
              <Settings size={16} style={{ color: tab === "admin" ? C.brass : C.steel }} />
              <span className="font-body text-[9px] font-bold mt-0.5" style={{ color: tab === "admin" ? C.brass : C.steel }}>
                Painel ADM
              </span>
            </button>
          )}
        </div>
      </footer>
      </div>

      {/* Modal: Alterar Senha de Colaborador */}
      <AnimatePresence>
        {showChangePasswordModal && currentEmployee && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="w-full max-w-sm bg-[#08090E]/95 border border-white/[0.06] rounded-3xl p-6 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] text-white space-y-4"
            >
              <div className="text-center">
                <span className="text-3xl">🔒</span>
                <h3 className="text-base font-bold tracking-tight uppercase text-white mt-1">Alterar Minha Senha</h3>
                <p className="text-[10px] text-blue-400 font-mono uppercase tracking-wide mt-0.5">Segurança da Conta</p>
              </div>

              <div className="space-y-3 text-left">
                <div>
                  <label className="block text-[9px] text-[#94A3B8] uppercase">Senha Atual</label>
                  <input
                    type="password"
                    placeholder="Sua senha atual"
                    value={employeePasswordInput}
                    onChange={(e) => setEmployeePasswordInput(e.target.value)}
                    className="w-full mt-1 text-xs rounded-xl px-3 py-2.5 bg-black/40 text-white border border-white/[0.06] outline-none focus:border-blue-500/50"
                  />
                </div>

                <div>
                  <label className="block text-[9px] text-[#94A3B8] uppercase">Nova Senha</label>
                  <input
                    type="password"
                    placeholder="Digite sua nova senha"
                    value={employeeNewPasswordInput}
                    onChange={(e) => setEmployeeNewPasswordInput(e.target.value)}
                    className="w-full mt-1 text-xs rounded-xl px-3 py-2.5 bg-black/40 text-white border border-white/[0.06] outline-none focus:border-blue-500/50"
                  />
                </div>

                <div>
                  <label className="block text-[9px] text-[#94A3B8] uppercase">Confirmar Nova Senha</label>
                  <input
                    type="password"
                    placeholder="Confirme sua nova senha"
                    value={employeeNewPasswordConfirm}
                    onChange={(e) => setEmployeeNewPasswordConfirm(e.target.value)}
                    className="w-full mt-1 text-xs rounded-xl px-3 py-2.5 bg-black/40 text-white border border-white/[0.06] outline-none focus:border-blue-500/50"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => {
                      setShowChangePasswordModal(false);
                      setEmployeePasswordInput("");
                      setEmployeeNewPasswordInput("");
                      setEmployeeNewPasswordConfirm("");
                    }}
                    className="flex-1 py-2.5 rounded-xl text-xs font-semibold bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 transition-colors cursor-pointer text-center active:scale-95"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={async () => {
                      // Validate current password
                      const expected = currentEmployee.password || (
                        currentEmployee.birthdayDay && currentEmployee.birthdayMonth && currentEmployee.birthdayYear
                          ? `${String(currentEmployee.birthdayDay).padStart(2, "0")}${String(currentEmployee.birthdayMonth).padStart(2, "0")}${currentEmployee.birthdayYear}`
                          : ""
                      );
                      if (employeePasswordInput !== expected) {
                        alert("A senha atual digitada está incorreta.");
                        return;
                      }
                      if (!employeeNewPasswordInput) {
                        alert("Digite a nova senha.");
                        return;
                      }
                      if (employeeNewPasswordInput !== employeeNewPasswordConfirm) {
                        alert("A nova senha e a confirmação não coincidem.");
                        return;
                      }

                      // Persist the new password
                      await handleCreateOrUpdateEmployee({
                        ...currentEmployee,
                        password: employeeNewPasswordInput
                      });
                      
                      // Update current local employee ref
                      setCurrentEmployee({
                        ...currentEmployee,
                        password: employeeNewPasswordInput
                      });

                      alert("Senha alterada com sucesso!");
                      setShowChangePasswordModal(false);
                      setEmployeePasswordInput("");
                      setEmployeeNewPasswordInput("");
                      setEmployeeNewPasswordConfirm("");
                    }}
                    className="flex-1 py-2 rounded-xl text-xs font-bold bg-green-600 hover:bg-green-700 text-white transition-colors cursor-pointer text-center"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
