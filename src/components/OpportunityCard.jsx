import React from "react";
import { Link } from "react-router-dom";
import {
  Bookmark,
  ExternalLink,
  CheckCircle2,
  Eye,
  Users,
  MapPin,
  Calendar,
  IndianRupee,
  Share2
} from "lucide-react";
import { formatDateShort, isExpiringSoon } from "../utils/helpers";

export default function OpportunityCard({
  opp,
  isSaved,
  isApplied,
  dark,
  onToggleSave,
  onOpenLink,
  onToggleApplied,
  onShare
}) {
  const expiring = isExpiringSoon(opp.deadline);

  return (
    <article
      className={`rounded-3xl border p-5 transition-all duration-200 ${
        dark
          ? "bg-slate-900/95 border-slate-800 hover:border-indigo-500/50 shadow-lg shadow-black/20"
          : "bg-white border-slate-200/90 hover:border-indigo-300 shadow-sm hover:shadow-md"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-500">
              {opp.company || "Not specified"}
            </span>
            {opp.uploaderRoleLabel && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-50 text-indigo-700"
                }`}
              >
                {opp.uploaderRoleLabel}
              </span>
            )}
            {expiring && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-500">
                Expiring Soon
              </span>
            )}
          </div>
          <Link
            to={`/opp/${opp.id}`}
            className={`block text-base sm:text-lg font-extrabold mt-1 leading-snug hover:text-indigo-500 transition ${
              dark ? "text-white" : "text-slate-900"
            }`}
          >
            {opp.title || "Internship Opportunity"}
          </Link>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onToggleSave(opp.id)}
            aria-label="Save"
            className={`p-2 rounded-2xl border transition ${
              isSaved
                ? "bg-indigo-600 border-indigo-600 text-white"
                : dark
                ? "border-slate-800 text-slate-400 hover:text-white"
                : "border-slate-200 text-slate-500 hover:text-indigo-600"
            }`}
          >
            <Bookmark className="w-4 h-4" fill={isSaved ? "currentColor" : "none"} />
          </button>
          <button
            onClick={() => onShare(opp)}
            aria-label="Share"
            className={`p-2 rounded-2xl border transition ${
              dark
                ? "border-slate-800 text-slate-400 hover:text-white"
                : "border-slate-200 text-slate-500 hover:text-indigo-600"
            }`}
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className={`mt-3.5 grid grid-cols-2 sm:flex sm:flex-wrap gap-x-4 gap-y-2 text-xs ${dark ? "text-slate-300" : "text-slate-600"}`}>
        <span className="flex items-center gap-1.5 font-semibold">
          <IndianRupee className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          {opp.stipend || "Not specified"}
        </span>
        <span className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          {opp.type || "Online"}
          {opp.location ? ` · ${opp.location}` : ""}
        </span>
        <span className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-rose-500 shrink-0" />
          {formatDateShort(opp.deadline)}
        </span>
        <span className="flex items-center gap-3 text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" /> {opp.viewCount || 0}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5" /> {opp.appliedCount || 0}
          </span>
        </span>
      </div>

      <div className="mt-3.5 flex flex-wrap gap-1.5">
        {opp.domain && (
          <span
            className={`px-2.5 py-0.5 rounded-xl text-[11px] font-semibold ${
              dark ? "bg-violet-500/15 text-violet-300" : "bg-violet-50 text-violet-700"
            }`}
          >
            {opp.domain}
          </span>
        )}
        {(opp.yearEligibility || []).map((y) => (
          <span
            key={y}
            className={`px-2.5 py-0.5 rounded-xl text-[11px] font-medium ${
              dark ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-700"
            }`}
          >
            {y}
          </span>
        ))}
        {(opp.departments || []).slice(0, 4).map((d) => (
          <span
            key={d}
            className={`px-2.5 py-0.5 rounded-xl text-[11px] font-medium ${
              dark ? "bg-slate-800 text-slate-400" : "bg-slate-100 text-slate-600"
            }`}
          >
            {d}
          </span>
        ))}
      </div>

      <div className={`mt-4 pt-4 border-t flex items-center gap-2.5 ${dark ? "border-slate-800" : "border-slate-100"}`}>
        <button
          onClick={() => onOpenLink(opp)}
          disabled={!opp.applyUrl}
          className="flex-1 py-2.5 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:opacity-95 disabled:opacity-40 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shadow-sm"
        >
          Open & View <ExternalLink className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => onToggleApplied(opp)}
          className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-1.5 border transition ${
            isApplied
              ? "bg-emerald-600 border-emerald-600 text-white shadow-sm"
              : dark
              ? "bg-slate-800 border-slate-700 text-slate-200 hover:border-emerald-500"
              : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          {isApplied ? "Applied ✓" : "Applied"}
        </button>
      </div>
    </article>
  );
}
