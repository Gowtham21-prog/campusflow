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
  Trash2,
  Briefcase,
  Code2,
  Trophy,
  Sparkles,
  Wrench,
  GraduationCap,
  Building2
} from "lucide-react";
import {
  formatDateShort,
  formatYearEligibility,
  getDeadlineStatus,
  getCategoryStyle,
  parseLocations
} from "../utils/helpers";

const CATEGORY_ICONS = {
  Internship: Briefcase,
  Hackathon: Code2,
  Competition: Trophy,
  Event: Sparkles,
  Workshop: Wrench,
  Scholarship: GraduationCap,
  "Full-time/Job": Building2
};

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

  const catStyle = getCategoryStyle(opp.category, dark);
  const CatIcon = CATEGORY_ICONS[catStyle.label] || Briefcase;

  const cities = parseLocations(opp.location);
  const displayCities =
    cities.length > 0 ? cities : opp.type === "Online" ? ["Remote"] : [];
  const visibleCities = displayCities.slice(0, 3);
  const extraCityCount = Math.max(0, displayCities.length - visibleCities.length);

  const surfaceCls = dark
    ? "surface-dark card-lift-dark border text-[#F6F1EA]"
    : "surface-light card-lift-light border text-[#24201C]";

  const iconBtnCls = (active) =>
    active
      ? "bg-[#FF5A36] border-[#FF5A36] text-white shadow-sm"
      : dark
      ? "border-[#2D2A32] bg-[#141316]/60 text-[#A9A0AE] hover:text-[#F6F1EA] hover:border-[#4A4452]"
      : "border-[#ECE6DC] bg-[#FFFBF5] text-[#7A7065] hover:text-[#FF5A36] hover:border-[#FF5A36]/40";

  const deadlineTextCls =
    deadlineStatus === "expired"
      ? dark
        ? "text-rose-400"
        : "text-rose-600"
      : deadlineStatus === "closing_soon"
      ? dark
        ? "text-amber-300"
        : "text-amber-700"
      : dark
      ? "text-[#CEC7BE]"
      : "text-[#574E45]";

  return (
    <article className={`rounded-2xl p-5 ${surfaceCls}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${catStyle.cls}`}
            >
              <CatIcon className={`w-3 h-3 ${catStyle.iconCls}`} />
              {catStyle.label}
            </span>

            <span
              className={`text-[11px] font-bold uppercase tracking-[0.06em] ml-0.5 ${
                dark ? "text-[#B5AEA6]" : "text-[#7A7065]"
              }`}
            >
              {opp.company || "Not specified"}
            </span>

            {opp.uploaderRoleLabel && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                  dark
                    ? "bg-[#252229] border-[#35313C] text-[#CEC7BE]"
                    : "bg-[#FAF6F0] border-[#ECE6DC] text-[#6D6358]"
                }`}
              >
                {opp.uploaderRoleLabel}
              </span>
            )}

            {isArchived ? (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                  dark
                    ? "bg-zinc-800 border-zinc-700 text-zinc-400"
                    : "bg-stone-100 border-stone-200 text-stone-600"
                }`}
              >
                Archived
              </span>
            ) : deadlineStatus === "expired" ? (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  dark
                    ? "bg-rose-500/15 border-rose-400/30 text-rose-300"
                    : "bg-rose-50 border-rose-200 text-rose-700"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                Expired
              </span>
            ) : deadlineStatus === "closing_soon" ? (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  dark
                    ? "bg-amber-500/15 border-amber-400/30 text-amber-300"
                    : "bg-amber-50 border-amber-200 text-amber-800"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                Closing Soon
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  dark
                    ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                    : "bg-emerald-50 border-emerald-200 text-emerald-700"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Open
              </span>
            )}
          </div>

          <Link
            to={`/opp/${opp.id}`}
            className={`block text-[17px] font-bold tracking-[-0.015em] mt-2 leading-snug transition-colors ${
              dark ? "text-[#FAF6F0] hover:text-[#FF7D5F]" : "text-[#24201C] hover:text-[#FF5A36]"
            }`}
          >
            {opp.title || "Opportunity"}
          </Link>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleSave(opp.id)}
            title={isSaved ? "Remove from Saved" : "Save opportunity"}
            aria-label={isSaved ? "Unsave" : "Save"}
            className={`p-2 rounded-xl border transition-all pill-spring ${iconBtnCls(isSaved)}`}
          >
            <Bookmark className="w-4 h-4" fill={isSaved ? "currentColor" : "none"} />
          </button>
          <button
            type="button"
            onClick={() => onShare(opp)}
            title="Copy WhatsApp message"
            aria-label="Share"
            className={`p-2 rounded-xl border transition-all pill-spring ${iconBtnCls(false)}`}
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Meta info row */}
      <div
        className={`mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs ${
          dark ? "text-[#CEC7BE]" : "text-[#574E45]"
        }`}
      >
        <span className="flex items-center gap-1.5 font-semibold tabular-nums">
          <IndianRupee className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          {opp.stipend || "Not specified"}
        </span>
        <span className={`flex items-center gap-1.5 font-semibold tabular-nums ${deadlineTextCls}`}>
          <Calendar className="w-3.5 h-3.5 shrink-0" />
          {formatDateShort(opp.deadline)}
        </span>
        <span className="font-medium opacity-80">{opp.type || "Online"}</span>
        <span
          className={`flex items-center gap-3 tabular-nums sm:ml-auto font-medium ${
            dark ? "text-[#9C94A2]" : "text-[#8A7F73]"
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

      {/* Individual City Chips */}
      {visibleCities.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <MapPin className={`w-3.5 h-3.5 shrink-0 ${dark ? "text-[#FF7D5F]" : "text-[#FF5A36]"}`} />
          {visibleCities.map((city) => (
            <span
              key={city}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border ${
                dark
                  ? "bg-[#252229] border-[#35313C] text-[#E6DFD6]"
                  : "bg-[#FAF6F0] border-[#E6DFD4] text-[#4A423A]"
              }`}
            >
              {city}
            </span>
          ))}
          {extraCityCount > 0 && (
            <span
              className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border tabular-nums ${
                dark
                  ? "bg-[#FF5A36]/15 border-[#FF5A36]/30 text-[#FF9B85]"
                  : "bg-[#FFF1EC] border-[#FFD3C6] text-[#C83D1D]"
              }`}
            >
              +{extraCityCount} more
            </span>
          )}
        </div>
      )}

      {/* Domain / Year / Department tags */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {opp.domain && (
          <span
            className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold border ${
              dark
                ? "bg-[#2A2630] border-[#3C3645] text-[#F6F1EA]"
                : "bg-[#F3ECE2] border-[#E4DAD0] text-[#3F3730]"
            }`}
          >
            {opp.domain}
          </span>
        )}
        {formatYearEligibility(opp.yearEligibility).map((y) => (
          <span
            key={y}
            className={`px-2 py-0.5 rounded-lg text-[11px] font-medium border ${
              dark
                ? "bg-transparent border-[#2D2A32] text-[#B5AEA6]"
                : "bg-white border-[#ECE6DC] text-[#6D6358]"
            }`}
          >
            {y}
          </span>
        ))}
        {(opp.departments || []).slice(0, 4).map((d) => (
          <span
            key={d}
            className={`px-2 py-0.5 rounded-lg text-[11px] font-medium border ${
              dark
                ? "bg-transparent border-[#2D2A32] text-[#9C94A2]"
                : "bg-[#FFFBF5] border-[#ECE6DC] text-[#7A7065]"
            }`}
          >
            {d}
          </span>
        ))}
      </div>

      {/* Primary Action Row */}
      <div
        className={`mt-4 pt-3.5 border-t flex flex-wrap items-center gap-2.5 ${
          dark ? "border-[#2D2A32]" : "border-[#F0E9DE]"
        }`}
      >
        <button
          type="button"
          onClick={() => onOpenLink(opp)}
          disabled={!opp.applyUrl}
          className="flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none btn-coral"
        >
          Open & View <ExternalLink className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onToggleApplied(opp)}
          className={`flex-1 min-w-[155px] sm:flex-none px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 ${
            isApplied
              ? "btn-emerald"
              : dark
              ? "btn-apply-invite-dark"
              : "btn-apply-invite-light"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {isApplied ? "Applied ✓" : "Mark as Applied"}
        </button>
      </div>

      {/* Owner Archive & Delete Row */}
      {isOwner && (onToggleArchive || onDelete) && (
        <div
          className={`mt-3 pt-3 border-t flex flex-wrap items-center justify-between gap-2 ${
            dark ? "border-[#26232B]" : "border-[#F3ECE2]"
          }`}
        >
          <span
            className={`text-[11px] font-semibold ${dark ? "text-[#9C94A2]" : "text-[#8A7F73]"}`}
          >
            Your upload
          </span>
          <div className="flex items-center gap-2">
            {onToggleArchive && (
              <button
                type="button"
                onClick={() => onToggleArchive(opp)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors pill-spring ${
                  dark
                    ? "border-[#35313C] bg-[#252229] text-[#E6DFD6] hover:bg-[#312D37]"
                    : "border-[#E6DFD4] bg-[#FAF6F0] text-[#4A423A] hover:bg-[#EFE7DC]"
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
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors pill-spring ${
                  dark
                    ? "border-rose-500/35 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                    : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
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
