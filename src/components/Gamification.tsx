import React, { useState } from "react";
import { Award, Gift, Trophy, Star, ShieldAlert, Sparkles, Flame, Zap, Clock, Calendar, MoreVertical, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Employee, DepartmentRank, CompanyRankings, ACHIEVEMENTS_LIST, Punch, Settings } from "../types";

interface GamificationProps {
  employees: Employee[];
  departmentRanks: DepartmentRank[];
  companyRankings?: CompanyRankings;
  rankNotifications?: any[];
  punches?: Punch[];
  settings?: Settings | null;
  currentEmployee: Employee | null;
  onAddProvocation?: (targetName: string, rankingType: string, msg: string, emoji: string) => void;
}

const MONTHS_BR = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

export default function Gamification({ 
  employees, 
  departmentRanks, 
  companyRankings, 
  rankNotifications = [],
  punches = [],
  settings,
  currentEmployee,
  onAddProvocation
}: GamificationProps) {
  const now = new Date();
  const currentMonthNum = now.getMonth() + 1; // 1-12

  // 1. Filter birthdays of current month
  const birthdayKids = employees
    .filter((e) => e.birthdayMonth === currentMonthNum)
    .sort((a, b) => a.birthdayDay - b.birthdayDay);

  // Sort department ranks descending
  const sortedRanks = [...departmentRanks].sort((a, b) => b.score - a.score);

  // Calculation for the Monthly Lateness/Atrasos Ranking (quanto menos dias atrasados melhor)
  const monthlyAtrasos = employees.map((emp) => {
    const empPunches = punches.filter(
      (p) =>
        p.employeeId === emp.id &&
        p.type === "in" &&
        new Date(p.ts).getFullYear() === now.getFullYear() &&
        new Date(p.ts).getMonth() === now.getMonth()
    );

    const lateDaysSet = new Set<string>();
    let totalMinutesDelayed = 0;

    const expectedStr = settings?.overrides?.[emp.id]?.startTime ?? settings?.defaultStartTime ?? "08:00";
    const [expectedH, expectedM] = expectedStr.split(":").map(Number);

    empPunches.forEach((p) => {
      const punchDate = new Date(p.ts);
      const dKey = `${punchDate.getFullYear()}-${punchDate.getMonth()}-${punchDate.getDate()}`;
      
      const expectedDate = new Date(punchDate);
      expectedDate.setHours(expectedH, expectedM, 0, 0);
      
      const delayMinutes = Math.max(0, Math.round((punchDate.getTime() - expectedDate.getTime()) / 60000));
      // Standard policy is a 15 min tolerance. Let's count anything above 15 min as a real late day!
      if (delayMinutes > 15) {
        lateDaysSet.add(dKey);
      }
      if (delayMinutes > 0) {
        totalMinutesDelayed += delayMinutes;
      }
    });

    return {
      employee: emp,
      lateDays: lateDaysSet.size,
      totalMinutes: totalMinutesDelayed
    };
  });

  // Sort them: fewer late days first, then fewer total minutes delayed, then alphabetically by name
  const sortedAtrasos = [...monthlyAtrasos].sort((a, b) => {
    if (a.lateDays !== b.lateDays) {
      return a.lateDays - b.lateDays;
    }
    if (a.totalMinutes !== b.totalMinutes) {
      return a.totalMinutes - b.totalMinutes;
    }
    return a.employee.name.localeCompare(b.employee.name);
  });

  // Active ranking tab for companyRankings
  const [activeTab, setActiveTab] = useState<"vendasNormais" | "vendasFlex" | "embalagem" | "pegada" | "caixinhas">("vendasNormais");

  // Collaborative provocation modal states
  const [selectedCollab, setSelectedCollab] = useState<Employee | null>(null);
  const [modalTab, setModalTab] = useState<"profile" | "provoke">("profile");
  const [provocSuccess, setProvocSuccess] = useState<string | null>(null);

  const findEmployeeByName = (name: string): Employee | undefined => {
    if (!name) return undefined;
    return employees.find(emp => 
      emp.name.toLowerCase().includes(name.toLowerCase()) || 
      name.toLowerCase().includes(emp.name.toLowerCase())
    );
  };

  const getRankTabLabel = (tab: string) => {
    switch (tab) {
      case "vendasNormais": return "Vendas Normais 👓";
      case "vendasFlex": return "Vendas Flex 🧪";
      case "embalagem": return "Embalagem 📦";
      case "pegada": return "Pegada 🦈";
      case "caixinhas": return "Caixinhas 🗳️";
      default: return "";
    }
  };

  const getRankTabColor = (tab: string) => {
    switch (tab) {
      case "vendasNormais": return "from-blue-500 to-indigo-600";
      case "vendasFlex": return "from-indigo-500 to-purple-600";
      case "embalagem": return "from-amber-500 to-orange-600";
      case "pegada": return "from-teal-500 to-emerald-600";
      case "caixinhas": return "from-rose-500 to-red-600";
      default: return "from-slate-500 to-slate-600";
    }
  };

  const getRankTabDesc = (tab: string) => {
    switch (tab) {
      case "vendasNormais": return "Ranking mensal de vendas convencionais no balcão e online.";
      case "vendasFlex": return "Desempenho em faturamento e conversões do setor de vendas Flex.";
      case "embalagem": return "Velocidade média, acerto de itens e zelo na expedição e fita.";
      case "pegada": return "Líderes de velocidade no recolhimento fino e coletas em lote.";
      case "caixinhas": return "Montagem de caixas térmicas de correio e abastecimento geral.";
      default: return "";
    }
  };

  // Get current active ranking list
  const currentRankingList = companyRankings?.[activeTab] || [];

  return (
    <div className="fade-up space-y-6 text-left">
      {/* Dynamic Ranking Notifications Feed */}
      {rankNotifications && rankNotifications.length > 0 && (
        <div className="rounded-2xl border p-4 bg-amber-950/20 border-amber-500/30 shadow-xl space-y-3 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />
          <div className="flex items-center justify-between">
            <h4 className="font-display text-xs font-bold text-amber-300 flex items-center gap-1.5 uppercase">
              <Sparkles size={14} className="text-amber-400 animate-pulse" /> Notificações Recentes do Ranking
            </h4>
            <span className="font-mono text-[8px] bg-amber-500/10 text-amber-300 px-2 py-0.5 rounded-full uppercase font-bold">Mural de Elite</span>
          </div>
          <div className="space-y-2.5 max-h-36 overflow-y-auto pr-1 divide-y divide-slate-800/40">
            {rankNotifications.map((notif: any) => (
              <div key={notif.id} className="pt-2 first:pt-0 flex gap-2.5 items-start">
                <span className="text-amber-400 shrink-0 mt-0.5">👑</span>
                <div className="flex-1 min-w-0">
                  <p className="font-body text-xs text-slate-100 font-medium leading-relaxed">{notif.message}</p>
                  <span className="font-mono text-[8px] text-slate-500 block mt-1">
                    {new Date(notif.createdAt).toLocaleDateString("pt-BR")} às {new Date(notif.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 1. DYNAMIC INDIVIDUAL COMPANY LEADERBOARDS (Vendas, Embalagem, Pegada...) */}
      <div className="space-y-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#F1ECDD] flex items-center gap-1.5 uppercase">
            <Trophy size={16} className="text-[#B8823F]" /> Placar de Líderes Marine Shop
          </h3>
          <p className="font-body text-[11px] text-[#8FA097]">Confira o topo de vendas, embalagem, caixinhas e velocidade de coletas</p>
        </div>

        {/* Dynamic Leaderboard Tabs */}
        <div className="flex gap-1 overflow-x-auto pb-1.5 border-b border-slate-800">
          {(["vendasNormais", "vendasFlex", "embalagem", "pegada", "caixinhas"] as const).map((tabKey) => (
            <button
              key={tabKey}
              onClick={() => setActiveTab(tabKey)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold whitespace-nowrap cursor-pointer transition-all ${
                activeTab === tabKey 
                  ? "bg-[#B8823F] text-white shadow-md scale-[1.02]" 
                  : "bg-slate-950/60 text-slate-400 hover:text-white"
              }`}
            >
              {getRankTabLabel(tabKey)}
            </button>
          ))}
        </div>

        {/* Active Leaderboard Body */}
        <div className="rounded-2xl border p-4 space-y-3 bg-[#0F172A]/72 border-[#1E293B]">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
            <div>
              <span className="font-display text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Categoria Ativa</span>
              <span className="font-display text-xs font-bold text-white uppercase">{getRankTabLabel(activeTab)}</span>
            </div>
            <span className="font-body text-[10px] text-slate-400 italic text-right max-w-[180px] leading-tight">
              {getRankTabDesc(activeTab)}
            </span>
          </div>

          <div className="space-y-2">
            {currentRankingList.length === 0 ? (
              <p className="font-body text-xs text-slate-500 italic text-center py-6">Nenhum recorde registrado nesta temporada.</p>
            ) : (
              currentRankingList.map((entry, idx) => {
                const isTop1 = idx === 0;
                const isTop2 = idx === 1;
                const isTop3 = idx === 2;

                const rankBg = isTop1 
                  ? "bg-gradient-to-r from-amber-950/40 via-slate-900/40 to-slate-900/40 border-amber-500/30"
                  : isTop2 
                    ? "bg-slate-900/60 border-slate-700/40"
                    : "bg-slate-900/30 border-transparent";

                const crownIcon = isTop1 ? "👑" : isTop2 ? "🥈" : isTop3 ? "🥉" : `${idx + 1}º`;

                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border transition-transform hover:translate-x-0.5 ${rankBg}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`font-mono text-xs font-black min-w-[20px] text-center ${isTop1 ? "text-amber-400" : isTop2 ? "text-slate-300" : isTop3 ? "text-amber-600" : "text-slate-500"}`}>
                        {crownIcon}
                      </span>
                      <span className="font-display text-xs font-bold text-white uppercase">{entry.name}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs font-bold text-[#B8823F] bg-[#B8823F]/10 px-2 py-0.5 rounded-md border border-[#B8823F]/20">
                        {entry.score}
                      </span>
                      {(() => {
                        const matchedEmp = findEmployeeByName(entry.name);
                        if (!matchedEmp) return null;
                        return (
                          <button
                            onClick={() => {
                              setSelectedCollab(matchedEmp);
                              setModalTab("profile");
                              setProvocSuccess(null);
                            }}
                            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-850 transition-colors cursor-pointer"
                            title="Ações do Colaborador"
                          >
                            <MoreVertical size={14} />
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Ranking de Atrasos do Mês */}
      <div className="space-y-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#F1ECDD] flex items-center gap-1.5 uppercase">
            <Clock size={16} className="text-[#B8823F]" /> Ranking de Atrasos do Mês ({MONTHS_BR[now.getMonth()]})
          </h3>
          <p className="font-body text-[11px] text-[#8FA097]">
            Frequência operacional dos colaboradores (quanto menos dias com atraso acima de 15 min de tolerância, melhor!)
          </p>
        </div>

        <div className="rounded-2xl border p-4 space-y-3 bg-[#0F172A]/72 border-[#1E293B]">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
            <div>
              <span className="font-display text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Classificação</span>
              <span className="font-display text-xs font-bold text-white uppercase">Assiduidade e Pontualidade</span>
            </div>
            <span className="font-body text-[10px] text-[#8FA097] text-right">
              Tolerância padrão: 15 min
            </span>
          </div>

          <div className="space-y-2">
            {sortedAtrasos.length === 0 ? (
              <p className="font-body text-xs text-slate-500 italic text-center py-6">Nenhum colaborador registrado no sistema.</p>
            ) : (
              sortedAtrasos.map((entry, idx) => {
                const isTop1 = idx === 0;
                const isTop2 = idx === 1;
                const isTop3 = idx === 2;

                const crownIcon = isTop1 ? "🥇" : isTop2 ? "🥈" : isTop3 ? "🥉" : `${idx + 1}º`;
                const rowBg = entry.lateDays === 0
                  ? "bg-gradient-to-r from-emerald-950/20 via-slate-900/40 to-slate-900/40 border-emerald-500/20"
                  : "bg-slate-900/30 border-transparent";

                return (
                  <div
                    key={entry.employee.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border transition-all hover:scale-[1.01] ${rowBg}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-black min-w-[20px] text-center text-slate-400">
                        {crownIcon}
                      </span>
                      <span className="text-sm shrink-0">{entry.employee.emoji}</span>
                      <div className="min-w-0">
                        <p className="font-display text-xs font-bold text-white uppercase truncate">{entry.employee.name}</p>
                        <p className="font-body text-[9px] text-[#8FA097]">
                          {entry.totalMinutes} min totais de atraso
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {entry.lateDays === 0 ? (
                        <span className="font-mono text-[9px] font-bold text-emerald-400 bg-emerald-950/50 px-2 py-1 rounded-md border border-emerald-800/30 uppercase tracking-wider animate-pulse">
                          Frequência Impecável ⚡
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] font-bold text-rose-400 bg-rose-950/40 px-2 py-0.5 rounded-md border border-rose-800/20">
                          {entry.lateDays} {entry.lateDays === 1 ? "dia atrasado" : "dias atrasados"}
                        </span>
                      )}
                      <button
                        onClick={() => {
                          setSelectedCollab(entry.employee);
                          setModalTab("profile");
                          setProvocSuccess(null);
                        }}
                        className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-850 transition-colors cursor-pointer"
                        title="Ações do Colaborador"
                      >
                        <MoreVertical size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* 2. RANKS BOARD OF AREAS */}
      <div className="space-y-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#F1ECDD] flex items-center gap-1.5 uppercase">
            <Trophy size={16} className="text-[#B8823F]" /> Pontuações das Áreas Marine Shop
          </h3>
          <p className="font-body text-[11px] text-[#8FA097]">Desempenho operacional acumulado das equipes</p>
        </div>

        <div className="rounded-2xl border bg-[#1D2620] border-[#33403A] p-4 space-y-4">
          {sortedRanks.map((rank, index) => {
            const maxScore = Math.max(...departmentRanks.map((r) => r.score), 1);
            const percentage = Math.round((rank.score / maxScore) * 100);
            
            // Choose position colors
            const placementColor = index === 0 ? "text-[#C9A227]" : index === 1 ? "text-[#C4D0C8]" : "text-[#B8823F]";
            const placementLabel = index === 0 ? "🥇 1º Lugar" : index === 1 ? "🥈 2º Lugar" : "🥉 3º Lugar";

            return (
              <div key={rank.id} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`font-mono text-xs font-bold ${placementColor}`}>{placementLabel}</span>
                    <h4 className="font-display text-xs font-bold text-[#F1ECDD]">{rank.name}</h4>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#7BA98A]">{rank.score} PTS</span>
                </div>

                <div className="w-full bg-[#161D19] h-2.5 rounded-full overflow-hidden border border-[#33403A]">
                  <div
                    className="h-full rounded-full transition-all duration-1000"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: index === 0 ? "#C9A227" : index === 1 ? "#8FA097" : "#B8823F",
                    }}
                  />
                </div>
                <p className="font-body text-[10px] text-[#8FA097] pl-1 leading-normal">{rank.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. ACHIEVEMENTS & MEDALS */}
      <div className="space-y-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#F1ECDD] flex items-center gap-1.5 uppercase">
            <Award size={16} className="text-[#B8823F]" /> Medalhas do Convés Marine Shop
          </h3>
          <p className="font-body text-[11px] text-[#8FA097]">Dedicação, zelo operacional e respeito às condutas 2025</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {ACHIEVEMENTS_LIST.map((ach) => (
            <div
              key={ach.id}
              className={`p-3.5 rounded-2xl border flex items-start gap-3 bg-[#1D2620] border-[#33403A] hover:border-[#B8823F]/20 transition-all`}
            >
              <div className="w-10 h-10 shrink-0 rounded-full border flex items-center justify-center text-xl bg-[#161D19] border-[#33403A]">
                {ach.emoji}
              </div>
              <div>
                <h4 className="font-display text-xs font-bold text-[#F1ECDD]">{ach.title}</h4>
                <p className="font-body text-[10px] text-[#8FA097] mt-0.5 leading-normal">{ach.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. BIRTHDAYS OF THE MONTH */}
      <div className="space-y-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#F1ECDD] flex items-center gap-1.5 uppercase">
            <Gift size={16} className="text-[#B8823F]" /> Aniversariantes do Mês ({MONTHS_BR[now.getMonth()]})
          </h3>
          <p className="font-body text-[11px] text-[#8FA097]">Comemore os aniversariantes de {MONTHS_BR[now.getMonth()]}</p>
        </div>

        <div className="rounded-2xl border bg-[#1D2620] border-[#33403A] p-4">
          {birthdayKids.length === 0 ? (
            <p className="font-body text-xs text-[#8FA097] text-center py-4">Nenhum colaborador faz aniversário este mês. 🎉</p>
          ) : (
            <div className="divide-y divide-[#33403A]/50 space-y-2.5">
              {birthdayKids.map((kid, idx) => {
                const isToday = kid.birthdayDay === now.getDate();
                return (
                  <div
                    key={kid.id}
                    className={`flex items-center justify-between pt-2.5 first:pt-0 ${
                      isToday ? "bg-[#B8823F]/10 p-2 rounded-xl border border-[#B8823F]/30" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl shrink-0">{kid.emoji}</span>
                      <div>
                        <p className="font-body text-xs font-semibold text-[#F1ECDD]">{kid.name}</p>
                        <p className="font-body text-[10px] text-[#8FA097]">Estagiário Marine Shop</p>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <span className="font-mono text-xs font-semibold text-[#B8823F]">
                        Dia {String(kid.birthdayDay).padStart(2, "0")}
                      </span>
                      {isToday && (
                        <span className="block font-mono text-[9px] font-bold text-[#C9A227] uppercase animate-pulse">
                          Hoje! 🎂🎈
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Collaborator Actions Modal */}
      <AnimatePresence>
        {selectedCollab && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020512]/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-w-md overflow-hidden bg-[#0D1527] border border-[#1E293B] rounded-3xl shadow-2xl"
            >
              {/* Modal header with avatar */}
              <div className="p-5 pb-4 bg-[#111A2E] border-b border-[#1E293B] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-3xl p-2 bg-[#090D1A] rounded-2xl border border-[#1E293B] select-none">
                    {selectedCollab.emoji}
                  </span>
                  <div>
                    <h4 className="font-display text-sm font-bold text-white uppercase tracking-wider">{selectedCollab.name}</h4>
                    <p className="text-[10px] text-slate-400 font-mono tracking-wider">
                      {selectedCollab.role === "funcionario" ? "Membro Funcionário 💼" : "Graduando Estagiário 🎓"} • {selectedCollab.department}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedCollab(null)}
                  className="p-1 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Tabs selector */}
              <div className="flex border-b border-[#1E293B] bg-[#090D1A] p-1">
                <button
                  onClick={() => { setModalTab("profile"); setProvocSuccess(null); }}
                  className={`flex-1 py-2 text-xs font-bold uppercase rounded-lg transition-all ${
                    modalTab === "profile" 
                      ? "bg-blue-600 text-white" 
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Ver Perfil 👤
                </button>
                <button
                  onClick={() => { setModalTab("provoke"); setProvocSuccess(null); }}
                  className={`flex-1 py-2 text-xs font-bold uppercase rounded-lg transition-all ${
                    modalTab === "provoke" 
                      ? "bg-blue-600 text-white" 
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Provocar / Incentivar 🔥
                </button>
              </div>

              {/* Content Panel */}
              <div className="p-5 min-h-[220px] flex flex-col justify-between">
                {provocSuccess ? (
                  <motion.div 
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex flex-col items-center justify-center text-center py-6 space-y-3"
                  >
                    <span className="text-5xl animate-bounce">{provocSuccess}</span>
                    <h5 className="font-display text-sm font-bold text-emerald-400 uppercase tracking-wider">Provocação Enviada!</h5>
                    <p className="text-xs text-slate-300 px-4 leading-normal">
                      A sua provocação foi postada no Canal Geral e registrada no painel de gamificação.
                    </p>
                  </motion.div>
                ) : modalTab === "profile" ? (
                  <div className="space-y-4">
                    {/* Stats Info Cards */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="bg-[#050814] p-3 rounded-2xl border border-[#1E293B]">
                        <p className="text-[9px] uppercase tracking-wider text-slate-400 font-mono">Apelido no Chat</p>
                        <p className="text-xs font-bold text-white mt-1">
                          {selectedCollab.nickname ? `"${selectedCollab.nickname}"` : "Sem apelido"}
                        </p>
                      </div>
                      <div className="bg-[#050814] p-3 rounded-2xl border border-[#1E293B]">
                        <p className="text-[9px] uppercase tracking-wider text-rose-400 font-mono">Status de Atraso</p>
                        {(() => {
                          const lateness = sortedAtrasos.find(s => s.employee.id === selectedCollab.id);
                          return (
                            <p className="text-xs font-bold text-white mt-1">
                              {lateness && lateness.lateDays > 0 
                                ? `${lateness.lateDays} dias (${lateness.totalMinutes}m)` 
                                : "Frequência Impecável ⚡"}
                            </p>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Fun Card with details */}
                    <div className="bg-[#050814] p-3.5 rounded-2xl border border-[#1E293B] space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#B8823F]">
                        <Star size={12} />
                        <span>Ficha Técnica Marine Shop</span>
                      </div>
                      <div className="text-[11px] text-slate-300 space-y-1.5 leading-relaxed font-body font-normal">
                        <p>🛶 <strong>Estação de Trabalho:</strong> Setor de {selectedCollab.department.toUpperCase()}</p>
                        <p>📅 <strong>Início da Jornada:</strong> 09:00 - Carga Padrão de Trabalho</p>
                        <p>🏆 <strong>Nível de Contribuição:</strong> Reconhecido pelo Convés Geral</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-[11px] text-slate-400 text-center">
                      Escolha um emoji para enviar uma provocação instantânea e bem-humorada a {selectedCollab.name}:
                    </p>

                    <div className="grid grid-cols-4 gap-3">
                      {[
                        { emoji: "🐢", label: "Devagar", msg: "Devagar e sempre! O casco da tartaruga é firme, mas o atraso tá grande!" },
                        { emoji: "🚀", label: "Rápido", msg: "Sua decolagem foi autorizada! Voando alto nos rankings da Marine!" },
                        { emoji: "🐔", label: "Medo", msg: "Ficou com medo da concorrência? Bota a cara para bater a meta!" },
                        { emoji: "⚡", label: "Raio", msg: "Ritmo de relâmpago! Produtividade a todo vapor, parabéns!" },
                        { emoji: "👑", label: "Rei", msg: "Respeite a coroa do líder do convés! O trono é merecido!" },
                        { emoji: "🤡", label: "Palhaço", msg: "Não brinca em serviço! O ranking de hoje não perdoa!" },
                        { emoji: "💀", label: "Caveira", msg: "Mergulhou fundo ou afundou? Vamos levantar esse ânimo!" },
                        { emoji: "💪", label: "Força", msg: "Zelo e força bruta na operação! Mostrando quem manda!" },
                      ].map((item) => (
                        <button
                          key={item.emoji}
                          onClick={() => {
                            if (onAddProvocation) {
                              onAddProvocation(
                                selectedCollab.name,
                                getRankTabLabel(activeTab) || "Geral",
                                item.msg,
                                item.emoji
                              );
                              setProvocSuccess(item.emoji);
                              setTimeout(() => {
                                setSelectedCollab(null);
                                setProvocSuccess(null);
                              }, 1600);
                            } else {
                              alert("Sistema de provocação temporariamente indisponível.");
                            }
                          }}
                          className="flex flex-col items-center justify-center p-2.5 bg-[#050814] hover:bg-[#111A2E] rounded-2xl border border-[#1E293B] hover:border-blue-500/35 transition-all cursor-pointer group"
                        >
                          <span className="text-2xl group-hover:scale-110 transition-transform">{item.emoji}</span>
                          <span className="text-[8px] text-slate-500 font-bold uppercase mt-1 tracking-wider">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer close option */}
                <div className="mt-5 pt-3 border-t border-[#1E293B] flex justify-end">
                  <button
                    onClick={() => setSelectedCollab(null)}
                    className="px-4 py-1.5 text-xs font-bold uppercase rounded-xl bg-slate-800 hover:bg-slate-700 text-white transition-all cursor-pointer"
                  >
                    {provocSuccess ? "Fechando..." : "Fechar"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
