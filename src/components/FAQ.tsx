import React, { useState } from "react";
import { HelpCircle, ChevronDown, ChevronUp } from "lucide-react";
import { FAQ_DATA } from "../types";

export default function FAQ() {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const toggleExpand = (idx: number) => {
    setExpandedIndex(expandedIndex === idx ? null : idx);
  };

  return (
    <div className="fade-up space-y-4">
      <div>
        <h3 className="font-display text-sm font-semibold text-[#F1ECDD] flex items-center gap-1.5">
          <HelpCircle size={16} className="text-[#B8823F]" /> FAQ · Perguntas Frequentes
        </h3>
        <p className="font-body text-[11px] text-[#8FA097]">Dúvidas e regras gerais rápidas sobre a Marine Shop</p>
      </div>

      <div className="space-y-2">
        {FAQ_DATA.map((item, idx) => {
          const isExpanded = expandedIndex === idx;
          return (
            <div
              key={idx}
              className="rounded-2xl border bg-[#1D2620] border-[#33403A] overflow-hidden transition-colors duration-200"
            >
              {/* Question Tab */}
              <button
                onClick={() => toggleExpand(idx)}
                className="w-full flex items-center justify-between p-4 text-left font-display text-xs font-bold text-[#F1ECDD] hover:bg-[#212B24] transition-colors"
              >
                <span>{item.q}</span>
                {isExpanded ? (
                  <ChevronUp size={14} className="text-[#B8823F]" />
                ) : (
                  <ChevronDown size={14} className="text-[#8FA097]" />
                )}
              </button>

              {/* Answer Tab */}
              {isExpanded && (
                <div className="px-4 pb-4 pt-1 font-body text-xs text-[#C4D0C8] leading-relaxed border-t border-[#33403A]/30">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
