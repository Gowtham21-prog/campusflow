import React from "react";
import { X, ExternalLink, CheckCircle2 } from "lucide-react";

export default function InSiteViewerModal({ opp, isApplied, dark, onToggleApplied, onClose }) {
  if (!opp) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex flex-col">
      <div
        className={`flex items-center justify-between gap-2 px-4 py-3 border-b ${
          dark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        <div className="min-w-0">
          <p className="text-sm font-bold truncate">{opp.title}</p>
          <p className="text-xs text-slate-500 truncate">{opp.company}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onToggleApplied(opp)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
              isApplied ? "bg-emerald-600 text-white" : "bg-indigo-600 text-white"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isApplied ? "Applied" : "Mark Applied"}
          </button>
          <a
            href={opp.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 ${
              dark ? "border-slate-700 text-slate-200" : "border-slate-300 text-slate-700"
            }`}
          >
            Open Tab <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-500/15">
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
