import React from "react";
import { X, ExternalLink, CheckCircle2 } from "lucide-react";

export default function InSiteViewerModal({ opp, isApplied, dark, onToggleApplied, onClose }) {
  if (!opp) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#141316]/75 backdrop-blur-sm flex flex-col">
      <div
        className={`flex items-center justify-between gap-2 px-4 py-3 border-b ${
          dark ? "bg-[#1D1B20] border-[#2D2A32] text-[#F6F1EA]" : "bg-[#FFFBF5] border-[#ECE6DC] text-[#24201C]"
        }`}
      >
        <div className="min-w-0">
          <p className="text-sm font-bold truncate">{opp.title}</p>
          <p className={`text-xs truncate ${dark ? "text-[#9C94A2]" : "text-[#7A7065]"}`}>{opp.company}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onToggleApplied(opp)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              isApplied
                ? "btn-emerald"
                : dark
                ? "btn-apply-invite-dark"
                : "btn-apply-invite-light"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isApplied ? "Applied ✓" : "Mark as Applied"}
          </button>
          <a
            href={opp.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-colors ${
              dark
                ? "border-[#35313C] text-[#E6DFD6] hover:bg-[#2A2630]"
                : "border-[#E6DFD4] bg-white text-[#24201C] hover:bg-[#F3ECE2]"
            }`}
          >
            Open Tab <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-xl transition-colors ${
              dark ? "text-[#9C94A2] hover:bg-white/[0.08] hover:text-white" : "text-[#7A7065] hover:bg-[#F3ECE2] hover:text-[#24201C]"
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 bg-white relative">
        <div className="bg-amber-50 text-amber-900 text-xs px-4 py-1.5 border-b border-amber-200 flex items-center justify-between">
          <span>If this portal blocks embedded viewing, use Open Tab above.</span>
          <a href={opp.applyUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">
            Open Externally
          </a>
        </div>
        <iframe
          src={opp.applyUrl}
          title={opp.title}
          className="w-full h-[calc(100%-30px)] border-0"
          sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
        />
      </div>
    </div>
  );
}
