import React, { useState, useEffect } from "react";
import { 
  User, Award, MessageSquare, Zap, ShieldAlert, BookOpen, 
  Search, ShieldCheck, Flame, Sparkles, Smile, Trash2, 
  TrendingUp, Clock, HelpCircle, Heart, ChevronDown, ChevronRight, Check
} from "lucide-react";
import { Employee, Punch, CompanyRankings, Provocation } from "../types";

// Dynamic pre-generated beachy/maritime beast avatars for employees
const OCEAN_BEAST_AVATARS = [
  { name: "Kraken Imperial 🐙", url: "https://images.unsplash.com/photo-1545671913-b89ac1b4ac10?w=150&auto=format&fit=crop&q=80" },
  { name: "Tubarão Monarca 🦈", url: "https://images.unsplash.com/photo-1560275669-46c5a88d6a4c?w=150&auto=format&fit=crop&q=80" },
  { name: "Orca Gladiadora 🐋", url: "https://images.unsplash.com/photo-1551244072-5d12893278ab?w=150&auto=format&fit=crop&q=80" },
  { name: "Água-Viva Cósmica 🪼", url: "https://images.unsplash.com/photo-1516683018643-553fd64ac543?w=150&auto=format&fit=crop&q=80" },
  { name: "Tartaruga Encouraçada 🐢", url: "https://images.unsplash.com/photo-1518467166-367bf958d43e?w=150&auto=format&fit=crop&q=80" },
  { name: "Arraia Espectral 🦇", url: "https://images.unsplash.com/photo-1507143704468-5eb68554217e?w=150&auto=format&fit=crop&q=80" },
  { name: "Caranguejo Vulcânico 🦀", url: "https://images.unsplash.com/photo-1559737558-2f5a35f4520b?w=150&auto=format&fit=crop&q=80" },
  { name: "Leão Marinho Guerreiro 🦭", url: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150&auto=format&fit=crop&q=80" }
];

// Humanized list of employee schedules & scales
export const SCHEDULES_DB: Record<string, {
  monFri: string;
  saturday: string;
  lunch: string;
  satLunchScale?: string;
  lunchScale15m?: string;
}> = {
  karen: { monFri: "06:00 às 12:00", saturday: "06:15 às 12:15", lunch: "60 minutos", satLunchScale: "11:30 / 12:30 (60 min)" },
  luis: { monFri: "06:00 às 12:00", saturday: "Sem expediente", lunch: "Livre" },
  lara: { monFri: "06:30 às 15:30", saturday: "08:00 às 17:00", lunch: "60 minutos", satLunchScale: "13:00 / 13:15 (15 min)" },
  maria: { monFri: "07:00 às 13:15", saturday: "Sem expediente", lunch: "15 minutos" },
  guilherme: { monFri: "07:40 às 16:40", saturday: "08:00 às 17:00", lunch: "60 minutos", satLunchScale: "12:45 / 13:00 (15 min)" },
  murilo: { monFri: "07:45 às 14:15", saturday: "Sem expediente", lunch: "30 minutos" },
  patricia: { monFri: "08:00 às 16:00", saturday: "Sem expediente", lunch: "30 minutos" },
  henrique: { monFri: "08:15 às 17:15", saturday: "08:00 às 17:00", lunch: "60 minutos", satLunchScale: "13:00 / 13:15 (15 min)" },
  jefferson: { monFri: "08:30 às 14:45", saturday: "Sem expediente", lunch: "15 minutos" },
  silvia: { monFri: "08:30 às 17:30", saturday: "08:00 às 17:00", lunch: "60 minutos", satLunchScale: "12:15 / 12:30 (15 min)" },
  scherer: { monFri: "08:40 às 17:40", saturday: "08:00 às 17:00", lunch: "60 minutos", satLunchScale: "10:30 / 10:45 (15 min)" },
  khauan: { monFri: "08:40 às 17:40", saturday: "08:00 às 17:00", lunch: "60 minutos", satLunchScale: "10:30 / 10:45 (15 min)" },
  vinicius: { monFri: "08:40 às 17:40", saturday: "08:00 às 17:00", lunch: "60 minutos" },
  greg: { monFri: "11:10 às 08:10 (Noturno)", saturday: "08:00 às 17:00", lunch: "60 minutos", satLunchScale: "12:00 / 12:15 (15 min)" },
  kaue: { monFri: "13:30 às 22:00", saturday: "08:00 às 17:00", lunch: "30 minutos", satLunchScale: "12:15 / 12:30 (15 min)" },
  giovanna: { monFri: "13:30 às 19:45", saturday: "Sem expediente", lunch: "15 minutos", lunchScale15m: "17:50 (15 min)" },
  alexandre: { monFri: "12:30 às 22:00", saturday: "13:30 às 22:00", lunch: "30 minutos", satLunchScale: "12:30 / 12:45 (15 min)" },
  diego: { monFri: "13:30 às 22:00", saturday: "08:00 às 17:00", lunch: "30 minutos", satLunchScale: "12:00 / 12:15 (15 min)" },
  vina: { monFri: "13:30 às 22:00", saturday: "07:30 às 16:30", lunch: "30 minutos", satLunchScale: "12:30 / 12:45 (15 min)" },
  iris: { monFri: "13:30 às 19:45", saturday: "Sem expediente", lunch: "15 minutos", lunchScale15m: "17:30 (15 min)" },
  gabriel: { monFri: "13:30 às 20:00", saturday: "Sem expediente", lunch: "30 minutos", lunchScale15m: "17:15 (15 min)" },
  deyvid: { monFri: "13:30 às 20:00", saturday: "Sem expediente", lunch: "30 minutos", lunchScale15m: "17:15 (15 min)" },
  isabelly: { monFri: "13:30 às 22:00", saturday: "07:30 às 16:30", lunch: "30 minutos", satLunchScale: "12:45 / 13:00 (15 min)" },
  ivy: { monFri: "13:40 às 19:55", saturday: "Sem expediente", lunch: "15 minutos", lunchScale15m: "17:50 (15 min)" },
  denner: { monFri: "13:40 às 19:55", saturday: "Sem expediente", lunch: "15 minutos", lunchScale15m: "17:50 (15 min)" },
  leticia: { monFri: "13:40 às 19:55", saturday: "Sem expediente", lunch: "15 minutos", lunchScale15m: "18:10 (15 min)" },
  jess: { monFri: "07:00 às Livre", saturday: "Sem expediente", lunch: "Livre" },
};

// Trash roster (Escala do Lixo)
export const TRASH_ROSTER = [
  "Patricia", "Scherer", "Henrique", "Karen", "Khauan", "Silvia", 
  "Guilherme", "Greg", "Lara", "Kauê", "Diego", "Giovanna", 
  "Jess", "Alexandre", "Isabelly", "Vinicius", "Ivy", "Vina", 
  "Íris", "Gabriel", "Deyvid", "Murilo", "Leticia", "Maria Eduarda", 
  "Denner", "Jefferson"
];

// Recyclable trash roster (Lixo Reciclável)
export const RECYCLABLE_ROSTER = [
  { day: "Segunda-feira", names: "Leticia, Íris" },
  { day: "Terça-feira", names: "Júlia, Giovanna" },
  { day: "Quarta-feira", names: "Ivy, Gabriel" },
  { day: "Quinta-feira", names: "Deyvid, Denner" },
  { day: "Sexta-feira", names: "TODOS OS COLABORADORES" },
];

// Lens Abbreviations
export const LENS_ABBREVIATIONS = [
  { term: "AC2", def: "ACUVUE 2" },
  { term: "ACO", def: "ACUVUE OASYS (15 dias)" },
  { term: "ACOD", def: "ACUVUE OASYS 1-DAY (Descarte Diário)" },
  { term: "ACOT", def: "ACUVUE OASYS TRANSITIONS" },
  { term: "AFT", def: "AIR OPTIX HYDRAGLYDE" },
  { term: "AFTA", def: "AIR OPTIX ASTIGMATISMO" },
  { term: "AFM", def: "AIR OPTIX MULTIFOCAL" },
  { term: "AFCP", def: "AIR OPTIX COLORS PLANO" },
  { term: "AFCG", def: "AIR OPTIX COLORS GRAU" },
  { term: "AFTN", def: "AIR OPTIX NIGHT & DAY" },
  { term: "BFT", def: "BIOFINITY" },
  { term: "BFTA", def: "BIOFINITY ASTIGMATISMO" },
  { term: "BFTM", def: "BIOFINITY MULTIFOCAL" },
  { term: "BFTXR", def: "BIOFINITY XR (Grau Alto)" },
  { term: "BFTMXR", def: "BIOFINITY MULTIFOCAL XR" },
  { term: "BT", def: "BIOTRUE (Descarte Diário)" },
  { term: "BTA", def: "BIOTRUE ASTIGMATISMO" },
  { term: "BTM", def: "BIOTRUE MULTIFOCAL" },
  { term: "SL66", def: "SOFLENS 59" },
  { term: "SLM", def: "SOFLENS MULTIFOCAL" },
  { term: "SLT", def: "SOFLENS TORICA (Astigmatismo)" },
  { term: "D1D", def: "DAILIES TOTAL 1 (Descarte Diário)" },
  { term: "D1DA", def: "DAILIES TOTAL 1 ASTIGMATISMO" },
  { term: "D1DM", def: "DAILIES TOTAL 1 MULTIFOCAL" },
  { term: "DA", def: "DAILIES AQUACOMFORT PLUS" },
  { term: "DAA", def: "DAILIES AQUACOMFORT PLUS ASTIGMATISMO" },
  { term: "DAM", def: "DAILIES AQUACOMFORT PLUS MULTIFOCAL" },
  { term: "PR", def: "PUREVISION 2" },
  { term: "PRA", def: "PUREVISION 2 ASTIGMATISMO" },
  { term: "PRM", def: "PUREVISION 2 MULTIFOCAL" },
  { term: "SFT", def: "ULTRA (Bausch & Lomb)" },
  { term: "SFTA", def: "ULTRA ASTIGMATISMO" },
  { term: "SFTM", def: "ULTRA MULTIFOCAL" },
  { term: "SFTD", def: "ULTRA ONE DAY (Descarte Diário)" },
  { term: "SFTDA", def: "ULTRA ONE DAY ASTIGMATISMO" },
  { term: "COP", def: "CLEAR SIGHTED 1-DAY (CooperVision)" },
  { term: "AVT", def: "AVIEVA" },
  { term: "S1D", def: "SOLÓTICA 1-DAY (Descarte Diário)" },
  { term: "SL", def: "SOLÓTICA SOLOSOFT (Mensal)" },
  { term: "SLA", def: "SOLÓTICA ASTIGMATISMO" },
  { term: "SLS", def: "SOLÓTICA SOLOCLASS (Mensal)" },
  { term: "SFTC", def: "ULTRA (Descarte Diário)" },
  { term: "BFA", def: "BIOFINITY ACTIVE" },
];

// Conduct Rules (Condutas Marine Shop 2025)
export const CONDUCT_RULES = [
  {
    category: "Postura e Comunicação",
    rules: [
      "Evite conversas paralelas excessivas que possam atrapalhar a concentração da equipe.",
      "Nunca critique ou chame a atenção de outro colaborador em público. Feedbacks devem ser feitos de forma construtiva e privada.",
      "Trate todos com respeito, empatia e ética profissional."
    ]
  },
  {
    category: "Organização e Higiene das Bancadas",
    rules: [
      "Mantenha sua bancada sempre limpa, organizada e sem poeira.",
      "PROIBIDO deixar qualquer tipo de alimento, copo aberto ou garrafa sobre as bancadas operacionais.",
      "Guarde ferramentas, fitas, canetas e materiais de embalagem nos seus devidos suportes ao fim de cada tarefa."
    ]
  },
  {
    category: "Vestimenta e Calçados",
    rules: [
      "É estritamente PROIBIDO ficar descalço ou de meias no espaço de trabalho ou estoque.",
      "Utilize calçado fechado e seguro, ideal para a movimentação segura de caixas e pacotes.",
      "Use vestimenta adequada ao ambiente corporativo Marine Shop."
    ]
  }
];

interface UserProfileProps {
  currentEmployee: Employee | null;
  employees: Employee[];
  punches: Punch[];
  provocations: Provocation[];
  onAddProvocation: (targetName: string, rankingType: string, msg: string, emoji: string) => void;
  onUpdateAvatar: (url: string) => void;
  onStartBankSession?: (employeeId: string) => void;
  onStopBankSession?: (employeeId: string) => void;
  isAdmin?: boolean;
}

export default function UserProfile({
  currentEmployee,
  employees = [],
  punches = [],
  provocations = [],
  onAddProvocation,
  onUpdateAvatar,
  onStartBankSession,
  onStopBankSession,
  isAdmin = false,
}: UserProfileProps) {
  // Local active target profile (either logged employee or first in list)
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(() => {
    if (isAdmin) {
      return currentEmployee || employees[0] || null;
    } else {
      return currentEmployee;
    }
  });

  // Keep selectedEmp locked to currentEmployee if not admin
  useEffect(() => {
    if (!isAdmin && currentEmployee) {
      setSelectedEmp(currentEmployee);
    }
  }, [isAdmin, currentEmployee]);

  // Search references & queries
  const [lensQuery, setLensQuery] = useState("");
  const [showAvatarsPicker, setShowAvatarsPicker] = useState(false);
  const [customAvatarUrl, setCustomAvatarUrl] = useState("");

  // Ticker for active bank session
  const [sessionTime, setSessionTime] = useState<string>("00:00:00");

  useEffect(() => {
    let interval: any = null;
    if (selectedEmp?.bankSessionActive && selectedEmp?.bankSessionStartTime) {
      const updateTimer = () => {
        const start = new Date(selectedEmp.bankSessionStartTime!).getTime();
        const diffMs = Date.now() - start;
        if (diffMs > 0) {
          const hours = Math.floor(diffMs / 3600000);
          const minutes = Math.floor((diffMs % 3600000) / 60000);
          const seconds = Math.floor((diffMs % 60000) / 1000);
          
          const pad = (n: number) => String(n).padStart(2, "0");
          setSessionTime(`${pad(hours)}:${pad(minutes)}:${pad(seconds)}`);
        } else {
          setSessionTime("00:00:00");
        }
      };
      updateTimer();
      interval = setInterval(updateTimer, 1000);
    } else {
      setSessionTime("00:00:00");
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [selectedEmp?.bankSessionActive, selectedEmp?.bankSessionStartTime]);

  // Keep selectedEmp updated with global updates to employees list
  useEffect(() => {
    if (selectedEmp) {
      const updated = employees.find((e) => e.id === selectedEmp.id);
      if (updated) {
        setSelectedEmp(updated);
      }
    }
  }, [employees]);

  // Provocation form state
  const [provTarget, setProvTarget] = useState("");
  const [provRankType, setProvRankType] = useState("Vendas Normais");
  const [provMessage, setProvMessage] = useState("");
  const [provEmoji, setProvEmoji] = useState("🔥");

  // Filter schedules match
  const getScheduleKey = (name: string) => {
    const clean = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (clean.includes("karen")) return "karen";
    if (clean.includes("luis")) return "luis";
    if (clean.includes("lara")) return "lara";
    if (clean.includes("maria eduarda") || clean.includes("maria")) return "maria";
    if (clean.includes("guilherme")) return "guilherme";
    if (clean.includes("murilo")) return "murilo";
    if (clean.includes("patricia")) return "patricia";
    if (clean.includes("henrique")) return "henrique";
    if (clean.includes("jefferson")) return "jefferson";
    if (clean.includes("silvia") || clean.includes("sílvia")) return "silvia";
    if (clean.includes("scherer")) return "scherer";
    if (clean.includes("khauan")) return "khauan";
    if (clean.includes("vinicius") || clean.includes("vinícius")) return "vinicius";
    if (clean.includes("greg")) return "greg";
    if (clean.includes("kaue") || clean.includes("kauê")) return "kaue";
    if (clean.includes("giovanna")) return "giovanna";
    if (clean.includes("alexandre")) return "alexandre";
    if (clean.includes("diego")) return "diego";
    if (clean.includes("vina")) return "vina";
    if (clean.includes("iris") || clean.includes("íris")) return "iris";
    if (clean.includes("gabriel")) return "gabriel";
    if (clean.includes("deyvid")) return "deyvid";
    if (clean.includes("isabelly")) return "isabelly";
    if (clean.includes("ivy")) return "ivy";
    if (clean.includes("denner")) return "denner";
    if (clean.includes("leticia")) return "leticia";
    if (clean.includes("jess")) return "jess";
    return "";
  };

  useEffect(() => {
    if (currentEmployee) {
      setSelectedEmp(currentEmployee);
    }
  }, [currentEmployee]);

  const scheduleKey = selectedEmp ? getScheduleKey(selectedEmp.name) : "";
  const schedule = SCHEDULES_DB[scheduleKey];

  // Compute stats over last 7 days for the selected user
  const getWorkedHistory = (empId: string) => {
    const mine = punches.filter((p) => p.employeeId === empId);
    const dayMap: Record<string, number> = {};

    // Last 7 calendar days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = d.toISOString().split("T")[0];
      dayMap[k] = 0;
    }

    // Populate day punches
    const grouped: Record<string, Punch[]> = {};
    for (const p of mine) {
      const k = p.ts.split("T")[0];
      if (dayMap[k] !== undefined) {
        if (!grouped[k]) grouped[k] = [];
        grouped[k].push(p);
      }
    }

    Object.keys(grouped).forEach((dayKey) => {
      const dayPunches = grouped[dayKey].sort((a,b) => new Date(a.ts).getTime() - new Date(b.ts).getTime());
      
      let workedMs = 0;
      let activeIn: Date | null = null;
      dayPunches.forEach(p => {
        const pDate = new Date(p.ts);
        if (p.type === "in" || p.type === "lunch_end" || p.type === "break_end") {
          if (!activeIn) activeIn = pDate;
        } else if (p.type === "out" || p.type === "lunch_start" || p.type === "break_start") {
          if (activeIn) {
            workedMs += pDate.getTime() - activeIn.getTime();
            activeIn = null;
          }
        }
      });
      // Convert to hours
      dayMap[dayKey] = parseFloat((workedMs / 1000 / 60 / 60).toFixed(1));
    });

    return Object.keys(dayMap).map((k) => {
      const dateLabel = new Date(k + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "numeric" });
      return {
        date: dateLabel,
        hours: dayMap[k],
        expected: 6, // 6h standard
        overtime: Math.max(0, parseFloat((dayMap[k] - 6).toFixed(1))),
      };
    });
  };

  const chartData = selectedEmp ? getWorkedHistory(selectedEmp.id) : [];

  const handleSendProvocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!provTarget || !provMessage) return;
    onAddProvocation(provTarget, provRankType, provMessage, provEmoji);
    setProvMessage("");
    setProvTarget("");
  };

  // Filter lens
  const filteredLens = LENS_ABBREVIATIONS.filter(
    (l) => l.term.toLowerCase().includes(lensQuery.toLowerCase()) || 
           l.def.toLowerCase().includes(lensQuery.toLowerCase())
  );

  return (
    <div className="fade-up space-y-6 max-w-2xl mx-auto">
      {/* Employee Selector (If not logged in, or allows switching view to see other schedules) */}
      <div className="rounded-2xl p-4 space-y-2 border shadow-md relative overflow-hidden" style={{ background: "rgba(15, 23, 50, 0.72)", borderColor: "rgba(255, 255, 255, 0.08)" }}>
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-display text-xs font-bold text-[#F1ECDD] flex items-center gap-1.5 uppercase">
              <User size={14} className="text-[#B8823F]" /> {isAdmin ? "Perfil de Colaborador" : "Meu Perfil"}
            </h4>
            <p className="font-body text-[10px] text-[#8FA097]">
              {isAdmin ? "Veja cronogramas, banco de horas e configure o perfil de qualquer colaborador" : "Veja seus cronogramas, banco de horas e configure seu avatar"}
            </p>
          </div>
          {isAdmin && employees.length > 0 && (
            <select
              value={selectedEmp?.id || ""}
              onChange={(e) => {
                const found = employees.find((x) => x.id === e.target.value);
                if (found) setSelectedEmp(found);
              }}
              className="bg-[#0F172A] border border-slate-700 rounded-xl px-2.5 py-1.5 font-display text-xs text-white focus:outline-none focus:border-[#B8823F] cursor-pointer"
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.emoji} {emp.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Main Profile Header Card */}
      {selectedEmp && (
        <div className="rounded-3xl border p-5 shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-center gap-5" style={{ background: "rgba(15, 23, 50, 0.72)", borderColor: "rgba(255, 255, 255, 0.08)" }}>
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#B8823F] to-transparent" />
          
          {/* Avatar Picture with Chooser */}
          <div className="relative group shrink-0">
            <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-blue-500/30 shadow-inner flex items-center justify-center bg-slate-900 relative">
              {selectedEmp.avatarUrl ? (
                <img referrerPolicy="no-referrer" src={selectedEmp.avatarUrl} alt={selectedEmp.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-5xl filter drop-shadow">{selectedEmp.emoji}</span>
              )}
            </div>

            {/* Edit Avatar Trigger (Only available if this is current employee's profile or admin) */}
            {(currentEmployee?.id === selectedEmp.id || isAdmin) && (
              <button
                onClick={() => setShowAvatarsPicker(!showAvatarsPicker)}
                className="absolute bottom-0 right-0 bg-[#0066CC] hover:bg-[#0A84FF] text-white p-1.5 rounded-full shadow-md border border-slate-950 text-[10px] cursor-pointer transition-transform duration-200 active:scale-95"
                title="Alterar foto de perfil"
              >
                <Sparkles size={11} />
              </button>
            )}
          </div>

          <div className="text-center sm:text-left flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <h2 className="font-display text-lg font-bold text-white tracking-tight truncate uppercase">{selectedEmp.name}</h2>
              {isAdmin && (
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-blue-900/40 text-blue-300 border border-blue-800/40 self-center">
                  {selectedEmp.department}
                </span>
              )}
            </div>
            
            <p className="font-mono text-[10px] text-blue-400 mt-1 uppercase tracking-widest">Estagiário Marine Shop</p>

            {/* Quick Personal Schedule */}
            {schedule ? (
              <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-800/60 text-left">
                <div>
                  <span className="block font-body text-[9px] uppercase tracking-wider text-slate-400">Escala Seg-Sex</span>
                  <span className="font-mono text-xs font-bold text-white flex items-center gap-1 mt-0.5">
                    <Clock size={11} className="text-emerald-400" /> {schedule.monFri}
                  </span>
                </div>
                <div>
                  <span className="block font-body text-[9px] uppercase tracking-wider text-slate-400">Escala Sábado</span>
                  <span className="font-mono text-xs font-bold text-white flex items-center gap-1 mt-0.5">
                    <Clock size={11} className="text-amber-400" /> {schedule.saturday}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="block font-body text-[9px] uppercase tracking-wider text-slate-400">Pausa Almoço</span>
                  <span className="font-mono text-xs font-bold text-white flex items-center gap-1 mt-0.5">
                    <Check size={11} className="text-blue-400" /> {schedule.lunch}
                  </span>
                </div>
              </div>
            ) : (
              <p className="font-body text-[10px] text-slate-500 italic mt-3">Escala padrão (6 horas diárias / Almoço flexível)</p>
            )}
          </div>
        </div>
      )}

      {/* Avatar Picker Modal/Dropdown */}
      {showAvatarsPicker && (
        <div className="rounded-2xl p-4 border space-y-4 bg-[#0B132B]/95 border-blue-500/30 shadow-2xl">
          <div>
            <p className="font-display text-xs font-bold text-white flex items-center gap-1.5 uppercase">
              <Sparkles size={12} className="text-[#B8823F]" /> Escolha o seu Bixo do Mar (Criaturas Marineto)
            </p>
            <p className="font-body text-[10px] text-slate-400">Selecione uma fera aquática para representar sua força nos rankings!</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {OCEAN_BEAST_AVATARS.map((beast, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  onUpdateAvatar(beast.url);
                  setShowAvatarsPicker(false);
                }}
                className="flex flex-col items-center p-2 rounded-xl border border-slate-800 hover:border-[#B8823F] bg-slate-900/60 hover:bg-slate-900 cursor-pointer active:scale-95 transition-all text-center"
              >
                <div className="w-12 h-12 rounded-full overflow-hidden border border-slate-700 shadow-inner">
                  <img referrerPolicy="no-referrer" src={beast.url} alt={beast.name} className="w-full h-full object-cover" />
                </div>
                <span className="font-display text-[9px] font-bold text-slate-300 mt-1.5 truncate w-full">{beast.name}</span>
              </button>
            ))}
          </div>
          <div className="border-t border-slate-800/80 pt-3 space-y-2">
            <span className="block font-body text-[9px] text-slate-500 uppercase tracking-widest">Opção Secundária (Foto de Pessoa - Opcional)</span>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Cole link de foto pessoal (opcional)..."
                value={customAvatarUrl}
                onChange={(e) => setCustomAvatarUrl(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1 font-mono text-[9px] text-white focus:outline-none focus:border-slate-700"
              />
              <button
                type="button"
                onClick={() => {
                  if (customAvatarUrl) {
                    onUpdateAvatar(customAvatarUrl);
                    setCustomAvatarUrl("");
                    setShowAvatarsPicker(false);
                  }
                }}
                className="bg-slate-800 hover:bg-slate-700 text-white font-display text-[9px] font-bold px-3 py-1 rounded-xl cursor-pointer"
              >
                Aplicar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hours / Overtime Chart (Banco de Horas) */}
      <div className="rounded-3xl border p-5 shadow-lg space-y-4" style={{ background: "rgba(15, 23, 50, 0.72)", borderColor: "rgba(255, 255, 255, 0.08)" }}>
        {/* Banco de Horas Live Session Widget */}
        {selectedEmp && (
          <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800/80 space-y-3 text-left">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <span className="block font-display text-[10px] uppercase tracking-wider text-amber-500 font-extrabold flex items-center gap-1">
                  ⏱️ SESSÃO DE BANCO DE HORAS
                </span>
                <span className="font-body text-[11px] text-slate-300">Marque o início do seu banco de horas e acumule tempo de trabalho extra!</span>
              </div>
              <div className="text-right shrink-0">
                <span className="block font-body text-[9px] uppercase tracking-wider text-slate-500">Saldo Acumulado</span>
                <span className="font-mono text-sm font-bold text-amber-400">{(selectedEmp.bankSessionMinutes || 0)} min ({( (selectedEmp.bankSessionMinutes || 0) / 60 ).toFixed(1)}h)</span>
              </div>
            </div>

            {selectedEmp.bankSessionActive ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-emerald-950/25 border border-emerald-900/30 p-3.5 rounded-xl">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <div>
                    <span className="font-mono text-[9px] font-bold text-emerald-400 uppercase tracking-widest block">Sessão Ativa (Contando Horas)</span>
                    <span className="font-mono text-lg font-black text-white leading-none">{sessionTime}</span>
                  </div>
                </div>
                <div className="text-right shrink-0 max-w-xs">
                  <span className="font-body text-[10px] text-slate-400 italic block">
                    🔒 Finalização restrita ao Modo Empresa (Totem Principal) por segurança.
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/30 p-3.5 rounded-xl">
                <div className="flex-1">
                  <span className="font-body text-xs font-semibold text-slate-300 block">Nenhuma sessão ativa</span>
                  <span className="font-body text-[10px] text-slate-500 block mt-0.5">
                    O início de sessões extras de banco de horas deve ser feito exclusivamente no Totem Principal (Modo Empresa).
                  </span>
                </div>
                <div className="shrink-0 bg-slate-950/40 px-3 py-2 rounded-xl border border-slate-800 text-center max-w-xs">
                  <span className="font-body text-[10px] text-amber-500 font-bold block">🚨 CONTROLE DE SEGURANÇA</span>
                  <span className="font-body text-[9px] text-slate-400 block mt-0.5 leading-tight">Use o Totem Coletor para iniciar seu Banco de Horas.</span>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="border-t border-slate-800/60 pt-4">
          <h4 className="font-display text-xs font-bold text-[#F1ECDD] flex items-center gap-1.5 uppercase">
            <TrendingUp size={14} className="text-[#B8823F]" /> Relatório do Banco de Horas (Últimos 7 Dias)
          </h4>
          <p className="font-body text-[10px] text-[#8FA097]">Visualização interativa das horas cumpridas e saldo extra</p>
        </div>

        {/* Custom Premium SVG Chart */}
        <div className="w-full">
          <div className="h-44 flex items-end justify-between px-2 pt-6 relative border-b border-slate-800">
            {/* Background grids */}
            <div className="absolute left-0 right-0 top-6 border-t border-slate-800/40" />
            <div className="absolute left-0 right-0 top-16 border-t border-slate-800/40" />
            <div className="absolute left-0 right-0 top-26 border-t border-slate-800/40" />
            <div className="absolute left-0 right-0 top-36 border-t border-slate-800/40" />

            {chartData.map((item, index) => {
              // Standard = 6 hours max height reference = 10 hours
              const barHeightPercent = Math.min(100, (item.hours / 10) * 100);
              const isOverExpected = item.hours > item.expected;
              
              return (
                <div key={index} className="flex-1 flex flex-col items-center group relative z-10">
                  {/* Hours badge popup */}
                  <div className="absolute -top-6 bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-[8px] font-mono text-white opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
                    {item.hours}h ({item.hours > 6 ? `+${(item.hours - 6).toFixed(1)}h` : `${(item.hours - 6).toFixed(1)}h`})
                  </div>

                  {/* Rounded bar with glow */}
                  <div className="w-5 sm:w-7 rounded-t-lg transition-all duration-500 relative cursor-pointer"
                       style={{ 
                         height: `${barHeightPercent}%`,
                         background: isOverExpected 
                           ? "linear-gradient(to top, #30D158, #34C759)" 
                           : item.hours > 0 
                             ? "linear-gradient(to top, #0A84FF, #007AFF)"
                             : "rgba(255,255,255,0.04)"
                       }}
                  >
                    {/* Glow element for overtime */}
                    {isOverExpected && (
                      <div className="absolute inset-0 bg-[#30D158]/20 blur-md rounded-t-lg -z-10" />
                    )}
                  </div>

                  {/* X Axis labels */}
                  <span className="font-mono text-[8px] text-slate-400 mt-2 text-center uppercase tracking-tight block max-w-[45px] truncate">
                    {item.date}
                  </span>
                </div>
              );
            })}
          </div>
          
          {/* Legend */}
          <div className="flex gap-4 items-center justify-center mt-3 text-[10px]">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-blue-500 inline-block" />
              <span className="text-slate-400">Jornada Padrão (6h)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-500 inline-block" />
              <span className="text-emerald-400 font-bold">Hora Extra (Banco)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Provocations Center */}
      <div className="rounded-3xl border p-5 shadow-lg space-y-4" style={{ background: "rgba(15, 23, 50, 0.72)", borderColor: "rgba(255, 255, 255, 0.08)" }}>
        <div>
          <h4 className="font-display text-xs font-bold text-[#F1ECDD] flex items-center gap-1.5 uppercase">
            <Flame size={14} className="text-[#FF453A]" /> Mural de Provocações & Duelos
          </h4>
          <p className="font-body text-[10px] text-[#8FA097]">Provoque seus colegas do ranking e crie disputas saudáveis de vendas!</p>
        </div>

        {/* Scrolling marquee provocation feed */}
        <div className="rounded-2xl bg-slate-950/60 p-3 h-28 overflow-y-auto divide-y divide-slate-800 border border-slate-800">
          {provocations.length === 0 ? (
            <p className="font-body text-[11px] text-slate-500 italic text-center py-6">Nenhuma provocação recente no convés. Lance a primeira!</p>
          ) : (
            provocations.map((prov) => (
              <div key={prov.id} className="py-2 flex items-start gap-2.5">
                <span className="text-lg shrink-0">{prov.emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-body text-xs text-slate-200">
                    <span className="font-bold text-blue-400">{prov.senderEmoji} {prov.senderName}</span> provocou{" "}
                    <span className="font-bold text-amber-400">{prov.targetName}</span> no ranking de <span className="font-mono text-[10px] bg-slate-900 px-1.5 py-0.5 rounded text-indigo-300">{prov.rankingType}</span>!
                  </p>
                  <p className="font-body text-[11px] text-pink-300 italic mt-1 font-semibold">"{prov.message}"</p>
                  <span className="font-mono text-[8px] text-slate-500 block mt-0.5">{new Date(prov.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Send Provocation Form */}
        <form onSubmit={handleSendProvocation} className="grid grid-cols-2 gap-3 pt-2">
          <div className="col-span-2 sm:col-span-1">
            <label className="block font-body text-[9px] uppercase tracking-wider text-slate-400 mb-1">Alvo do Duelo</label>
            <select
              value={provTarget}
              onChange={(e) => setProvTarget(e.target.value)}
              required
              className="w-full bg-[#0F172A] border border-slate-700 rounded-xl px-2.5 py-1.5 font-display text-xs text-white focus:outline-none"
            >
              <option value="">Selecione um oponente...</option>
              {employees
                .filter((e) => e.name !== selectedEmp?.name)
                .map((e) => (
                  <option key={e.id} value={e.name}>
                    {e.emoji} {e.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="col-span-2 sm:col-span-1">
            <label className="block font-body text-[9px] uppercase tracking-wider text-slate-400 mb-1">Setor do Desafio</label>
            <select
              value={provRankType}
              onChange={(e) => setProvRankType(e.target.value)}
              className="w-full bg-[#0F172A] border border-slate-700 rounded-xl px-2.5 py-1.5 font-display text-xs text-white focus:outline-none"
            >
              <option value="Vendas Normais">Vendas Normais 👓</option>
              <option value="Vendas Flex">Vendas Flex 🧪</option>
              <option value="Embalagem">Embalagem 📦</option>
              <option value="Pegada">Pegada 🦈</option>
              <option value="Caixinhas">Caixinhas 🗳️</option>
            </select>
          </div>

          <div className="col-span-2 flex gap-2">
            <input
              type="text"
              placeholder="Digite sua piada ou desafio..."
              value={provMessage}
              onChange={(e) => setProvMessage(e.target.value)}
              required
              maxLength={120}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 font-body text-xs text-white focus:outline-none focus:border-red-500"
            />
            <select
              value={provEmoji}
              onChange={(e) => setProvEmoji(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-xl px-2 text-sm"
            >
              <option value="🔥">🔥</option>
              <option value="💀">💀</option>
              <option value="🎯">🎯</option>
              <option value="🦈">🦈</option>
              <option value="🥊">🥊</option>
              <option value="🤡">🤡</option>
            </select>
            <button
              type="submit"
              className="bg-red-600 hover:bg-red-500 text-white font-display text-xs font-bold px-3.5 rounded-xl flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
            >
              <Flame size={12} /> Desafiar!
            </button>
          </div>
        </form>
      </div>

      {/* Lenses Abbreviations & Routines Searchable Reference */}
      <div className="rounded-3xl border p-5 shadow-lg space-y-4" style={{ background: "rgba(15, 23, 50, 0.72)", borderColor: "rgba(255, 255, 255, 0.08)" }}>
        <div>
          <h4 className="font-display text-xs font-bold text-[#F1ECDD] flex items-center gap-1.5 uppercase">
            <BookOpen size={14} className="text-[#B8823F]" /> Biblioteca de Conhecimento Marine Shop
          </h4>
          <p className="font-body text-[10px] text-[#8FA097]">Dicionário rápido de abreviações de lentes de contato e rotinas do Flex</p>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            placeholder="Digite para buscar abreviação de lente (ex: ACO, Biofinity)..."
            value={lensQuery}
            onChange={(e) => setLensQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 font-body text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>

        {/* Filtered Lens List */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto pr-1">
          {filteredLens.map((lens, i) => (
            <div key={i} className="p-2 rounded-xl bg-slate-950/50 border border-slate-800/60 text-left">
              <span className="font-mono text-[10px] font-bold text-[#B8823F] block uppercase">{lens.term}</span>
              <span className="font-body text-[10px] text-slate-300 mt-0.5 block leading-tight">{lens.def}</span>
            </div>
          ))}
        </div>

        {/* Flex Routines Info */}
        <div className="p-3.5 rounded-2xl bg-indigo-950/20 border border-indigo-900/30 text-left space-y-2">
          <h5 className="font-display text-[11px] font-bold text-indigo-300 uppercase tracking-wider">🔄 Rotinas das Áreas do Flex (BROTHERS)</h5>
          <div className="grid sm:grid-cols-2 gap-3 text-[10px] text-slate-300 leading-relaxed">
            <div>
              <span className="font-mono font-bold text-white block">Segunda a Sexta-feira:</span>
              <span>Conferência fina dos lotes de envios, triagem rápida de lentes de grau alto e postagem expressa matinal.</span>
            </div>
            <div>
              <span className="font-mono font-bold text-white block">Sábado Especial:</span>
              <span>Concentração total na expedição de alto volume de final de semana, conferência em lote e faxina operacional completa.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Escalas de Lixo & Escalas Especiais */}
      <div className="rounded-3xl border p-5 shadow-lg space-y-4" style={{ background: "rgba(15, 23, 50, 0.72)", borderColor: "rgba(255, 255, 255, 0.08)" }}>
        <div>
          <h4 className="font-display text-xs font-bold text-[#F1ECDD] flex items-center gap-1.5 uppercase">
            <Trash2 size={14} className="text-amber-500" /> Escala do Lixo & Limpeza Geral
          </h4>
          <p className="font-body text-[10px] text-[#8FA097]">Siga as ordens de revezamento das lixeiras operacionais e recicláveis</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-left">
          {/* Lixo Comum */}
          <div className="p-3.5 rounded-2xl bg-[#1D2620]/40 border border-[#33403A]/50">
            <h5 className="font-display text-[11px] font-bold text-emerald-300 uppercase tracking-wider mb-2">🗑️ Lixeira Geral (Comum)</h5>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {TRASH_ROSTER.map((name, i) => (
                <div key={i} className="flex items-center justify-between font-body text-[10px]">
                  <span className="text-slate-300">{i + 1}. {name}</span>
                  {selectedEmp?.name.toLowerCase().includes(name.toLowerCase()) && (
                    <span className="font-mono text-[8px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-900/60 px-1.5 py-0.5 rounded uppercase">Sua Vez!</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Lixo Reciclável */}
          <div className="p-3.5 rounded-2xl bg-amber-950/10 border border-amber-900/20 space-y-2">
            <h5 className="font-display text-[11px] font-bold text-amber-300 uppercase tracking-wider mb-2">♻️ Lixo Reciclável (Coleta Semanal)</h5>
            <div className="space-y-2 text-[10px] text-slate-300 leading-normal">
              {RECYCLABLE_ROSTER.map((item, i) => (
                <div key={i} className="border-b border-slate-800/40 pb-1.5 last:border-0 last:pb-0">
                  <span className="font-mono font-bold text-white block">{item.day}</span>
                  <span className="text-slate-400">{item.names}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Conduct Rules Section (Aba bem compacta) */}
      <div className="rounded-3xl border p-5 shadow-lg space-y-3" style={{ background: "rgba(15, 23, 50, 0.72)", borderColor: "rgba(255, 255, 255, 0.08)" }}>
        <div>
          <h4 className="font-display text-xs font-bold text-[#F1ECDD] flex items-center gap-1.5 uppercase">
            <ShieldCheck size={14} className="text-[#30D158]" /> Regulamento Interno Marine Shop 2025
          </h4>
          <p className="font-body text-[10px] text-[#8FA097]">Principais condutas, higiene e vestimenta oficial</p>
        </div>

        <div className="space-y-2.5 text-left text-[11px] text-slate-300 leading-relaxed max-h-56 overflow-y-auto pr-1">
          {CONDUCT_RULES.map((sect, i) => (
            <div key={i} className="p-3 rounded-2xl bg-slate-900/40 border border-slate-800/40 space-y-1.5">
              <span className="font-display text-[11px] font-bold text-blue-400 uppercase tracking-wider block">{sect.category}</span>
              <ul className="list-disc pl-4 space-y-1">
                {sect.rules.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
