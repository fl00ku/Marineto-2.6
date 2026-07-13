import React, { useState } from "react";
import { CheckSquare, Square, Plus, Trash2, ShieldAlert, Layers } from "lucide-react";
import { TaskItem } from "../types";

interface TasksProps {
  tasks: TaskItem[];
  isAdmin: boolean;
  onAddTask: (text: string, category: TaskItem["category"]) => void;
  onToggleTask: (id: string, completed?: boolean) => void;
  onDeleteTask: (id: string) => void;
}

const CATEGORY_META = {
  flex: { label: "Flex (HPJ / Brother)", color: "#3B82F6", bg: "#3B82F615" },
  entrega: { label: "Entrega Direta", color: "#60A5FA", bg: "#60A5FA15" },
  shopee: { label: "Shopee", color: "#F59E0B", bg: "#F59E0B15" },
  normal: { label: "Normal (Mercado Livre)", color: "#10B981", bg: "#10B98115" },
  opcional: { label: "Opcional (brlentes)", color: "#EF4444", bg: "#EF444415" },
};

export default function Tasks({ tasks, isAdmin, onAddTask, onToggleTask, onDeleteTask }: TasksProps) {
  const [text, setText] = useState("");
  const [category, setCategory] = useState<TaskItem["category"]>("flex");
  const [showForm, setShowForm] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAddTask(text, category);
    setText("");
    setShowForm(false);
  };

  return (
    <div className="fade-up space-y-4 text-white">
      {/* Header section */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-sm font-semibold text-white flex items-center gap-1.5">
            <Layers size={16} className="text-blue-400" /> Tarefas de Coleta
          </h3>
          <p className="font-body text-[11px] text-[#94A3B8]">Fluxo de expedição diário e coletas de mercadorias</p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 hover:scale-105 transition-all cursor-pointer"
          >
            <Plus size={14} /> {showForm ? "Fechar" : "Nova Tarefa"}
          </button>
        )}
      </div>

      {/* Info Notice explaining that tasks are global / company-wide */}
      <div className="p-3 bg-blue-950/40 border border-blue-800/30 rounded-xl text-[11px] text-[#CBD5E1] flex items-start gap-2">
        <span className="text-blue-400">🏢</span>
        <p>
          <strong className="text-white">Coletas Compartilhadas:</strong> Estas tarefas pertencem à própria empresa, sem distinção de pessoa. Quando uma coleta é concluída por qualquer colaborador, ela é finalizada para todos.
        </p>
      </div>

      {/* Quick Add Task Form (Admin only) */}
      {isAdmin && showForm && (
        <form onSubmit={handleSubmit} className="p-4 rounded-2xl border bg-[#0B132B] border-[#1E293B] space-y-3">
          <div>
            <label className="block font-body text-[10px] text-[#94A3B8] uppercase">Descrição da Tarefa</label>
            <input
              type="text"
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ex: Recolher 45 pacotes no balcão"
              className="w-full mt-1 font-body text-xs rounded-lg px-3 py-2 outline-none bg-[#050814] text-white border border-[#1E293B]"
            />
          </div>

          <div>
            <label className="block font-body text-[10px] text-[#94A3B8] uppercase">Categoria de Envio</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TaskItem["category"])}
              className="w-full mt-1 font-body text-xs rounded-lg px-3 py-2 outline-none bg-[#050814] text-white border border-[#1E293B]"
            >
              <option value="flex">Flex (HPJ / Brother)</option>
              <option value="entrega">Entrega Direta</option>
              <option value="shopee">Shopee</option>
              <option value="normal">Normal (Mercado Livre)</option>
              <option value="opcional">Opcional (brlentes)</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
          >
            Adicionar Tarefa
          </button>
        </form>
      )}

      {/* Progress Bar */}
      {tasks.length > 0 && (
        <div className="p-3.5 rounded-2xl border bg-[#0B132B]/60 border-[#1E293B] space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-[#94A3B8]">Progresso do Dia</span>
            <span className="text-[#10B981] font-semibold">
              {tasks.filter((t) => t.completed).length} de {tasks.length} concluídas (
              {Math.round((tasks.filter((t) => t.completed).length / tasks.length) * 100)}%)
            </span>
          </div>
          <div className="w-full bg-[#050814] h-2 rounded-full overflow-hidden border border-[#1E293B]">
            <div
              className="bg-[#10B981] h-full transition-all duration-500"
              style={{ width: `${(tasks.filter((t) => t.completed).length / tasks.length) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* List of Tasks grouped by Category */}
      <div className="space-y-4">
        {(Object.keys(CATEGORY_META) as Array<TaskItem["category"]>).map((catKey) => {
          const catTasks = tasks.filter((t) => t.category === catKey);
          const meta = CATEGORY_META[catKey];
          return (
            <div key={catKey} className="space-y-2">
              <div className="flex items-center gap-2 border-b border-[#1E293B] pb-1">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: meta.color }} />
                <h4 className="font-display text-xs font-semibold text-white uppercase tracking-wider">
                  {meta.label}
                </h4>
                <span className="font-mono text-[10px] text-[#94A3B8] ml-auto">
                  {catTasks.length} {catTasks.length === 1 ? "tarefa" : "tarefas"}
                </span>
              </div>

              {catTasks.length === 0 ? (
                <p className="font-body text-[11px] text-[#94A3B8] italic pl-4">Sem coletas para este canal hoje.</p>
              ) : (
                <div className="grid gap-2">
                  {catTasks.map((task) => (
                    <div
                      key={task.id}
                      className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                        task.completed
                          ? "bg-[#0B132B]/30 border-[#1E293B]/40 opacity-60"
                          : "bg-[#0B132B] border-[#1E293B] hover:border-blue-500/20"
                      }`}
                    >
                      {/* Checkbox button */}
                      <button
                        onClick={() => onToggleTask(task.id, !task.completed)}
                        className={`p-1.5 rounded-lg hover:bg-[#050814] transition-colors cursor-pointer ${
                          task.completed ? "text-[#10B981]" : "text-[#94A3B8]"
                        }`}
                      >
                        {task.completed ? <CheckSquare size={18} /> : <Square size={18} />}
                      </button>

                      {/* Task text */}
                      <span
                        onClick={() => onToggleTask(task.id, !task.completed)}
                        className={`font-body text-xs cursor-pointer flex-1 select-none ${
                          task.completed ? "line-through text-[#94A3B8]" : "text-white"
                        }`}
                      >
                        {task.text}
                      </span>

                      {/* Admin delete button */}
                      {isAdmin && (
                        <button
                          onClick={() => onDeleteTask(task.id)}
                          className="p-1.5 rounded-lg text-red-400 hover:bg-[#050814] hover:text-red-500 transition-colors cursor-pointer"
                          title="Excluir tarefa"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
