import React from "react";
import { X, ExternalLink, CheckCircle2 } from "lucide-react";

export default function InSiteViewerModal({ opp, isApplied, dark, onToggleApplied, onClose }) {
  if (!opp) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex flex-col">
      <div
        className={`flex items-center justify-between gap-2 px-4 py-3 border-b ${
          dark ? "bg-[#111113] border-white/[0.09] text-zinc-100" : "bg-white border-[#E4E4E7] text-[#18181B]"
        }`}
      >
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{opp.title}</p>
          <p className={`text-xs truncate ${dark ? "text-zinc-400" : "text-zinc-500"}`}>{opp.company}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onToggleApplied(opp)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              isApplied
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : dark
                ? "btn-obsidian-dark"
                : "btn-obsidian-light"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isApplied ? "Applied" : "Mark Applied"}
          </button>
          <a
            href={opp.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 transition-colors ${
              dark
                ? "border-white/[0.12] text-zinc-200 hover:bg-white/[0.06]"
                : "border-[#E4E4E7] text-[#18181B] hover:bg-[#F6F6F4]"
            }`}
          >
            Open Tab <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${
              dark ? "text-zinc-400 hover:bg-white/[0.08] hover:text-white" : "text-zinc-500 hover:bg-zinc-100 hover:text-[#18181B]"
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 bg-white relative">
        <div className="bg-amber-50 text-amber-900 text-xs px-4 py-1.5 border-b border-amber-200 flex items-center justify-between">
          <span>If this portal blocks embedded viewing, use Open Tab above.</span>
          <a href={opp.applyUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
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
