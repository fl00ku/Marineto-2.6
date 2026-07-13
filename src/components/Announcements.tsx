import React, { useState } from "react";
import { Megaphone, Plus, Trash2, Calendar, User } from "lucide-react";
import { Announcement } from "../types";

interface AnnouncementsProps {
  announcements: Announcement[];
  isAdmin: boolean;
  onPublishAnnouncement: (title: string, content: string, author: string) => void;
}

export default function Announcements({ announcements, isAdmin, onPublishAnnouncement }: AnnouncementsProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [author, setAuthor] = useState("Robert");
  const [showAddForm, setShowAddForm] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    onPublishAnnouncement(title, content, author);
    setTitle("");
    setContent("");
    setShowAddForm(false);
  };

  return (
    <div className="fade-up space-y-4">
      {/* Header section */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#F1ECDD] flex items-center gap-1.5">
            <Megaphone size={16} className="text-[#B8823F]" /> Mural de Avisos
          </h3>
          <p className="font-body text-[11px] text-[#8FA097]">Comunicados e regulamentos oficiais da Marine Shop</p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#B8823F] text-[#251F14] transition-transform hover:scale-105"
          >
            <Plus size={14} /> {showAddForm ? "Fechar" : "Novo Comunicado"}
          </button>
        )}
      </div>

      {/* Add Announcement Form (Admin only) */}
      {isAdmin && showAddForm && (
        <form onSubmit={handleSubmit} className="p-4 rounded-2xl border bg-[#1D2620] border-[#33403A] space-y-3">
          <div>
            <label className="block font-body text-[10px] text-[#8FA097] uppercase">Título do Comunicado</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Novo Regulamento de Pausas ou Coletas"
              className="w-full mt-1 font-body text-xs rounded-lg px-3 py-2 outline-none bg-[#161D19] text-[#F1ECDD] border border-[#33403A]"
            />
          </div>

          <div>
            <label className="block font-body text-[10px] text-[#8FA097] uppercase">Conteúdo do Comunicado</label>
            <textarea
              required
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Descreva as instruções detalhadamente..."
              className="w-full mt-1 font-body text-xs rounded-lg px-3 py-2 outline-none bg-[#161D19] text-[#F1ECDD] border border-[#33403A] resize-none"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="font-body text-[10px] text-[#8FA097] mr-2">Assinado por:</label>
              <select
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="font-body text-xs rounded-lg bg-[#161D19] text-[#F1ECDD] border border-[#33403A] px-2.5 py-1"
              >
                <option value="Robert">Robert (Admin)</option>
                <option value="Patrícia">Patrícia (Admin)</option>
                <option value="Kauan">Kauan (Admin)</option>
                <option value="Kaue">Kaue (Admin)</option>
              </select>
            </div>

            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#7BA98A] text-[#161D19] hover:bg-[#4F7A5F]"
            >
              Publicar Comunicado
            </button>
          </div>
        </form>
      )}

      {/* Announcements list */}
      <div className="space-y-3">
        {announcements.length === 0 ? (
          <div className="text-center py-8 rounded-2xl border bg-[#1D2620]/40 border-[#33403A]">
            <p className="font-body text-xs text-[#8FA097]">Nenhum comunicado publicado ainda.</p>
          </div>
        ) : (
          announcements.map((ann) => (
            <div
              key={ann.id}
              className="p-4 rounded-2xl border bg-[#1D2620] border-[#33403A] shadow-md hover:border-[#B8823F]/30 transition-colors"
            >
              <div className="flex items-start justify-between mb-2">
                <h4 className="font-display text-sm font-semibold text-[#F1ECDD]">{ann.title}</h4>
              </div>

              <p className="font-body text-xs text-[#C4D0C8] whitespace-pre-line leading-relaxed mb-3">
                {ann.content}
              </p>

              <div className="flex items-center gap-4 border-t border-[#33403A]/60 pt-2.5 text-[10px] text-[#8FA097] font-mono">
                <span className="flex items-center gap-1">
                  <User size={12} className="text-[#B8823F]" /> {ann.author}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar size={12} className="text-[#7BA98A]" />
                  {new Date(ann.createdAt).toLocaleDateString("pt-BR", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
