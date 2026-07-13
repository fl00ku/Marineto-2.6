import React, { useState } from "react";
import { 
  BrainCircuit, Star, Save, Trash2, Shield, Edit3, Settings2, 
  UserPlus, UserMinus, AlertTriangle, Calendar, Clock, 
  Check, RefreshCw, Eye, Lock, Edit, AlertCircle, Ban, ArrowLeft, Key
} from "lucide-react";
import { BrainFact, DepartmentRank, Settings, Employee, Punch, CompanyRankings, TaskItem } from "../types";

interface AdminPanelProps {
  brainFacts: BrainFact[];
  departmentRanks: DepartmentRank[];
  settings: Settings;
  employees: Employee[];
  punches: Punch[];
  companyRankings: CompanyRankings;
  tasks?: TaskItem[];
  onAddBrainFact: (content: string) => void;
  onDeleteBrainFact: (id: string) => void;
  onUpdateRankScore: (name: string, score: number) => void;
  onUpdateSettings: (patch: Partial<Settings>) => void;
  onAddEmployee: (emp: Partial<Employee>) => void;
  onDeleteEmployee: (id: string) => void;
  onUpdateEmployee: (emp: Partial<Employee>) => void;
  onUpdateCompanyRankings: (rankings: CompanyRankings) => void;
  onUpdatePunch?: (id: string, ts: string, type?: string) => void;
  onDeletePunch?: (id: string) => void;
  onAddManualPunch?: (employeeId: string, type: string, ts: string) => void;
}

export default function AdminPanel({
  brainFacts,
  departmentRanks,
  settings,
  employees = [],
  punches = [],
  companyRankings,
  tasks = [],
  onAddBrainFact,
  onDeleteBrainFact,
  onUpdateRankScore,
  onUpdateSettings,
  onAddEmployee,
  onDeleteEmployee,
  onUpdateEmployee,
  onUpdateCompanyRankings,
  onUpdatePunch,
  onDeletePunch,
  onAddManualPunch,
}: AdminPanelProps) {
  // Tabs inside AdminPanel
  const [adminSubTab, setAdminSubTab] = useState<"team" | "reports" | "brain" | "rankings" | "productivity">("team");

  // Rankings editing states
  const [activeRankKey, setActiveRankKey] = useState<"vendasNormais" | "vendasFlex" | "embalagem" | "pegada" | "caixinhas">("vendasNormais");
  const [rankFormName, setRankFormName] = useState("");
  const [rankFormScore, setRankFormScore] = useState("");

  // Brain facts states
  const [newFact, setNewFact] = useState("");
  const [vendasScore, setVendasScore] = useState(departmentRanks.find(r => r.name === "Vendas")?.score || 0);
  const [embalagemScore, setEmbalagemScore] = useState(departmentRanks.find(r => r.name === "Embalagem")?.score || 0);
  const [pegadaScore, setPegadaScore] = useState(departmentRanks.find(r => r.name === "Pegada")?.score || 0);
  
  // Operational Settings states
  const [standardMinutes, setStandardMinutes] = useState(settings.defaultStandardMinutes);
  const [startTime, setStartTime] = useState(settings.defaultStartTime);
  const [isChatMuted, setIsChatMuted] = useState(settings.isChatMuted || false);

  // Employee creation/edit states
  const [isAddingEmployee, setIsAddingEmployee] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  
  // Employee form fields
  const [empName, setEmpName] = useState("");
  const [empEmoji, setEmpEmoji] = useState("👤");
  const [empDepartment, setEmpDepartment] = useState<"vendas" | "embalagem" | "pegada">("vendas");
  const [empBirthDay, setEmpBirthDay] = useState(1);
  const [empBirthMonth, setEmpBirthMonth] = useState(1);
  const [empBirthYear, setEmpBirthYear] = useState(2000);
  const [empPassword, setEmpPassword] = useState("");
  const [empRole, setEmpRole] = useState<"estagiario" | "funcionario">("estagiario");
  const [empNickname, setEmpNickname] = useState("");

  // Detailed report states
  const [selectedReportEmployeeId, setSelectedReportEmployeeId] = useState<string | null>(null);

  const toLocalDatetimeValue = (isoString: string) => {
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return "";
      const offset = d.getTimezoneOffset() * 60000;
      const local = new Date(d.getTime() - offset);
      return local.toISOString().slice(0, 16);
    } catch (e) {
      return "";
    }
  };

  // Calculate stats helper for employee
  const getEmployeeStats = (empId: string) => {
    const empPunches = punches.filter(p => p.employeeId === empId);
    
    // Group punches by calendar date
    const groups: Record<string, Punch[]> = {};
    empPunches.forEach(p => {
      const dateStr = p.ts.split("T")[0];
      if (!groups[dateStr]) groups[dateStr] = [];
      groups[dateStr].push(p);
    });

    const days = Object.keys(groups).sort();
    let totalWorkedMinutes = 0;
    let totalExpectedMinutes = 0;
    let totalLatenessMinutes = 0;

    const dailyDetails = days.map(day => {
      const dayPunches = groups[day].sort((a,b) => new Date(a.ts).getTime() - new Date(b.ts).getTime());
      
      const firstIn = dayPunches.find(p => p.type === "in");
      const lastOut = [...dayPunches].reverse().find(p => p.type === "out");

      // Calculate worked minutes for the day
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
      // If still active (and it's today)
      const isToday = day === new Date().toISOString().split("T")[0];
      if (activeIn && isToday) {
        workedMs += new Date().getTime() - activeIn.getTime();
      }

      const workedMinutes = workedMs / 1000 / 60;
      totalWorkedMinutes += workedMinutes;
      totalExpectedMinutes += settings.defaultStandardMinutes;

      // Calculate lateness compared to expected start time
      let latenessMinutes = 0;
      if (firstIn) {
        const expectedStr = settings.defaultStartTime || "08:00";
        const [expH, expM] = expectedStr.split(":").map(Number);
        const inDate = new Date(firstIn.ts);
        const inH = inDate.getHours();
        const inM = inDate.getMinutes();

        const expTotal = expH * 60 + expM;
        const actTotal = inH * 60 + inM;
        if (actTotal > expTotal) {
          latenessMinutes = actTotal - expTotal;
          totalLatenessMinutes += latenessMinutes;
        }
      }

      return {
        day,
        firstIn: firstIn ? new Date(firstIn.ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "-",
        lastOut: lastOut ? new Date(lastOut.ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "-",
        workedMinutes,
        latenessMinutes,
      };
    });

    const bankBalance = totalWorkedMinutes - totalExpectedMinutes;

    // Today's specific punches
    const todayStr = new Date().toISOString().split("T")[0];
    const todayPunches = groups[todayStr] || [];
    const todayFirstIn = todayPunches.find(p => p.type === "in");
    const todayLastOut = [...todayPunches].reverse().find(p => p.type === "out");
    let todayLateness = 0;
    if (todayFirstIn) {
      const expectedStr = settings.defaultStartTime || "08:00";
      const [expH, expM] = expectedStr.split(":").map(Number);
      const inDate = new Date(todayFirstIn.ts);
      const inH = inDate.getHours();
      const inM = inDate.getMinutes();
      const expTotal = expH * 60 + expM;
      const actTotal = inH * 60 + inM;
      if (actTotal > expTotal) todayLateness = actTotal - expTotal;
    }

    return {
      totalWorkedMinutes,
      totalExpectedMinutes,
      totalLatenessMinutes,
      bankBalance,
      dailyDetails,
      todayIn: todayFirstIn ? new Date(todayFirstIn.ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "-",
      todayOut: todayLastOut ? new Date(todayLastOut.ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "-",
      todayLateness,
    };
  };

  const handleAddFact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFact.trim()) return;
    onAddBrainFact(newFact.trim());
    setNewFact("");
  };

  const handleSaveRanks = () => {
    onUpdateRankScore("Vendas", vendasScore);
    onUpdateRankScore("Embalagem", embalagemScore);
    onUpdateRankScore("Pegada", pegadaScore);
    alert("Pontuações de áreas atualizadas com sucesso!");
  };

  const handleSaveSettings = () => {
    onUpdateSettings({
      defaultStandardMinutes: Number(standardMinutes),
      defaultStartTime: startTime,
      isChatMuted: isChatMuted,
    });
    alert("Parâmetros operacionais e chat salvos com sucesso!");
  };

  const handleEmployeeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName.trim() || !empDepartment) return;

    const payload: Partial<Employee> = {
      emoji: empEmoji,
      name: empName.trim(),
      department: empDepartment,
      birthdayDay: Number(empBirthDay),
      birthdayMonth: Number(empBirthMonth),
      birthdayYear: Number(empBirthYear),
      password: empPassword || undefined,
      role: empRole,
      nickname: empNickname.trim() || undefined,
    };

    if (editingEmployee) {
      payload.id = editingEmployee.id;
      onUpdateEmployee(payload);
      alert("Colaborador atualizado com sucesso!");
    } else {
      onAddEmployee(payload);
      alert("Novo colaborador adicionado!");
    }

    // Reset form
    setIsAddingEmployee(false);
    setEditingEmployee(null);
    setEmpName("");
    setEmpEmoji("👤");
    setEmpDepartment("vendas");
    setEmpBirthDay(1);
    setEmpBirthMonth(1);
    setEmpBirthYear(2000);
    setEmpPassword("");
    setEmpRole("estagiario");
    setEmpNickname("");
  };

  const startEditEmployee = (emp: Employee) => {
    setEditingEmployee(emp);
    setEmpName(emp.name);
    setEmpEmoji(emp.emoji || "👤");
    setEmpDepartment(emp.department);
    setEmpBirthDay(emp.birthdayDay || 1);
    setEmpBirthMonth(emp.birthdayMonth || 1);
    setEmpBirthYear(emp.birthdayYear || 2000);
    setEmpPassword(emp.password || "");
    setEmpRole(emp.role || "estagiario");
    setEmpNickname(emp.nickname || "");
    setIsAddingEmployee(true);
  };

  const toggleSuspended = (emp: Employee) => {
    const isNowSuspended = !emp.isSuspended;
    onUpdateEmployee({
      id: emp.id,
      name: emp.name,
      department: emp.department,
      isSuspended: isNowSuspended
    });
    alert(`Colaborador ${emp.name} está agora ${isNowSuspended ? "SUSPENSO" : "ATIVO"}.`);
  };

  const addWarning = (emp: Employee) => {
    const count = (emp.warningsCount || 0) + 1;
    onUpdateEmployee({
      id: emp.id,
      name: emp.name,
      department: emp.department,
      warningsCount: count
    });
    alert(`Advertência aplicada! ${emp.name} agora possui ${count} advertência(s).`);
  };

  const clearWarnings = (emp: Employee) => {
    onUpdateEmployee({
      id: emp.id,
      name: emp.name,
      department: emp.department,
      warningsCount: 0
    });
    alert(`Advertências limpas para ${emp.name}.`);
  };

  const deleteEmployeeCheck = (emp: Employee) => {
    if (confirm(`Excluir definitivamente ${emp.name}? Esta ação é irreversível!`)) {
      onDeleteEmployee(emp.id);
    }
  };

  const formatMinutes = (m: number) => {
    const isNegative = m < 0;
    const absM = Math.abs(m);
    const hrs = Math.floor(absM / 60);
    const mins = Math.round(absM % 60);
    return `${isNegative ? "-" : "+"}${hrs}h ${mins}m`;
  };

  return (
    <div className="fade-up space-y-6">
      {/* Admin Navigation Sub Header */}
      <div className="flex border-b border-[#1E293B] gap-2 p-1 bg-[#090D1A] rounded-xl overflow-x-auto">
        <button
          onClick={() => { setAdminSubTab("team"); setSelectedReportEmployeeId(null); }}
          className={`flex-1 min-w-[70px] py-2 text-center text-[11px] sm:text-xs font-semibold rounded-lg transition-colors cursor-pointer ${adminSubTab === "team" ? "bg-blue-600 text-white" : "text-[#94A3B8] hover:bg-[#1E293B]"}`}
        >
          Equipe ({employees.length})
        </button>
        <button
          onClick={() => { setAdminSubTab("reports"); }}
          className={`flex-1 min-w-[110px] py-2 text-center text-[11px] sm:text-xs font-semibold rounded-lg transition-colors cursor-pointer ${adminSubTab === "reports" ? "bg-blue-600 text-white" : "text-[#94A3B8] hover:bg-[#1E293B]"}`}
        >
          Banco & Frequência
        </button>
        <button
          onClick={() => { setAdminSubTab("brain"); }}
          className={`flex-1 min-w-[120px] py-2 text-center text-[11px] sm:text-xs font-semibold rounded-lg transition-colors cursor-pointer ${adminSubTab === "brain" ? "bg-blue-600 text-white" : "text-[#94A3B8] hover:bg-[#1E293B]"}`}
        >
          IA & Configurações
        </button>
        <button
          onClick={() => { setAdminSubTab("rankings"); }}
          className={`flex-1 min-w-[70px] py-2 text-center text-[11px] sm:text-xs font-semibold rounded-lg transition-colors cursor-pointer ${adminSubTab === "rankings" ? "bg-blue-600 text-white" : "text-[#94A3B8] hover:bg-[#1E293B]"}`}
        >
          Rankings
        </button>
        <button
          onClick={() => { setAdminSubTab("productivity"); }}
          className={`flex-1 min-w-[100px] py-2 text-center text-[11px] sm:text-xs font-semibold rounded-lg transition-colors cursor-pointer ${adminSubTab === "productivity" ? "bg-blue-600 text-white" : "text-[#94A3B8] hover:bg-[#1E293B]"}`}
        >
          Produtividade ⚡
        </button>
      </div>

      {/* SUB-TAB 1: TEAM MANAGEMENT */}
      {adminSubTab === "team" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-display text-sm font-semibold text-white">Controle de Colaboradores</h3>
              <p className="text-[10px] text-[#94A3B8]">Adicione, remova, edite, dê advertência ou suspenda funcionários.</p>
            </div>
            {!isAddingEmployee && (
              <button
                onClick={() => {
                  setEditingEmployee(null);
                  setEmpName("");
                  setEmpEmoji("👤");
                  setEmpDepartment("vendas");
                  setEmpBirthDay(1);
                  setEmpBirthMonth(1);
                  setEmpBirthYear(2000);
                  setEmpPassword("");
                  setIsAddingEmployee(true);
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
              >
                <UserPlus size={14} /> Novo Colaborador
              </button>
            )}
          </div>

          {/* Form Create/Edit */}
          {isAddingEmployee && (
            <form onSubmit={handleEmployeeSubmit} className="bg-[#0D1527] border border-[#1E293B] rounded-2xl p-4 space-y-4 fade-up">
              <div className="flex justify-between items-center border-b border-[#1E293B] pb-2">
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <Edit size={14} className="text-blue-500" />
                  {editingEmployee ? "Editar Cadastro" : "Cadastrar Novo Colaborador"}
                </span>
                <button
                  type="button"
                  onClick={() => setIsAddingEmployee(false)}
                  className="text-xs text-[#94A3B8] hover:text-white"
                >
                  Cancelar
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-[#94A3B8] uppercase">Nome Completo</label>
                  <input
                    type="text"
                    required
                    value={empName}
                    onChange={(e) => setEmpName(e.target.value)}
                    placeholder="Ex: Khauan Araújo dos Santos"
                    className="w-full mt-1 text-xs rounded-lg px-3 py-2 bg-[#050814] text-white border border-[#1E293B]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-[#94A3B8] uppercase">Emoji</label>
                    <input
                      type="text"
                      required
                      maxLength={4}
                      value={empEmoji}
                      onChange={(e) => setEmpEmoji(e.target.value)}
                      placeholder="🧢"
                      className="w-full mt-1 text-center text-xs rounded-lg px-3 py-2 bg-[#050814] text-white border border-[#1E293B]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-[#94A3B8] uppercase">Setor</label>
                    <select
                      value={empDepartment}
                      onChange={(e: any) => setEmpDepartment(e.target.value)}
                      className="w-full mt-1 text-xs rounded-lg px-3 py-2 bg-[#050814] text-white border border-[#1E293B]"
                    >
                      <option value="vendas">Vendas</option>
                      <option value="embalagem">Embalagem</option>
                      <option value="pegada">Pegada</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Cargo and Apelido additions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-[#94A3B8] uppercase">Cargo</label>
                  <select
                    value={empRole}
                    onChange={(e: any) => setEmpRole(e.target.value)}
                    className="w-full mt-1 text-xs rounded-lg px-3 py-2 bg-[#050814] text-white border border-[#1E293B]"
                  >
                    <option value="estagiario">Estagiário 🎓</option>
                    <option value="funcionario">Funcionário 💼</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] text-[#94A3B8] uppercase">Apelido (Para o Chat)</label>
                  <input
                    type="text"
                    value={empNickname}
                    onChange={(e) => setEmpNickname(e.target.value)}
                    placeholder="Ex: Juni, Guto... (Em branco usa nome completo)"
                    className="w-full mt-1 text-xs rounded-lg px-3 py-2 bg-[#050814] text-white border border-[#1E293B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-[#94A3B8] uppercase">Data de Nascimento (Senha Inicial)</label>
                  <div className="grid grid-cols-3 gap-2 mt-1">
                    <input
                      type="number"
                      required
                      min={1}
                      max={31}
                      placeholder="Dia"
                      value={empBirthDay}
                      onChange={(e) => setEmpBirthDay(Number(e.target.value))}
                      className="text-center text-xs rounded-lg py-2 bg-[#050814] text-white border border-[#1E293B]"
                    />
                    <input
                      type="number"
                      required
                      min={1}
                      max={12}
                      placeholder="Mês"
                      value={empBirthMonth}
                      onChange={(e) => setEmpBirthMonth(Number(e.target.value))}
                      className="text-center text-xs rounded-lg py-2 bg-[#050814] text-white border border-[#1E293B]"
                    />
                    <input
                      type="number"
                      required
                      min={1950}
                      max={2030}
                      placeholder="Ano"
                      value={empBirthYear}
                      onChange={(e) => setEmpBirthYear(Number(e.target.value))}
                      className="text-center text-xs rounded-lg py-2 bg-[#050814] text-white border border-[#1E293B]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-[#94A3B8] uppercase">Senha Customizada (Opcional)</label>
                  <input
                    type="password"
                    value={empPassword}
                    onChange={(e) => setEmpPassword(e.target.value)}
                    placeholder="Se vazio, padrão: DDMMAAAA"
                    className="w-full mt-1 text-xs rounded-lg px-3 py-2 bg-[#050814] text-white border border-[#1E293B]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
              >
                {editingEmployee ? "Salvar Alterações" : "Efetuar Cadastro"}
              </button>
            </form>
          )}

          {/* List Collaborators */}
          <div className="grid grid-cols-1 gap-3.5">
            {employees.map((emp) => {
              const bday = `${String(emp.birthdayDay).padStart(2, "0")}/${String(emp.birthdayMonth).padStart(2, "0")}/${emp.birthdayYear || "2004"}`;
              const defaultPass = `${String(emp.birthdayDay).padStart(2, "0")}${String(emp.birthdayMonth).padStart(2, "0")}${emp.birthdayYear || "2004"}`;
              return (
                <div 
                  key={emp.id} 
                  className={`bg-[#111A2E] border rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${emp.isSuspended ? "border-red-900 bg-red-950/20" : "border-[#1E293B]"}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl select-none">{emp.emoji}</span>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{emp.name}</span>
                        {emp.isSuspended && (
                          <span className="bg-red-950 border border-red-500 text-red-400 text-[8px] px-1.5 py-0.5 rounded-full font-bold">
                            SUSPENSO
                          </span>
                        )}
                        {(emp.warningsCount || 0) > 0 && (
                          <span className="bg-amber-950 border border-amber-500 text-amber-400 text-[8px] px-1.5 py-0.5 rounded-full font-bold">
                            ⚠️ {emp.warningsCount} ADVS
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-[#94A3B8]">
                        Nasc: <span className="text-slate-300">{bday}</span>
                      </p>
                      <p className="text-[9px] text-slate-500 flex items-center gap-1">
                        <Lock size={10} /> Senha: ••••••••
                      </p>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="flex flex-wrap items-center gap-1.5 justify-end">
                    <button
                      onClick={() => startEditEmployee(emp)}
                      className="p-1.5 rounded-lg bg-[#1E293B] text-blue-400 hover:bg-[#334155] transition-colors cursor-pointer"
                      title="Editar cadastro / emoji"
                    >
                      <Edit size={13} />
                    </button>

                    <button
                      onClick={() => {
                        const defaultPass = `${String(emp.birthdayDay).padStart(2, "0")}${String(emp.birthdayMonth).padStart(2, "0")}${emp.birthdayYear || "2004"}`;
                        const newPass = prompt(`Resetar senha para ${emp.name}.\n\nDigite a nova senha desejada:\n(Deixe em branco para usar o padrão DDMMAAAA: ${defaultPass})`);
                        if (newPass !== null) {
                          const passwordToSet = newPass.trim() || defaultPass;
                          onUpdateEmployee({
                            id: emp.id,
                            password: passwordToSet
                          });
                          alert(`Senha de ${emp.name} resetada com sucesso para: ${passwordToSet}`);
                        }
                      }}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1C2541]/80 border border-blue-500/20 text-blue-300 hover:bg-[#1C2541] hover:border-blue-500/40 transition-all text-[9px] font-bold cursor-pointer active:scale-95"
                      title="Resetar Senha do Colaborador"
                    >
                      <Key size={11} className="text-[#B8823F]" /> Resetar Senha
                    </button>

                    <button
                      onClick={() => addWarning(emp)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-950 border border-amber-900/50 text-amber-400 hover:bg-amber-900/30 transition-colors text-[9px] font-bold cursor-pointer"
                      title="Dar Advertência"
                    >
                      <AlertCircle size={11} /> +1 Adv
                    </button>

                    {(emp.warningsCount || 0) > 0 && (
                      <button
                        onClick={() => clearWarnings(emp)}
                        className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors text-[9px] font-bold cursor-pointer"
                        title="Zerar Advertências"
                      >
                        Limpar Advs
                      </button>
                    )}

                    <button
                      onClick={() => toggleSuspended(emp)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[9px] font-bold transition-colors cursor-pointer ${emp.isSuspended ? "bg-green-950 text-green-400 border border-green-900" : "bg-red-950 text-red-400 border border-red-900"}`}
                      title={emp.isSuspended ? "Reativar Colaborador" : "Suspender Colaborador"}
                    >
                      <Ban size={11} /> {emp.isSuspended ? "Ativar" : "Suspender"}
                    </button>

                    <button
                      onClick={() => deleteEmployeeCheck(emp)}
                      className="p-1.5 rounded-lg bg-red-950/40 border border-red-900/30 text-red-400 hover:bg-red-900/60 transition-colors cursor-pointer"
                      title="Excluir Colaborador"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: HOURS BANK & LATENESS REPORT */}
      {adminSubTab === "reports" && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5">
            <Clock size={16} className="text-blue-400" />
            <h3 className="font-display text-sm font-semibold text-white">Relatório Geral e Banco de Horas</h3>
          </div>
          <p className="text-[10px] text-[#94A3B8]">
            Banco de horas calculado com base na jornada de {settings.defaultStandardMinutes} min/dia. Tempo de atraso é calculado a partir de {settings.defaultStartTime || "08:00"}.
          </p>

          {/* Details for a specific employee if selected */}
          {selectedReportEmployeeId ? (
            <div className="bg-[#0D1527] border border-[#1E293B] rounded-2xl p-4 space-y-4 fade-up">
              <button
                onClick={() => setSelectedReportEmployeeId(null)}
                className="flex items-center gap-1.5 text-xs font-bold text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                <ArrowLeft size={14} /> Voltar à lista geral
              </button>

              {(() => {
                const emp = employees.find(e => e.id === selectedReportEmployeeId);
                if (!emp) return <p className="text-xs text-red-400">Funcionário não encontrado.</p>;
                const stats = getEmployeeStats(emp.id);

                return (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-3xl">{emp.emoji}</span>
                      <div>
                        <h4 className="text-xs font-bold text-white">{emp.name}</h4>
                        <p className="text-[10px] text-[#94A3B8]">Detalhamento diário de presença e banco</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-[#050814] p-3 rounded-xl text-center border border-[#1E293B]">
                      <div>
                        <span className="block text-[8px] text-[#94A3B8] uppercase">Saldo Total Banco</span>
                        <span className={`text-xs font-bold font-mono ${stats.bankBalance >= 0 ? "text-green-400" : "text-red-400"}`}>
                          {formatMinutes(stats.bankBalance)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[8px] text-[#94A3B8] uppercase">Atraso Acumulado</span>
                        <span className="text-xs font-bold font-mono text-amber-400">
                          {stats.totalLatenessMinutes} min
                        </span>
                      </div>
                      <div>
                        <span className="block text-[8px] text-[#94A3B8] uppercase">Horas Trabalhadas</span>
                        <span className="text-xs font-bold font-mono text-slate-300">
                          {(stats.totalWorkedMinutes / 60).toFixed(1)}h
                        </span>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[10px] border-collapse">
                        <thead>
                          <tr className="border-b border-[#1E293B] text-[#94A3B8]">
                            <th className="py-2">Data</th>
                            <th className="py-2 text-center">Entrada</th>
                            <th className="py-2 text-center">Saída</th>
                            <th className="py-2 text-right">Atraso</th>
                            <th className="py-2 text-right">Trabalhado</th>
                          </tr>
                        </thead>
                        <tbody>
                          {stats.dailyDetails.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-4 text-center text-[#94A3B8] italic">
                                Sem registros de ponto.
                              </td>
                            </tr>
                          ) : (
                            stats.dailyDetails.map(row => (
                              <tr key={row.day} className="border-b border-[#1E293B]/40 text-slate-300">
                                <td className="py-2 font-mono">{row.day}</td>
                                <td className="py-2 text-center font-mono text-slate-400">{row.firstIn}</td>
                                <td className="py-2 text-center font-mono text-slate-400">{row.lastOut}</td>
                                <td className="py-2 text-right font-mono text-amber-400">{row.latenessMinutes > 0 ? `${row.latenessMinutes}m` : "-"}</td>
                                <td className="py-2 text-right font-mono text-green-400">{(row.workedMinutes / 60).toFixed(1)}h</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* AJUSTAR BATIDAS FORM AND HISTORIC */}
                    {(() => {
                      const rawEmpPunches = punches
                        .filter(p => p.employeeId === emp.id)
                        .sort((a,b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());

                      return (
                        <div className="mt-6 pt-6 border-t border-slate-800 space-y-4">
                          <div className="flex items-center gap-1.5">
                            <Settings2 size={15} className="text-[#B8823F]" />
                            <h5 className="font-display text-xs font-semibold text-white uppercase">Ajustar Registro de Batidas (Pontos)</h5>
                          </div>
                          <p className="text-[10px] text-[#8FA097]">
                            Adicione, edite ou exclua registros de ponto individuais para corrigir erros de batida, faltas de registro ou divergências de atrasos e rankings.
                          </p>

                          {/* 1. Insert New Manual Punch Form */}
                          <div className="bg-[#050814] p-3 rounded-xl border border-[#1E293B] space-y-3">
                            <p className="text-[10px] font-bold text-slate-300 uppercase">➕ Inserir Ponto Manual (Correção)</p>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                              <div>
                                <label className="block text-[8px] text-[#94A3B8] uppercase">Tipo de Registro</label>
                                <select
                                  id="manualPunchType"
                                  className="w-full mt-1 text-xs rounded-lg px-2 py-1.5 bg-[#0D1527] text-white border border-[#1E293B]"
                                >
                                  <option value="in">Entrada 📥</option>
                                  <option value="out">Saída 📤</option>
                                  <option value="lunch_start">Almoço Início 🍱</option>
                                  <option value="lunch_end">Almoço Retorno 🍔</option>
                                  <option value="break_start">Pausa Início 📱</option>
                                  <option value="break_end">Pausa Retorno 💻</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[8px] text-[#94A3B8] uppercase">Data e Hora</label>
                                <input
                                  type="datetime-local"
                                  id="manualPunchTime"
                                  defaultValue={toLocalDatetimeValue(new Date().toISOString())}
                                  className="w-full mt-1 text-xs rounded-lg px-2 py-1.5 bg-[#0D1527] text-white border border-[#1E293B]"
                                />
                              </div>
                              <button
                                onClick={() => {
                                  const typeEl = document.getElementById("manualPunchType") as HTMLSelectElement;
                                  const timeEl = document.getElementById("manualPunchTime") as HTMLInputElement;
                                  if (typeEl && timeEl && timeEl.value) {
                                    onAddManualPunch?.(emp.id, typeEl.value, new Date(timeEl.value).toISOString());
                                    alert("Ponto manual inserido com sucesso!");
                                  } else {
                                    alert("Preencha a data e hora do ponto!");
                                  }
                                }}
                                className="py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-bold transition-colors cursor-pointer text-center"
                              >
                                Inserir Batida
                              </button>
                            </div>
                          </div>

                          {/* 2. List and Edit Existing Punches */}
                          <div className="space-y-2">
                            <p className="text-[10px] font-bold text-slate-300 uppercase">📝 Histórico de Batidas do Colaborador ({rawEmpPunches.length})</p>
                            {rawEmpPunches.length === 0 ? (
                              <p className="text-[10px] text-slate-500 italic text-center py-4">Nenhuma batida registrada.</p>
                            ) : (
                              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                                {rawEmpPunches.map(p => {
                                  return (
                                    <div key={p.id} className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between p-2 rounded-lg bg-[#0D1527]/60 border border-[#1E293B]/60 gap-2">
                                      <div className="flex items-center gap-2 flex-1 min-w-0">
                                        <span className="font-mono text-[9px] bg-[#050814] text-slate-300 px-1.5 py-0.5 rounded border border-[#1E293B]">
                                          ID: {p.id}
                                        </span>
                                        <select
                                          defaultValue={p.type}
                                          onChange={(e) => {
                                            onUpdatePunch?.(p.id, p.ts, e.target.value);
                                          }}
                                          className="text-[10px] rounded px-1.5 py-0.5 bg-[#050814] text-white border border-[#1E293B] outline-none font-bold"
                                        >
                                          <option value="in">Entrada</option>
                                          <option value="out">Saída</option>
                                          <option value="lunch_start">Almoço Início</option>
                                          <option value="lunch_end">Almoço Retorno</option>
                                          <option value="break_start">Pausa Início</option>
                                          <option value="break_end">Pausa Retorno</option>
                                        </select>
                                      </div>

                                      <div className="flex items-center gap-2">
                                        <input
                                          type="datetime-local"
                                          defaultValue={toLocalDatetimeValue(p.ts)}
                                          onChange={(e) => {
                                            if (e.target.value) {
                                              onUpdatePunch?.(p.id, new Date(e.target.value).toISOString(), p.type);
                                            }
                                          }}
                                          className="text-[10px] rounded px-2 py-0.5 bg-[#050814] text-white border border-[#1E293B] font-mono"
                                        />

                                        <button
                                          onClick={() => {
                                            if (confirm("Excluir este registro de ponto definitivamente?")) {
                                              onDeletePunch?.(p.id);
                                            }
                                          }}
                                          className="p-1 rounded bg-red-950/40 text-red-400 hover:bg-red-500/20 border border-red-800/20 transition-colors cursor-pointer"
                                          title="Excluir batida"
                                        >
                                          <Trash2 size={11} />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Gráfico Comparativo do Banco de Horas da Equipe */}
              <div className="bg-[#0B132B] border border-[#1E293B] rounded-2xl p-5 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-display text-xs font-bold text-white uppercase tracking-wider">
                      📊 Gráfico de Banco de Horas da Equipe
                    </h4>
                    <p className="text-[10px] text-[#94A3B8]">
                      Saldo total acumulado de cada colaborador em horas extras/atrasos
                    </p>
                  </div>
                </div>

                <div className="space-y-3.5 pt-2">
                  {employees.map(emp => {
                    const stats = getEmployeeStats(emp.id);
                    const balanceHours = stats.bankBalance / 60;
                    const isPositive = balanceHours >= 0;
                    
                    // Scale relative to highest absolute balance (min 5 hours for nice visualization)
                    const maxVal = Math.max(5, ...employees.map(e => Math.abs(getEmployeeStats(e.id).bankBalance / 60)));
                    const percentage = Math.min(100, (Math.abs(balanceHours) / maxVal) * 100);

                    return (
                      <div key={emp.id} className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                        {/* Employee Name & Emoji */}
                        <div className="w-full sm:w-32 flex items-center gap-2 font-semibold text-slate-300 shrink-0">
                          <span className="text-lg select-none">{emp.emoji}</span>
                          <span className="truncate max-w-[100px] uppercase text-[10px] tracking-wide">{emp.name.split(" ")[0]}</span>
                        </div>

                        {/* Visual Bi-directional Bar Container */}
                        <div className="flex-1 bg-[#050814]/80 h-7 rounded-xl border border-[#1E293B] relative overflow-hidden flex items-center">
                          {/* Center 0 reference line */}
                          <div className="absolute top-0 bottom-0 left-1/2 w-[1.5px] bg-slate-700/60 z-20" />
                          
                          {isPositive ? (
                            // Positive green bar extending rightward from center (width: percentage / 2)
                            <div 
                              className="absolute top-1 bottom-1 left-1/2 rounded-r-md bg-gradient-to-r from-emerald-600/30 to-emerald-500/80 border-r border-emerald-400/80 shadow-[0_0_8px_rgba(16,185,129,0.3)] transition-all duration-700"
                              style={{ width: `${percentage / 2}%` }}
                            />
                          ) : (
                            // Negative red bar extending leftward from center
                            <div 
                              className="absolute top-1 bottom-1 right-1/2 rounded-l-md bg-gradient-to-l from-rose-600/30 to-rose-500/80 border-l border-rose-400/80 shadow-[0_0_8px_rgba(244,63,94,0.3)] transition-all duration-700"
                              style={{ width: `${percentage / 2}%` }}
                            />
                          )}

                          {/* Time label overlay */}
                          <div className={`w-full flex justify-between items-center px-3 font-mono text-[10px] z-30 ${isPositive ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}`}>
                            <span className={isPositive ? 'ml-auto' : 'mr-auto'}>
                              {balanceHours >= 0 ? "+" : ""}{balanceHours.toFixed(1)}h
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Legend and stats scale */}
                <div className="flex gap-4 items-center justify-center pt-3 text-[10px] border-t border-[#1E293B]/60">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded bg-rose-500 inline-block animate-pulse" />
                    <span className="text-[#94A3B8]">Saldo Devedor (-)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded bg-emerald-500 inline-block" />
                    <span className="text-[#94A3B8]">Saldo Credor (+)</span>
                  </div>
                  <div className="text-[9px] text-slate-500 font-mono">
                    Eixo Central = Saldo Zerado (Jornada Padrão Cumprida)
                  </div>
                </div>
              </div>

              {/* General grid/table of employees frequency */}
              <div className="bg-[#0D1527] border border-[#1E293B] rounded-2xl overflow-hidden">
                <div className="p-3 bg-[#111A2E] border-b border-[#1E293B] flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Quadro Geral de Frequência</span>
                  <span className="text-[9px] font-bold text-blue-400 uppercase">Hoje: {new Date().toLocaleDateString("pt-BR")}</span>
                </div>

                <div className="divide-y divide-[#1E293B] max-h-96 overflow-y-auto">
                  {employees.map(emp => {
                    const stats = getEmployeeStats(emp.id);
                    return (
                      <div key={emp.id} className="p-3 hover:bg-[#111A2E]/50 flex items-center justify-between gap-3 text-xs transition-colors">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xl select-none">{emp.emoji}</span>
                          <div>
                            <span className="font-bold text-white block leading-tight">{emp.name.split(" ")[0]} {emp.name.split(" ").slice(-1)[0]}</span>
                            <span className="text-[9px] text-[#94A3B8]">
                              Hoje: In: <span className="font-mono text-slate-300">{stats.todayIn}</span> | Out: <span className="font-mono text-slate-300">{stats.todayOut}</span>
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-right">
                          {stats.todayLateness > 0 && (
                            <div className="hidden sm:block">
                              <span className="block text-[8px] text-amber-500 uppercase">Atraso Hoje</span>
                              <span className="font-mono text-[10px] font-bold text-amber-400">
                                {stats.todayLateness} min
                              </span>
                            </div>
                          )}

                          <div>
                            <span className="block text-[8px] text-[#94A3B8] uppercase">Banco de Horas</span>
                            <span className={`font-mono text-[10px] font-bold ${stats.bankBalance >= 0 ? "text-green-400" : "text-red-400"}`}>
                              {formatMinutes(stats.bankBalance)}
                            </span>
                          </div>

                          <button
                            onClick={() => setSelectedReportEmployeeId(emp.id)}
                            className="p-1.5 rounded-lg bg-[#1E293B] hover:bg-blue-600/20 text-blue-400 transition-colors cursor-pointer"
                            title="Ver espelho de ponto completo"
                          >
                            <Eye size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: BRAIN TRAINING & GENERAL SETTINGS */}
      {adminSubTab === "brain" && (
        <div className="space-y-6">
          {/* BRAIN TRAINING CARD */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5">
              <BrainCircuit size={16} className="text-blue-400" />
              <h3 className="font-display text-sm font-semibold text-white">Cérebro Inteligente do Marineto</h3>
            </div>
            <p className="text-[10px] text-[#94A3B8]">
              Adicione instruções, diretrizes ou segredos sobre a Marine Shop que o Marineto IA memorizará e usará para responder dúvidas de funcionários por voz!
            </p>

            <div className="rounded-2xl border bg-[#0D1527] border-[#1E293B] p-4 space-y-4">
              <form onSubmit={handleAddFact} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newFact}
                  onChange={(e) => setNewFact(e.target.value)}
                  placeholder="Ex: No setor de Pegada, todo pallet deve conter tag flex."
                  className="flex-1 text-xs rounded-lg px-3 py-2 outline-none bg-[#050814] text-white border border-[#1E293B] placeholder-[#8FA097]/40"
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors shrink-0 cursor-pointer"
                >
                  Ensinar IA
                </button>
              </form>

              {/* List of currently trained memories */}
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {brainFacts.length === 0 ? (
                  <p className="text-[10px] text-[#94A3B8] italic text-center py-2">
                    Nenhuma diretriz neural customizada ainda. Insira uma acima!
                  </p>
                ) : (
                  brainFacts.map((fact) => (
                    <div
                      key={fact.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-[#050814] border border-[#1E293B] text-xs"
                    >
                      <span className="text-[11px] text-slate-300 flex-1 mr-3 leading-normal">
                        💡 {fact.content}
                      </span>
                      <button
                        onClick={() => onDeleteBrainFact(fact.id)}
                        className="p-1 rounded text-red-400 hover:bg-red-950/40 transition-colors shrink-0 cursor-pointer"
                        title="Remover lembrança"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* AREA RANK SCORES ADJUSTMENT */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5">
              <Star size={16} className="text-amber-500" />
              <h3 className="font-display text-sm font-semibold text-white">Ajuste de Pontuação dos Setores</h3>
            </div>
            <p className="text-[10px] text-[#94A3B8]">
              Atualize as pontuações gerais do ranking de coletas e expedição das áreas.
            </p>

            <div className="rounded-2xl border bg-[#0D1527] border-[#1E293B] p-4 space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] text-[#94A3B8] uppercase">Vendas</label>
                  <input
                    type="number"
                    value={vendasScore}
                    onChange={(e) => setVendasScore(Number(e.target.value))}
                    className="w-full mt-1 font-mono text-xs rounded-lg px-2.5 py-2 outline-none bg-[#050814] text-white border border-[#1E293B]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-[#94A3B8] uppercase">Embalagem</label>
                  <input
                    type="number"
                    value={embalagemScore}
                    onChange={(e) => setEmbalagemScore(Number(e.target.value))}
                    className="w-full mt-1 font-mono text-xs rounded-lg px-2.5 py-2 outline-none bg-[#050814] text-white border border-[#1E293B]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-[#94A3B8] uppercase">Pegada</label>
                  <input
                    type="number"
                    value={pegadaScore}
                    onChange={(e) => setPegadaScore(Number(e.target.value))}
                    className="w-full mt-1 font-mono text-xs rounded-lg px-2.5 py-2 outline-none bg-[#050814] text-white border border-[#1E293B]"
                  />
                </div>
              </div>

              <button
                onClick={handleSaveRanks}
                className="w-full py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Save size={14} /> Atualizar Placar Geral
              </button>
            </div>
          </div>

          {/* BUSINESS RULES DEFAULTS */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5">
              <Settings2 size={16} className="text-blue-400" />
              <h3 className="font-display text-sm font-semibold text-white">Parâmetros Padrão da Empresa</h3>
            </div>
            <p className="text-[10px] text-[#94A3B8]">
              Configurações gerais de expediente usadas para o cálculo automático de atrasos, banco de horas e permissões do Chat Geral.
            </p>

            <div className="rounded-2xl border bg-[#0D1527] border-[#1E293B] p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-[#94A3B8] uppercase">Jornada Padrão (minutos)</label>
                  <input
                    type="number"
                    value={standardMinutes}
                    onChange={(e) => setStandardMinutes(Number(e.target.value))}
                    placeholder="Ex: 360 para 6 horas"
                    className="w-full mt-1 font-mono text-xs rounded-lg px-2.5 py-2 outline-none bg-[#050814] text-white border border-[#1E293B]"
                  />
                  <span className="text-[9px] text-[#94A3B8]/80 block mt-1">
                    = {(standardMinutes / 60).toFixed(1)} horas diárias
                  </span>
                </div>

                <div>
                  <label className="block text-[10px] text-[#94A3B8] uppercase">Entrada Esperada (H:MM)</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full mt-1 font-mono text-xs rounded-lg px-2.5 py-2 outline-none bg-[#050814] text-white border border-[#1E293B]"
                  />
                </div>
              </div>

              {/* Chat Silencing Checkbox */}
              <div className="border-t border-[#1E293B] pt-4 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-white block">Silenciar Chat Geral para Colaboradores</span>
                  <span className="text-[9px] text-[#94A3B8]">Quando ativo, apenas administradores/supervisores podem mandar mensagens.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsChatMuted(!isChatMuted)}
                  className={`w-12 h-6 rounded-full transition-colors relative ${isChatMuted ? "bg-red-600" : "bg-slate-700"} cursor-pointer`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${isChatMuted ? "translate-x-7" : "translate-x-1"}`} />
                </button>
              </div>

              <button
                onClick={handleSaveSettings}
                className="w-full py-2 rounded-lg text-xs font-semibold bg-slate-800 text-white hover:bg-slate-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Save size={14} /> Salvar Parâmetros Gerais
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: COMPANY RANKINGS */}
      {adminSubTab === "rankings" && (
        <div className="space-y-4">
          <div>
            <h3 className="font-display text-sm font-semibold text-white">Editar Rankings de Colaboradores</h3>
            <p className="text-[10px] text-[#94A3B8]">Edite a lista de vendas, embalagem e pegada exibida no Placar Geral.</p>
          </div>

          <div className="rounded-2xl border bg-[#0D1527] border-[#1E293B] p-4 space-y-4">
            {/* Pick Ranking to edit */}
            <div className="flex gap-1.5 overflow-x-auto pb-1.5 border-b border-slate-800">
              {(["vendasNormais", "vendasFlex", "embalagem", "pegada", "caixinhas"] as const).map((rKey) => {
                const labels: Record<string, string> = {
                  vendasNormais: "Vendas Normais 👓",
                  vendasFlex: "Vendas Flex 🧪",
                  embalagem: "Embalagem 📦",
                  pegada: "Pegada 🦈",
                  caixinhas: "Caixinhas 🗳️",
                };
                return (
                  <button
                    key={rKey}
                    onClick={() => setActiveRankKey(rKey)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      activeRankKey === rKey ? "bg-[#B8823F] text-white" : "bg-[#090D1A] text-slate-400 hover:text-white"
                    }`}
                  >
                    {labels[rKey]}
                  </button>
                );
              })}
            </div>

            {/* List current rank entries */}
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {(!companyRankings || !companyRankings[activeRankKey] || companyRankings[activeRankKey].length === 0) ? (
                <p className="text-[11px] text-slate-500 italic py-4 text-center">Nenhum registro cadastrado nesta tabela.</p>
              ) : (
                companyRankings[activeRankKey].map((entry, index) => (
                  <div key={entry.id} className="flex items-center justify-between p-2.5 bg-[#050814] border border-[#1E293B] rounded-xl text-xs">
                    <div className="text-left">
                      <span className="font-bold text-[#F1ECDD]">{index + 1}º - {entry.name}</span>
                      <span className="ml-2 font-mono text-[10px] bg-slate-900 px-1.5 py-0.5 rounded text-[#B8823F]">{entry.score}</span>
                    </div>
                    <button
                      onClick={() => {
                        const updated = {
                          ...companyRankings,
                          [activeRankKey]: companyRankings[activeRankKey].filter((x) => x.id !== entry.id)
                        };
                        onUpdateCompanyRankings(updated);
                      }}
                      className="p-1 text-red-400 hover:bg-red-950/40 rounded cursor-pointer transition-colors"
                      title="Deletar registro"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Form to add record */}
            <div className="border-t border-[#1E293B] pt-4 space-y-2.5 text-left font-body">
              <span className="block text-[11px] font-bold text-white uppercase">Adicionar Registro de Ranking</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[9px] text-[#94A3B8] uppercase">Colaborador</label>
                  <input
                    type="text"
                    placeholder="Ex: Khauan"
                    value={rankFormName}
                    onChange={(e) => setRankFormName(e.target.value)}
                    className="w-full mt-1 font-mono text-xs rounded-lg px-2.5 py-2 outline-none bg-[#050814] text-white border border-[#1E293B]"
                  />
                </div>
                <div>
                  <label className="block text-[9px] text-[#94A3B8] uppercase">Pontuação / Tempo</label>
                  <input
                    type="text"
                    placeholder="Ex: 72 Vendas ou 28,5s"
                    value={rankFormScore}
                    onChange={(e) => setRankFormScore(e.target.value)}
                    className="w-full mt-1 font-mono text-xs rounded-lg px-2.5 py-2 outline-none bg-[#050814] text-white border border-[#1E293B]"
                  />
                </div>
              </div>
              <button
                onClick={() => {
                  if (!rankFormName || !rankFormScore) return;
                  const newEntry = {
                    id: "re" + Math.random().toString(36).slice(2, 6),
                    name: rankFormName,
                    score: rankFormScore,
                  };
                  const updated = {
                    ...companyRankings,
                    [activeRankKey]: [...(companyRankings[activeRankKey] || []), newEntry]
                  };
                  onUpdateCompanyRankings(updated);
                  setRankFormName("");
                  setRankFormScore("");
                }}
                className="w-full py-2.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 flex items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                Adicionar ao Ranking
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 5: PRODUCTIVITY REPORT */}
      {adminSubTab === "productivity" && (
        <div className="space-y-6 fade-up text-white">
          {/* Header */}
          <div>
            <h3 className="font-display text-sm font-semibold text-white">Relatório de Produtividade</h3>
            <p className="text-[10px] text-[#94A3B8]">Análise de desempenho individual baseada em banco de horas, pontualidade e histórico operacional.</p>
          </div>

          {/* Core Analytics Cards */}
          {(() => {
            const calculatedEmps = employees.map(emp => {
              const stats = getEmployeeStats(emp.id);
              const warnings = emp.warningsCount || 0;
              let score = 85;
              if (stats.bankBalance > 0) {
                score += Math.min(15, stats.bankBalance / 60);
              } else if (stats.bankBalance < 0) {
                score -= Math.min(20, Math.abs(stats.bankBalance) / 60);
              }
              if (stats.totalLatenessMinutes > 0) {
                score -= Math.min(25, (stats.totalLatenessMinutes / 10) * 2);
              }
              score -= warnings * 15;
              const finalScore = Math.max(10, Math.min(100, Math.round(score)));
              return { emp, stats, warnings, finalScore };
            });

            const avgScore = calculatedEmps.length > 0
              ? Math.round(calculatedEmps.reduce((acc, curr) => acc + curr.finalScore, 0) / calculatedEmps.length)
              : 0;

            const topPerformer = calculatedEmps.length > 0
              ? [...calculatedEmps].sort((a, b) => b.finalScore - a.finalScore)[0]
              : null;

            const totalOvertime = calculatedEmps.reduce((acc, curr) => acc + curr.stats.bankBalance, 0);

            // % of sessions with lateness = 0
            const totalSessions = calculatedEmps.reduce((acc, curr) => acc + curr.stats.dailyDetails.length, 0);
            const onTimeSessions = calculatedEmps.reduce((acc, curr) => acc + curr.stats.dailyDetails.filter(d => d.latenessMinutes === 0).length, 0);
            const punctualityRate = totalSessions > 0 ? Math.round((onTimeSessions / totalSessions) * 100) : 100;

            return (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Card 1: Avg Productivity */}
                  <div className="p-4 rounded-2xl border bg-[#0B132B]/60 border-[#1E293B]">
                    <span className="block text-[9px] uppercase tracking-wider text-[#94A3B8] font-mono">Média de Produtividade</span>
                    <span className="text-2xl font-bold font-display text-white mt-1 block">{avgScore}%</span>
                    <div className="mt-2 w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${avgScore}%` }}></div>
                    </div>
                  </div>

                  {/* Card 2: Top Performer */}
                  <div className="p-4 rounded-2xl border bg-[#0B132B]/60 border-[#1E293B]">
                    <span className="block text-[9px] uppercase tracking-wider text-[#94A3B8] font-mono">Destaque da Equipe</span>
                    {topPerformer ? (
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xl">{topPerformer.emp.emoji}</span>
                        <div className="min-w-0">
                          <span className="font-bold text-white text-xs block truncate uppercase">{topPerformer.emp.name.split(" ")[0]}</span>
                          <span className="text-[10px] text-emerald-400 font-mono font-bold block">{topPerformer.finalScore}% Produtividade</span>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-[#94A3B8] block mt-1">Sem dados</span>
                    )}
                  </div>

                  {/* Card 3: Punctuality */}
                  <div className="p-4 rounded-2xl border bg-[#0B132B]/60 border-[#1E293B]">
                    <span className="block text-[9px] uppercase tracking-wider text-[#94A3B8] font-mono">Pontualidade Coletiva</span>
                    <span className="text-2xl font-bold font-display text-white mt-1 block">{punctualityRate}%</span>
                    <span className="text-[9px] text-[#94A3B8] mt-1 block">Entradas sem atraso em relação ao horário padrão</span>
                  </div>

                  {/* Card 4: Total Bank */}
                  <div className="p-4 rounded-2xl border bg-[#0B132B]/60 border-[#1E293B]">
                    <span className="block text-[9px] uppercase tracking-wider text-[#94A3B8] font-mono">Banco de Horas Geral</span>
                    <span className={`text-2xl font-bold font-display mt-1 block ${totalOvertime >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                      {totalOvertime >= 0 ? "+" : ""}{Math.round(totalOvertime / 60)}h {Math.round(Math.abs(totalOvertime) % 60)}m
                    </span>
                    <span className="text-[9px] text-[#94A3B8] mt-1 block">Saldo de horas extras da equipe</span>
                  </div>
                </div>

                {/* Performance Chart Component */}
                <div className="p-5 rounded-2xl border bg-[#0B132B] border-[#1E293B] space-y-4">
                  <h4 className="font-display text-xs font-bold text-white uppercase tracking-wider">Distribuição de Rendimento (Índice Individual)</h4>
                  <div className="space-y-3">
                    {calculatedEmps.map(({ emp, finalScore }) => {
                      let barColor = "bg-rose-500";
                      if (finalScore >= 85) barColor = "bg-emerald-500";
                      else if (finalScore >= 70) barColor = "bg-blue-500";
                      else if (finalScore >= 50) barColor = "bg-amber-500";

                      return (
                        <div key={emp.id} className="space-y-1">
                          <div className="flex justify-between items-center text-[11px]">
                            <div className="flex items-center gap-1.5 font-semibold text-slate-300">
                              <span>{emp.emoji}</span>
                              <span className="uppercase text-[10px]">{emp.name}</span>
                            </div>
                            <span className="font-mono font-bold text-white">{finalScore}%</span>
                          </div>
                          <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden border border-[#1E293B]">
                            <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${finalScore}%` }}></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Team Productivity Table */}
                <div className="p-5 rounded-2xl border bg-[#0B132B] border-[#1E293B] space-y-4 overflow-x-auto">
                  <h4 className="font-display text-xs font-bold text-white uppercase tracking-wider">Tabela de Desempenho Operacional</h4>
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#1E293B] text-[#94A3B8] uppercase text-[9px]">
                        <th className="pb-3 font-mono">Colaborador</th>
                        <th className="pb-3 font-mono">Departamento</th>
                        <th className="pb-3 font-mono">Horas no Banco</th>
                        <th className="pb-3 font-mono">Atraso Total</th>
                        <th className="pb-3 font-mono">Advertências</th>
                        <th className="pb-3 font-mono text-right">Avaliação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E293B]/40">
                      {calculatedEmps.map(({ emp, stats, warnings, finalScore }) => {
                        let statusText = "Atenção Crítica ⚠️";
                        let statusStyle = "bg-rose-950/40 text-rose-300 border-rose-800/40";
                        if (finalScore >= 90) {
                          statusText = "Excelente 🌟";
                          statusStyle = "bg-emerald-950/40 text-emerald-300 border-emerald-800/40";
                        } else if (finalScore >= 80) {
                          statusText = "Muito Bom 👍";
                          statusStyle = "bg-blue-950/40 text-blue-300 border-blue-800/40";
                        } else if (finalScore >= 70) {
                          statusText = "Regular Ok 🤝";
                          statusStyle = "bg-slate-950/40 text-slate-300 border-slate-800/40";
                        } else if (finalScore >= 50) {
                          statusText = "Atenção ⚠️";
                          statusStyle = "bg-amber-950/40 text-amber-300 border-amber-800/40";
                        }

                        return (
                          <tr key={emp.id} className="hover:bg-slate-900/20">
                            <td className="py-3 font-semibold text-white flex items-center gap-1.5">
                              <span>{emp.emoji}</span>
                              <span className="truncate max-w-[150px] uppercase text-[10px]">{emp.name}</span>
                            </td>
                            <td className="py-3 text-slate-400 capitalize text-[10px]">{emp.department}</td>
                            <td className={`py-3 font-mono text-[10px] font-bold ${stats.bankBalance >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                              {formatMinutes(stats.bankBalance)}
                            </td>
                            <td className="py-3 font-mono text-[10px] text-amber-400">
                              {stats.totalLatenessMinutes > 0 ? `${stats.totalLatenessMinutes} min` : "Pontual"}
                            </td>
                            <td className="py-3 text-center">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${warnings > 0 ? "bg-red-900/30 text-red-400 border border-red-800/30" : "text-slate-500"}`}>
                                {warnings}
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${statusStyle}`}>
                                {statusText}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}
