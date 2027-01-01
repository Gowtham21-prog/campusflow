import React, { useState } from "react";
import { addDoc, collection, deleteDoc, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import {
  Sparkles,
  ImagePlus,
  Copy,
  Check,
  Share2,
  Archive,
  ArchiveRestore,
  Trash2,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { auth, db } from "../lib/firebase";
import { DOMAINS, TYPES, YEAR_OPTIONS, DEPARTMENTS, CGPA_OPTIONS } from "../utils/constants";
import {
  compressImageFile,
  formatWhatsAppAnnouncement,
  normalizeUrl,
  parseStipendValue
} from "../utils/helpers";

const EMPTY_FORM = {
  applyUrl: "",
  company: "",
  title: "",
  domain: "Software",
  type: "Online",
  location: "",
  stipend: "",
  duration: "",
  minCgpa: "Any",
  yearEligibility: ["Pre-Final Year", "Final Year"],
  departments: ["CSE", "IT"],
  skillsText: "",
  deadline: "",
  description: ""
};

export default function UploadStudio({
  user,
  selectedRole,
  opportunities,
  dark,
  onPublished,
  onToggleArchive,
  onDelete,
  onToast
}) {
  const [aiOpen, setAiOpen] = useState(false);
  const [rawText, setRawText] = useState("");
  const [imgData, setImgData] = useState(null);
  const [extracting, setExtracting] = useState(false);
  const [extractErr, setExtractErr] = useState("");

  const [form, setForm] = useState(EMPTY_FORM);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(null);
  const [copiedId, setCopiedId] = useState("");

  const myPosts = opportunities.filter((o) => o.createdBy === user?.uid);

  const toggleItem = (key, val) => {
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].includes(val) ? prev[key].filter((x) => x !== val) : [...prev[key], val]
    }));
  };

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setImgData(compressed);
    } catch (err) {
      setExtractErr(err.message);
    }
  };

  const handleAiExtract = async () => {
    setExtractErr("");
    setExtracting(true);
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          rawText,
          imageBase64: imgData?.base64 || null,
          imageMimeType: imgData?.mimeType || "image/jpeg"
        })
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json.error || `AI extraction failed (${res.status}).`;
        throw new Error(msg);
      }

      const d = json.data;
      setForm((prev) => ({
        ...prev,
        applyUrl: d.applyUrl || prev.applyUrl,
        company: d.company || prev.company,
        title: d.title || prev.title,
        domain: DOMAINS.includes(d.domain) ? d.domain : prev.domain,
        type: TYPES.includes(d.type) ? d.type : prev.type,
        location: d.location || prev.location,
        stipend: d.stipend || prev.stipend,
        duration: d.duration || prev.duration,
        minCgpa: d.minCgpa || prev.minCgpa,
        yearEligibility: d.yearEligibility?.length ? d.yearEligibility : prev.yearEligibility,
        departments: d.departments?.length ? d.departments : prev.departments,
        skillsText: d.skills?.length ? d.skills.join(", ") : prev.skillsText,
        deadline: d.deadline || prev.deadline,
        description: d.description || prev.description
      }));
      onToast("Fields extracted. Review before publishing.");
    } catch (err) {
      setExtractErr(err.message);
    } finally {
      setExtracting(false);
    }
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    setPublishing(true);
    try {
      const payload = {
        applyUrl: normalizeUrl(form.applyUrl),
        company: form.company.trim(),
        title: form.title.trim(),
        domain: form.domain,
        type: form.type,
        location: form.location.trim(),
        stipend: form.stipend.trim(),
        stipendValue: parseStipendValue(form.stipend),
        duration: form.duration.trim(),
        minCgpa: form.minCgpa,
        yearEligibility: form.yearEligibility,
        departments: form.departments,
        skills: form.skillsText.split(",").map((s) => s.trim()).filter(Boolean),
        deadline: form.deadline.trim(),
        description: form.description.trim(),
        uploaderRole: selectedRole?.id || "placement_rep",
        uploaderRoleLabel: selectedRole?.label || "Placement Representative",
        uploaderGroup: selectedRole?.group || "rep",
        createdBy: user.uid,
        createdByName: user.displayName || user.email,
        status: "published",
        viewCount: 0,
        appliedCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      const ref = await addDoc(collection(db, "opportunities"), payload);
      setPublished({ id: ref.id, opp: payload });
      setForm(EMPTY_FORM);
      setRawText("");
      setImgData(null);
      await onPublished();
      onToast("Opportunity published.");
    } finally {
      setPublishing(false);
    }
  };

  const copyWa = async (opp, oppId) => {
    await navigator.clipboard.writeText(formatWhatsAppAnnouncement(opp, oppId));
    setCopiedId(oppId);
    setTimeout(() => setCopiedId(""), 2000);
  };

  const handleArchiveClick = async (opp) => {
    if (onToggleArchive) {
      await onToggleArchive(opp);
      return;
    }
    const nextStatus = opp.status === "published" ? "archived" : "published";
    await updateDoc(doc(db, "opportunities", opp.id), {
      status: nextStatus,
      updatedAt: serverTimestamp()
    });
    await onPublished();
    onToast(nextStatus === "archived" ? "Opportunity archived." : "Opportunity republished.");
  };

  const handleDeleteClick = async (opp) => {
    if (onDelete) {
      const deleted = await onDelete(opp);
      if (deleted && published?.id === opp.id) setPublished(null);
      return;
    }
    const ok = window.confirm(
      `Permanently delete "${opp.title || "this opportunity"}" (${opp.company || "Unknown"})? This cannot be undone.`
    );
    if (!ok) return;
    await deleteDoc(doc(db, "opportunities", opp.id));
    if (published?.id === opp.id) setPublished(null);
    await onPublished();
    onToast("Opportunity deleted permanently.");
  };

  const card = dark ? "surface-dark border text-zinc-100" : "surface-light border text-[#18181B]";
  const input = dark
    ? "bg-[#09090B] border-white/[0.12] text-zinc-100 placeholder-zinc-500 focus:border-zinc-400 outline-none"
    : "bg-white border-[#E4E4E7] text-[#18181B] placeholder-zinc-400 focus:border-[#18181B] outline-none";

  return (
    <div className="space-y-5">
      <div>
        <h1 className={`text-xl font-semibold tracking-tight ${dark ? "text-zinc-50" : "text-[#18181B]"}`}>
          Upload Opportunity
        </h1>
        <p className={`text-xs font-medium mt-0.5 ${dark ? "text-zinc-400" : "text-zinc-500"}`}>
          Posting as {selectedRole?.label || "Placement Representative"}
        </p>
      </div>

      {/* Collapsible AI Auto-Fill */}
      <div className={`rounded-xl p-4 ${card}`}>
        <button
          type="button"
          onClick={() => setAiOpen((v) => !v)}
          className="w-full flex items-center justify-between text-left gap-3"
        >
          <span className="flex items-center gap-2.5">
            <span
              className={`w-7 h-7 rounded-lg grid place-items-center border ${
                dark
                  ? "bg-white/[0.06] border-white/[0.1] text-zinc-200"
                  : "bg-[#F6F6F4] border-[#E4E4E7] text-[#18181B]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <span className="flex flex-col">
              <span className="font-semibold text-sm">AI Auto-Fill</span>
              <span className={`text-[11px] ${dark ? "text-zinc-400" : "text-zinc-500"}`}>
                Paste a WhatsApp notice or attach a circular photo
              </span>
            </span>
          </span>
          {aiOpen ? (
            <ChevronUp className={`w-4 h-4 shrink-0 ${dark ? "text-zinc-400" : "text-zinc-500"}`} />
          ) : (
            <ChevronDown className={`w-4 h-4 shrink-0 ${dark ? "text-zinc-400" : "text-zinc-500"}`} />
          )}
        </button>

        {aiOpen && (
          <div className={`mt-4 pt-3.5 border-t space-y-3 ${dark ? "border-white/[0.08]" : "border-[#E4E4E7]/80"}`}>
            <textarea
              rows={4}
              placeholder="Paste forwarded WhatsApp message..."
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className={`w-full p-3 rounded-lg border text-sm transition-colors ${input}`}
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <label
                className={`px-3.5 py-2 rounded-lg border text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-colors ${
                  dark
                    ? "border-white/[0.12] bg-white/[0.03] text-zinc-200 hover:bg-white/[0.07]"
                    : "border-[#E4E4E7] bg-[#F6F6F4] text-zinc-700 hover:bg-zinc-200/70"
                }`}
              >
                <ImagePlus className="w-4 h-4" />
                {imgData ? "Change Circular" : "Circular Photo"}
                <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
              </label>
              {imgData && (
                <span className={`text-xs font-medium ${dark ? "text-emerald-400" : "text-emerald-700"}`}>
                  Image attached
                </span>
              )}
              <button
                type="button"
                onClick={handleAiExtract}
                disabled={extracting || (!rawText.trim() && !imgData)}
                className={`ml-auto px-4 py-2 rounded-lg disabled:opacity-40 disabled:pointer-events-none text-xs font-medium flex items-center gap-1.5 ${
                  dark ? "btn-obsidian-dark" : "btn-obsidian-light"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {extracting ? "Extracting..." : "Auto-Fill Form"}
              </button>
            </div>
            {extractErr && (
              <p className={`text-xs font-medium break-words ${dark ? "text-rose-400" : "text-rose-600"}`}>
                {extractErr}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Manual Entry Form */}
      <form onSubmit={handlePublish} className={`rounded-xl p-5 space-y-4 ${card}`}>
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            required
            placeholder="Application Link (URL) *"
            value={form.applyUrl}
            onChange={(e) => setForm({ ...form, applyUrl: e.target.value })}
            className={`sm:col-span-2 px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${input}`}
          />
          <input
            required
            placeholder="Company Name *"
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            className={`px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${input}`}
          />
          <input
            required
            placeholder="Role / Internship Title *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className={`px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${input}`}
          />
          <select
            value={form.domain}
            onChange={(e) => setForm({ ...form, domain: e.target.value })}
            className={`px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${input}`}
          >
            {DOMAINS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className={`px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${input}`}
          >
            {TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <input
            placeholder="Location (e.g., Chennai)"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className={`px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${input}`}
          />
          <input
            placeholder="Stipend (e.g., ₹10,000/month)"
            value={form.stipend}
            onChange={(e) => setForm({ ...form, stipend: e.target.value })}
            className={`px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${input}`}
          />
          <input
            placeholder="Duration (e.g., 3 months)"
            value={form.duration}
            onChange={(e) => setForm({ ...form, duration: e.target.value })}
            className={`px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${input}`}
          />
          <select
            value={form.minCgpa}
            onChange={(e) => setForm({ ...form, minCgpa: e.target.value })}
            className={`px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${input}`}
          >
            {CGPA_OPTIONS.map((c) => (
              <option key={c} value={c}>CGPA: {c}</option>
            ))}
          </select>
          <input
            type="date"
            value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            className={`px-3.5 py-2.5 rounded-lg border text-sm tabular-nums transition-colors ${input}`}
          />
          <input
            placeholder="Skills (comma-separated)"
            value={form.skillsText}
            onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
            className={`px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${input}`}
          />
          <textarea
            rows={3}
            placeholder="Description / Eligibility notes"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={`sm:col-span-2 p-3.5 rounded-lg border text-sm transition-colors ${input}`}
          />
        </div>

        <div className="space-y-2">
          <p className={`text-xs font-medium ${dark ? "text-zinc-400" : "text-zinc-500"}`}>
            Year Eligibility
          </p>
          <div className="flex flex-wrap gap-1.5">
            {YEAR_OPTIONS.map((y) => {
              const active = form.yearEligibility.includes(y);
              return (
                <button
                  type="button"
                  key={y}
                  onClick={() => toggleItem("yearEligibility", y)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    active
                      ? dark
                        ? "bg-[#F4F4F5] border-[#F4F4F5] text-[#09090B]"
                        : "bg-[#18181B] border-[#18181B] text-white"
                      : dark
                      ? "bg-transparent border-white/[0.1] text-zinc-300 hover:border-white/[0.2]"
                      : "bg-[#F6F6F4] border-[#E4E4E7] text-zinc-700 hover:border-zinc-300"
                  }`}
                >
                  {y}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className={`text-xs font-medium ${dark ? "text-zinc-400" : "text-zinc-500"}`}>
            Departments
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DEPARTMENTS.map((d) => {
              const active = form.departments.includes(d);
              return (
                <button
                  type="button"
                  key={d}
                  onClick={() => toggleItem("departments", d)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    active
                      ? dark
                        ? "bg-[#F4F4F5] border-[#F4F4F5] text-[#09090B]"
                        : "bg-[#18181B] border-[#18181B] text-white"
                      : dark
                      ? "bg-transparent border-white/[0.1] text-zinc-300 hover:border-white/[0.2]"
                      : "bg-[#F6F6F4] border-[#E4E4E7] text-zinc-700 hover:border-zinc-300"
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={publishing}
          className={`w-full py-2.5 rounded-lg font-medium text-sm disabled:opacity-50 ${
            dark ? "btn-obsidian-dark" : "btn-obsidian-light"
          }`}
        >
          {publishing ? "Publishing..." : "Publish Opportunity"}
        </button>
      </form>

      {published && (
        <div
          className={`rounded-xl border p-5 space-y-3 ${
            dark
              ? "bg-emerald-950/25 border-emerald-500/30 text-zinc-100"
              : "bg-emerald-50/70 border-emerald-200 text-[#18181B]"
          }`}
        >
          <h3 className={`font-semibold text-sm ${dark ? "text-emerald-400" : "text-emerald-800"}`}>
            WhatsApp Announcement Ready
          </h3>
          <pre
            className={`p-3.5 rounded-lg text-xs whitespace-pre-wrap font-sans border ${
              dark
                ? "bg-[#09090B] border-white/[0.08] text-zinc-200"
                : "bg-white border-emerald-200/80 text-zinc-800"
            }`}
          >
            {formatWhatsAppAnnouncement(published.opp, published.id)}
          </pre>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => copyWa(published.opp, published.id)}
              className="flex-1 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              {copiedId === published.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedId === published.id ? "Copied" : "Copy for WhatsApp"}
            </button>
            <button
              type="button"
              onClick={() =>
                window.open(
                  `https://wa.me/?text=${encodeURIComponent(
                    formatWhatsAppAnnouncement(published.opp, published.id)
                  )}`,
                  "_blank"
                )
              }
              className={`px-4 py-2.5 rounded-lg border font-medium text-xs flex items-center gap-1.5 transition-colors ${
                dark
                  ? "bg-transparent border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10"
                  : "bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-50"
              }`}
            >
              <Share2 className="w-4 h-4" /> WhatsApp
            </button>
          </div>
        </div>
      )}

      {myPosts.length > 0 && (
        <div className="space-y-2.5">
          <h2 className={`text-sm font-semibold tracking-tight tabular-nums ${dark ? "text-zinc-200" : "text-[#18181B]"}`}>
            Your Uploads ({myPosts.length})
          </h2>
          {myPosts.map((o) => {
            const isArchived = o.status === "archived";
            return (
              <div
                key={o.id}
                className={`rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${card}`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-sm truncate">
                      {o.title} — {o.company}
                    </p>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                        isArchived
                          ? dark
                            ? "bg-zinc-800 border-zinc-700 text-zinc-400"
                            : "bg-zinc-100 border-zinc-200 text-zinc-600"
                          : dark
                          ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                          : "bg-emerald-50 border-emerald-200 text-emerald-700"
                      }`}
                    >
                      {isArchived ? "Archived" : "Published"}
                    </span>
                  </div>
                  <p className={`text-xs tabular-nums ${dark ? "text-zinc-400" : "text-zinc-500"}`}>
                    {o.viewCount || 0} views · {o.appliedCount || 0} applied
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyWa(o, o.id)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                      dark
                        ? "border-white/[0.1] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08]"
                        : "border-[#E4E4E7] bg-white text-zinc-700 hover:bg-[#F6F6F4]"
                    }`}
                  >
                    {copiedId === o.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedId === o.id ? "Copied" : "WA"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleArchiveClick(o)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                      dark
                        ? "border-white/[0.12] bg-white/[0.03] text-zinc-200 hover:bg-white/[0.08]"
                        : "border-[#E4E4E7] bg-[#F6F6F4] text-zinc-700 hover:bg-zinc-200/70"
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

                  <button
                    type="button"
                    onClick={() => handleDeleteClick(o)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                      dark
                        ? "border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20"
                        : "border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100"
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
