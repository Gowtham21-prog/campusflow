import React, { useState } from "react";
import { addDoc, collection, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { Sparkles, ImagePlus, Copy, Check, Share2, Archive, ChevronDown, ChevronUp } from "lucide-react";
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
      if (!res.ok) throw new Error(json.error || "AI extraction failed.");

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

  const toggleArchive = async (opp) => {
    await updateDoc(doc(db, "opportunities", opp.id), {
      status: opp.status === "published" ? "archived" : "published",
      updatedAt: serverTimestamp()
    });
    await onPublished();
  };

  const card = dark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900";
  const input = dark
    ? "bg-slate-800 border-slate-700 text-white placeholder-slate-400"
    : "bg-white border-slate-300 text-slate-900 placeholder-slate-400";

  return (
    <div className="space-y-5">
      <div>
        <h1 className={`text-lg font-extrabold ${dark ? "text-white" : "text-slate-900"}`}>
          Upload Opportunity
        </h1>
        <p className="text-xs font-semibold text-indigo-500">
          Posting as {selectedRole?.label || "Placement Representative"}
        </p>
      </div>

      {/* Collapsible Futuristic AI Auto-Fill */}
      <div className="rounded-3xl p-[1.5px] bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 shadow-sm">
        <div className={`rounded-[22px] p-4 ${dark ? "bg-slate-900" : "bg-white"}`}>
          <button
            type="button"
            onClick={() => setAiOpen((v) => !v)}
            className="w-full flex items-center justify-between text-left"
          >
            <span className="flex items-center gap-2 font-bold text-sm bg-gradient-to-r from-indigo-500 to-fuchsia-500 bg-clip-text text-transparent">
              <Sparkles className="w-4 h-4 text-fuchsia-500" />
              AI Auto-Fill (Paste WhatsApp Notice or Circular)
            </span>
            {aiOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {aiOpen && (
            <div className="mt-3 space-y-3">
              <textarea
                rows={4}
                placeholder="Paste forwarded WhatsApp message..."
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                className={`w-full p-3 rounded-2xl border text-sm ${input}`}
              />
              <div className="flex flex-wrap items-center gap-2.5">
                <label className={`px-3.5 py-2 rounded-2xl border text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${dark ? "border-slate-700 text-slate-200" : "border-slate-300 text-slate-700"}`}>
                  <ImagePlus className="w-4 h-4" />
                  {imgData ? "Change Circular" : "Circular Photo"}
                  <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
                </label>
                {imgData && <span className="text-xs text-emerald-500 font-semibold">Image attached</span>}
                <button
                  type="button"
                  onClick={handleAiExtract}
                  disabled={extracting || (!rawText.trim() && !imgData)}
                  className="ml-auto px-4 py-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {extracting ? "Extracting..." : "Auto-Fill Form"}
                </button>
              </div>
              {extractErr && <p className="text-xs text-rose-500 font-medium">{extractErr}</p>}
            </div>
          )}
        </div>
      </div>

      {/* Manual Entry Form */}
      <form onSubmit={handlePublish} className={`rounded-3xl border p-5 space-y-4 ${card}`}>
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            required
            placeholder="Application Link (URL) *"
            value={form.applyUrl}
            onChange={(e) => setForm({ ...form, applyUrl: e.target.value })}
            className={`sm:col-span-2 px-3.5 py-2.5 rounded-2xl border text-sm ${input}`}
          />
          <input
            required
            placeholder="Company Name *"
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            className={`px-3.5 py-2.5 rounded-2xl border text-sm ${input}`}
          />
          <input
            required
            placeholder="Role / Internship Title *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className={`px-3.5 py-2.5 rounded-2xl border text-sm ${input}`}
          />
          <select value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} className={`px-3.5 py-2.5 rounded-2xl border text-sm ${input}`}>
            {DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={`px-3.5 py-2.5 rounded-2xl border text-sm ${input}`}>
            {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input placeholder="Location (e.g., Chennai)" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className={`px-3.5 py-2.5 rounded-2xl border text-sm ${input}`} />
          <input placeholder="Stipend (e.g., ₹10,000/month)" value={form.stipend} onChange={(e) => setForm({ ...form, stipend: e.target.value })} className={`px-3.5 py-2.5 rounded-2xl border text-sm ${input}`} />
          <input placeholder="Duration (e.g., 3 months)" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} className={`px-3.5 py-2.5 rounded-2xl border text-sm ${input}`} />
          <select value={form.minCgpa} onChange={(e) => setForm({ ...form, minCgpa: e.target.value })} className={`px-3.5 py-2.5 rounded-2xl border text-sm ${input}`}>
            {CGPA_OPTIONS.map((c) => <option key={c} value={c}>CGPA: {c}</option>)}
          </select>
          <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className={`px-3.5 py-2.5 rounded-2xl border text-sm ${input}`} />
          <input placeholder="Skills (comma-separated)" value={form.skillsText} onChange={(e) => setForm({ ...form, skillsText: e.target.value })} className={`px-3.5 py-2.5 rounded-2xl border text-sm ${input}`} />
          <textarea rows={3} placeholder="Description / Eligibility notes" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`sm:col-span-2 p-3.5 rounded-2xl border text-sm ${input}`} />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-500">Year Eligibility</p>
          <div className="flex flex-wrap gap-1.5">
            {YEAR_OPTIONS.map((y) => (
              <button
                type="button"
                key={y}
                onClick={() => toggleItem("yearEligibility", y)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition ${
                  form.yearEligibility.includes(y)
                    ? "bg-indigo-600 text-white"
                    : dark ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-700"
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-500">Departments</p>
          <div className="flex flex-wrap gap-1.5">
            {DEPARTMENTS.map((d) => (
              <button
                type="button"
                key={d}
                onClick={() => toggleItem("departments", d)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition ${
                  form.departments.includes(d)
                    ? "bg-indigo-600 text-white"
                    : dark ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-700"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={publishing}
          className="w-full py-3 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white font-bold text-sm shadow-md"
        >
          {publishing ? "Publishing..." : "Publish Opportunity"}
        </button>
      </form>

      {published && (
        <div className={`rounded-3xl border p-5 space-y-3 ${dark ? "bg-emerald-950/30 border-emerald-800" : "bg-emerald-50 border-emerald-200"}`}>
          <h3 className="font-bold text-sm text-emerald-600">WhatsApp Announcement Ready</h3>
          <pre className={`p-3.5 rounded-2xl text-xs whitespace-pre-wrap font-sans border ${dark ? "bg-slate-900 border-slate-800 text-slate-200" : "bg-white border-emerald-200 text-slate-800"}`}>
            {formatWhatsAppAnnouncement(published.opp, published.id)}
          </pre>
          <div className="flex gap-2">
            <button
              onClick={() => copyWa(published.opp, published.id)}
              className="flex-1 py-2.5 rounded-2xl bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-1.5"
            >
              {copiedId === published.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedId === published.id ? "Copied" : "Copy for WhatsApp"}
            </button>
            <button
              onClick={() =>
                window.open(
                  `https://wa.me/?text=${encodeURIComponent(
                    formatWhatsAppAnnouncement(published.opp, published.id)
                  )}`,
                  "_blank"
                )
              }
              className="px-4 py-2.5 rounded-2xl bg-white text-emerald-700 border border-emerald-300 font-bold text-xs flex items-center gap-1.5"
            >
              <Share2 className="w-4 h-4" /> WhatsApp
            </button>
          </div>
        </div>
      )}

      {myPosts.length > 0 && (
        <div className="space-y-2.5">
          <h2 className={`text-sm font-bold ${dark ? "text-slate-200" : "text-slate-800"}`}>
            Your Uploads ({myPosts.length})
          </h2>
          {myPosts.map((o) => (
            <div key={o.id} className={`rounded-2xl border p-3.5 flex items-center justify-between gap-2 ${card}`}>
              <div className="min-w-0">
                <p className="font-bold text-sm truncate">{o.title} — {o.company}</p>
                <p className="text-xs text-slate-500">
                  {o.status} · {o.viewCount || 0} views · {o.appliedCount || 0} applied
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => copyWa(o, o.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold ${dark ? "bg-slate-800 text-slate-200" : "bg-slate-100 text-slate-700"}`}
                >
                  {copiedId === o.id ? "Copied" : "WA"}
                </button>
                <button
                  onClick={() => toggleArchive(o)}
                  title={o.status === "published" ? "Archive" : "Republish"}
                  className={`p-1.5 rounded-xl border ${dark ? "border-slate-700 text-slate-400" : "border-slate-200 text-slate-500"}`}
                >
                  <Archive className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
