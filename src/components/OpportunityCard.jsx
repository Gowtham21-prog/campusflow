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
  Share2,
  Archive,
  ArchiveRestore,
  Trash2
} from "lucide-react";
import { formatDateShort, getDeadlineStatus } from "../utils/helpers";

export default function OpportunityCard({
  opp,
  currentUser,
  isSaved,
  isApplied,
  dark,
  onToggleSave,
  onOpenLink,
  onToggleApplied,
  onShare,
  onToggleArchive,
  onDelete
}) {
  const deadlineStatus = getDeadlineStatus(opp.deadline);
  const isOwner = Boolean(currentUser?.uid && opp.createdBy && currentUser.uid === opp.createdBy);
  const isArchived = opp.status === "archived";

  const surfaceCls = dark
    ? "surface-dark card-lift-dark border text-zinc-100"
    : "surface-light card-lift-light border text-[#18181B]";

  const iconBtnCls = (active) =>
    active
      ? dark
        ? "bg-[#F4F4F5] border-[#F4F4F5] text-[#09090B]"
        : "bg-[#18181B] border-[#18181B] text-white"
      : dark
      ? "border-white/[0.1] bg-white/[0.02] text-zinc-400 hover:text-zinc-100 hover:border-white/[0.2]"
      : "border-[#E4E4E7] bg-white text-zinc-500 hover:text-[#18181B] hover:border-zinc-300";

  const deadlineTextCls =
    deadlineStatus === "expired"
      ? dark
        ? "text-rose-400"
        : "text-rose-600"
      : deadlineStatus === "closing_soon"
      ? dark
        ? "text-amber-400"
        : "text-amber-700"
      : dark
      ? "text-zinc-300"
      : "text-zinc-600";

  return (
    <article className={`rounded-xl p-5 ${surfaceCls}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${
                dark ? "text-zinc-400" : "text-zinc-500"
              }`}
            >
              {opp.company || "Not specified"}
            </span>

            {opp.uploaderRoleLabel && (
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${
                  dark
                    ? "bg-white/[0.04] border-white/[0.08] text-zinc-300"
                    : "bg-[#F6F6F4] border-[#E4E4E7] text-zinc-600"
                }`}
              >
                {opp.uploaderRoleLabel}
              </span>
            )}

            {isArchived ? (
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                  dark
                    ? "bg-zinc-800/80 border-zinc-700 text-zinc-400"
                    : "bg-zinc-100 border-zinc-200 text-zinc-600"
                }`}
              >
                Archived
              </span>
            ) : deadlineStatus === "expired" ? (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                  dark
                    ? "bg-rose-500/10 border-rose-500/25 text-rose-400"
                    : "bg-rose-50 border-rose-200/80 text-rose-700"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                Expired
              </span>
            ) : deadlineStatus === "closing_soon" ? (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                  dark
                    ? "bg-amber-500/10 border-amber-500/25 text-amber-400"
                    : "bg-amber-50 border-amber-200/80 text-amber-700"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                Closing Soon
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                  dark
                    ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                    : "bg-emerald-50 border-emerald-200/80 text-emerald-700"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Open
              </span>
            )}
          </div>

          <Link
            to={`/opp/${opp.id}`}
            className={`block text-[17px] font-semibold tracking-[-0.015em] mt-1.5 leading-snug transition-colors ${
              dark ? "text-zinc-50 hover:text-zinc-300" : "text-[#18181B] hover:text-zinc-600"
            }`}
          >
            {opp.title || "Internship Opportunity"}
          </Link>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleSave(opp.id)}
            aria-label={isSaved ? "Unsave" : "Save"}
            className={`p-2 rounded-lg border transition-colors ${iconBtnCls(isSaved)}`}
          >
            <Bookmark className="w-4 h-4" fill={isSaved ? "currentColor" : "none"} />
          </button>
          <button
            type="button"
            onClick={() => onShare(opp)}
            aria-label="Share"
            className={`p-2 rounded-lg border transition-colors ${iconBtnCls(false)}`}
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        className={`mt-3.5 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-5 gap-y-2 text-xs ${
          dark ? "text-zinc-300" : "text-zinc-600"
        }`}
      >
        <span className="flex items-center gap-1.5 font-medium tabular-nums">
          <IndianRupee className={`w-3.5 h-3.5 shrink-0 ${dark ? "text-zinc-500" : "text-zinc-400"}`} />
          {opp.stipend || "Not specified"}
        </span>
        <span className="flex items-center gap-1.5">
          <MapPin className={`w-3.5 h-3.5 shrink-0 ${dark ? "text-zinc-500" : "text-zinc-400"}`} />
          {opp.type || "Online"}
          {opp.location ? ` · ${opp.location}` : ""}
        </span>
        <span className={`flex items-center gap-1.5 font-medium tabular-nums ${deadlineTextCls}`}>
          <Calendar className="w-3.5 h-3.5 shrink-0" />
          {formatDateShort(opp.deadline)}
        </span>
        <span
          className={`flex items-center gap-3 tabular-nums sm:ml-auto ${
            dark ? "text-zinc-500" : "text-zinc-400"
          }`}
        >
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
            className={`px-2.5 py-0.5 rounded-md text-[11px] font-medium border ${
              dark
                ? "bg-white/[0.06] border-white/[0.1] text-zinc-200"
                : "bg-zinc-900/[0.04] border-zinc-900/[0.1] text-zinc-800"
            }`}
          >
            {opp.domain}
          </span>
        )}
        {(opp.yearEligibility || []).map((y) => (
          <span
            key={y}
            className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${
              dark
                ? "bg-transparent border-white/[0.08] text-zinc-400"
                : "bg-white border-[#E4E4E7] text-zinc-600"
            }`}
          >
            {y}
          </span>
        ))}
        {(opp.departments || []).slice(0, 4).map((d) => (
          <span
            key={d}
            className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${
              dark
                ? "bg-transparent border-white/[0.08] text-zinc-500"
                : "bg-[#F6F6F4] border-[#E4E4E7] text-zinc-500"
            }`}
          >
            {d}
          </span>
        ))}
      </div>

      <div
        className={`mt-4 pt-3.5 border-t flex flex-wrap items-center gap-2 ${
          dark ? "border-white/[0.08]" : "border-[#E4E4E7]/80"
        }`}
      >
        <button
          type="button"
          onClick={() => onOpenLink(opp)}
          disabled={!opp.applyUrl}
          className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-lg text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none ${
            dark ? "btn-obsidian-dark" : "btn-obsidian-light"
          }`}
        >
          Open & View <ExternalLink className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onToggleApplied(opp)}
          className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-1.5 border transition-colors ${
            isApplied
              ? "bg-emerald-600 border-emerald-600 text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] hover:bg-emerald-700"
              : dark
              ? "bg-transparent border-white/[0.12] text-zinc-200 hover:border-emerald-500/50 hover:text-emerald-400"
              : "bg-white border-[#E4E4E7] text-[#18181B] hover:border-emerald-500/50 hover:text-emerald-700 hover:bg-emerald-50/50"
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          {isApplied ? "Applied" : "Mark Applied"}
        </button>
      </div>

      {isOwner && (onToggleArchive || onDelete) && (
        <div
          className={`mt-3 pt-3 border-t flex flex-wrap items-center justify-between gap-2 ${
            dark ? "border-white/[0.06]" : "border-[#E4E4E7]/70"
          }`}
        >
          <span
            className={`text-[11px] font-medium ${dark ? "text-zinc-500" : "text-zinc-400"}`}
          >
            Your upload
          </span>
          <div className="flex items-center gap-2">
            {onToggleArchive && (
              <button
                type="button"
                onClick={() => onToggleArchive(opp)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  dark
                    ? "border-white/[0.12] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08] hover:text-white"
                    : "border-[#E4E4E7] bg-[#F6F6F4] text-zinc-700 hover:bg-zinc-200/70 hover:text-[#18181B]"
                }`}
              >
                {isArchived ? (
                  <>
                    <ArchiveRestore className="w-3.5 h-3.5" />
                    Unarchive
                  </>
                ) : (
                  <>
                    <Archive className="w-3.5 h-3.5" />
                    Archive
                  </>
                )}
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(opp)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  dark
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20"
                    : "border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100"
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
