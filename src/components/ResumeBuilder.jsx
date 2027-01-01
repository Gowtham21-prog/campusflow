import React, { useMemo, useState } from "react";
import { Plus, Trash2, Download, Eye, Edit3, Check } from "lucide-react";
import { EMPTY_RESUME } from "../utils/constants";
import { safeRead, safeWrite, validateResume, downloadResumePdf } from "../utils/helpers";

export default function ResumeBuilder({ dark, onToast }) {
  const [resume, setResume] = useState(() => safeRead("cf_resume_v1", EMPTY_RESUME));
  const [touched, setTouched] = useState({});
  const [showAllErrors, setShowAllErrors] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  const errors = useMemo(() => validateResume(resume), [resume]);
  const hasErrors = Object.keys(errors).length > 0;

  const updateField = (field, value) => {
    setResume((prev) => ({ ...prev, [field]: value }));
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const updateArray = (key, idx, field, value) => {
    setResume((prev) => {
      const next = [...prev[key]];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, [key]: next };
    });
    setTouched((prev) => ({ ...prev, [`${key === "projects" ? "project" : "exp"}_${idx}_${field}`]: true }));
  };

  const showErr = (k) => (showAllErrors || touched[k]) && errors[k];

  const handleSave = () => {
    setShowAllErrors(true);
    if (hasErrors) {
      onToast("Fix the highlighted resume errors first.");
      return;
    }
    safeWrite("cf_resume_v1", resume);
    onToast("Resume saved.");
  };

  const handlePreviewOrDownload = (download = false) => {
    setShowAllErrors(true);
    if (hasErrors) {
      onToast("Fix the highlighted resume errors first.");
      return;
    }
    safeWrite("cf_resume_v1", resume);
    if (download) downloadResumePdf(resume);
    else setPreviewMode(true);
  };

  const panel = dark ? "surface-dark border text-[#F6F1EA]" : "surface-light border text-[#24201C]";
  const headingCls = `text-xs font-bold uppercase tracking-[0.08em] ${dark ? "text-[#FF9B85]" : "text-[#E84825]"}`;
  const inputCls = (errKey) =>
    `w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-all ${
      showErr(errKey)
        ? "border-rose-500 ring-1 ring-rose-500"
        : dark
        ? "bg-[#141316] border-[#2D2A32] text-[#F6F1EA] placeholder-[#7B7482] focus:border-[#FF5A36] focus:ring-2 focus:ring-[#FF5A36]/20"
        : "bg-[#FFFBF5] border-[#E6DFD4] text-[#24201C] placeholder-[#9C9286] focus:border-[#FF5A36] focus:ring-2 focus:ring-[#FF5A36]/20"
    }`;

  if (previewMode) {
    const skills = resume.skills.split(",").map((s) => s.trim()).filter(Boolean);
    const validProjects = resume.projects.filter((p) => p.title.trim() || p.desc.trim());
    const validExp = resume.experience.filter((e) => e.role.trim() || e.org.trim());

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className={`text-xl font-bold tracking-tight ${dark ? "text-[#FAF6F0]" : "text-[#24201C]"}`}>
            Resume Preview
          </h1>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode(false)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                dark
                  ? "border-[#35313C] text-[#E6DFD6] hover:bg-[#2A2630]"
                  : "border-[#E6DFD4] bg-white text-[#24201C] hover:bg-[#FAF6F0]"
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit
            </button>
            <button
              type="button"
              onClick={() => downloadResumePdf(resume)}
              className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 btn-coral"
            >
              <Download className="w-3.5 h-3.5" /> Download PDF
            </button>
          </div>
        </div>

        <div className="bg-white text-[#24201C] rounded-2xl border border-[#ECE6DC] p-6 sm:p-8 shadow-sm space-y-5 text-sm">
          <div className="border-b border-[#ECE6DC] pb-4">
            <h2 className="text-2xl font-bold tracking-tight">{resume.fullName}</h2>
            <p className="text-xs text-[#6D6358] mt-1">
              {[resume.email, resume.phone, resume.location, resume.linkedin, resume.github]
                .filter(Boolean)
                .join("  •  ")}
            </p>
          </div>

          {resume.summary.trim() && (
            <section>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#E84825] mb-1">Summary</h3>
              <p className="text-[#3F3730] leading-relaxed">{resume.summary}</p>
            </section>
          )}

          <section>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#E84825] mb-1">Education</h3>
            <div className="flex justify-between font-bold">
              <span>{resume.college}</span>
              <span className="tabular-nums">{resume.gradYear}</span>
            </div>
            <p className="text-xs text-[#6D6358] tabular-nums">
              {resume.degree}
              {resume.cgpa ? ` · CGPA: ${resume.cgpa}` : ""}
            </p>
          </section>

          {skills.length > 0 && (
            <section>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#E84825] mb-1.5">Skills</h3>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((s) => (
                  <span key={s} className="px-2.5 py-0.5 bg-[#FAF6F0] border border-[#E6DFD4] rounded-lg text-xs font-semibold text-[#3F3730]">
                    {s}
                  </span>
                ))}
              </div>
            </section>
          )}

          {validProjects.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#E84825]">Projects</h3>
              {validProjects.map((p, i) => (
                <div key={i}>
                  <div className="flex justify-between gap-2 font-bold">
                    <span>{p.title}</span>
                    <span className="text-xs font-medium text-[#7A7065]">{p.tech}</span>
                  </div>
                  <p className="text-[#3F3730] text-xs mt-0.5">{p.desc}</p>
                </div>
              ))}
            </section>
          )}

          {validExp.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#E84825]">Experience</h3>
              {validExp.map((e, i) => (
                <div key={i}>
                  <div className="flex justify-between gap-2 font-bold">
                    <span>{e.role} — {e.org}</span>
                    <span className="text-xs font-medium text-[#7A7065] tabular-nums">{e.duration}</span>
                  </div>
                  <p className="text-[#3F3730] text-xs mt-0.5">{e.desc}</p>
                </div>
              ))}
            </section>
          )}

          {resume.achievements.trim() && (
            <section>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#E84825] mb-1">Achievements</h3>
              <p className="text-[#3F3730] whitespace-pre-line text-xs">{resume.achievements}</p>
            </section>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className={`text-xl font-bold tracking-tight ${dark ? "text-[#FAF6F0]" : "text-[#24201C]"}`}>
          Create ur Resume
        </h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSave}
            className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              dark
                ? "border-[#35313C] text-[#E6DFD6] hover:bg-[#2A2630]"
                : "border-[#E6DFD4] bg-white text-[#24201C] hover:bg-[#FAF6F0]"
            }`}
          >
            <Check className="w-3.5 h-3.5" /> Save
          </button>
          <button
            type="button"
            onClick={() => handlePreviewOrDownload(false)}
            className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 btn-coral"
          >
            <Eye className="w-3.5 h-3.5" /> Preview & Download
          </button>
        </div>
      </div>

      <section className={`rounded-2xl p-5 space-y-3 ${panel}`}>
        <h2 className={headingCls}>Personal Details</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <input placeholder="Full Name *" value={resume.fullName} onChange={(e) => updateField("fullName", e.target.value)} onBlur={() => setTouched((t) => ({ ...t, fullName: true }))} className={inputCls("fullName")} />
            {showErr("fullName") && <p className="text-xs text-rose-500 mt-1">{errors.fullName}</p>}
          </div>
          <div>
            <input type="email" placeholder="Email *" value={resume.email} onChange={(e) => updateField("email", e.target.value)} onBlur={() => setTouched((t) => ({ ...t, email: true }))} className={inputCls("email")} />
            {showErr("email") && <p className="text-xs text-rose-500 mt-1">{errors.email}</p>}
          </div>
          <div>
            <input placeholder="Phone Number *" value={resume.phone} onChange={(e) => updateField("phone", e.target.value)} onBlur={() => setTouched((t) => ({ ...t, phone: true }))} className={inputCls("phone")} />
            {showErr("phone") && <p className="text-xs text-rose-500 mt-1">{errors.phone}</p>}
          </div>
          <div>
            <input placeholder="City / Location" value={resume.location} onChange={(e) => updateField("location", e.target.value)} className={inputCls("location")} />
          </div>
          <div>
            <input placeholder="LinkedIn URL" value={resume.linkedin} onChange={(e) => updateField("linkedin", e.target.value)} onBlur={() => setTouched((t) => ({ ...t, linkedin: true }))} className={inputCls("linkedin")} />
            {showErr("linkedin") && <p className="text-xs text-rose-500 mt-1">{errors.linkedin}</p>}
          </div>
          <div>
            <input placeholder="GitHub URL" value={resume.github} onChange={(e) => updateField("github", e.target.value)} onBlur={() => setTouched((t) => ({ ...t, github: true }))} className={inputCls("github")} />
            {showErr("github") && <p className="text-xs text-rose-500 mt-1">{errors.github}</p>}
          </div>
        </div>
        <textarea rows={2} placeholder="Short Career Summary (optional)" value={resume.summary} onChange={(e) => updateField("summary", e.target.value)} className={inputCls("summary")} />
      </section>

      <section className={`rounded-2xl p-5 space-y-3 ${panel}`}>
        <h2 className={headingCls}>Education & Skills</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <input placeholder="College Name *" value={resume.college} onChange={(e) => updateField("college", e.target.value)} onBlur={() => setTouched((t) => ({ ...t, college: true }))} className={inputCls("college")} />
            {showErr("college") && <p className="text-xs text-rose-500 mt-1">{errors.college}</p>}
          </div>
          <div>
            <input placeholder="Degree & Department (e.g., B.E. CSE) *" value={resume.degree} onChange={(e) => updateField("degree", e.target.value)} onBlur={() => setTouched((t) => ({ ...t, degree: true }))} className={inputCls("degree")} />
            {showErr("degree") && <p className="text-xs text-rose-500 mt-1">{errors.degree}</p>}
          </div>
          <div>
            <input placeholder="Graduation Year (e.g., 2027) *" value={resume.gradYear} onChange={(e) => updateField("gradYear", e.target.value)} onBlur={() => setTouched((t) => ({ ...t, gradYear: true }))} className={inputCls("gradYear")} />
            {showErr("gradYear") && <p className="text-xs text-rose-500 mt-1">{errors.gradYear}</p>}
          </div>
          <div>
            <input placeholder="CGPA (0 - 10)" value={resume.cgpa} onChange={(e) => updateField("cgpa", e.target.value)} onBlur={() => setTouched((t) => ({ ...t, cgpa: true }))} className={inputCls("cgpa")} />
            {showErr("cgpa") && <p className="text-xs text-rose-500 mt-1">{errors.cgpa}</p>}
          </div>
        </div>
        <div>
          <input placeholder="Skills (comma-separated: React, Java, Python, SQL) *" value={resume.skills} onChange={(e) => updateField("skills", e.target.value)} onBlur={() => setTouched((t) => ({ ...t, skills: true }))} className={inputCls("skills")} />
          {showErr("skills") && <p className="text-xs text-rose-500 mt-1">{errors.skills}</p>}
        </div>
      </section>

      <section className={`rounded-2xl p-5 space-y-3 ${panel}`}>
        <div className="flex items-center justify-between">
          <h2 className={headingCls}>Projects</h2>
          <button
            type="button"
            onClick={() => setResume((r) => ({ ...r, projects: [...r.projects, { title: "", tech: "", desc: "" }] }))}
            className={`text-xs font-bold flex items-center gap-1 transition-colors ${
              dark ? "text-[#FF9B85] hover:text-white" : "text-[#E84825] hover:text-[#C83D1D]"
            }`}
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
        {resume.projects.map((p, idx) => (
          <div
            key={idx}
            className={`p-3.5 rounded-xl border space-y-2.5 ${
              dark ? "border-[#2D2A32] bg-[#141316]/60" : "border-[#ECE6DC] bg-[#FAF6F0]/70"
            }`}
          >
            <div className="grid sm:grid-cols-2 gap-2.5">
              <div>
                <input placeholder="Project Title" value={p.title} onChange={(e) => updateArray("projects", idx, "title", e.target.value)} className={inputCls(`project_${idx}_title`)} />
                {showErr(`project_${idx}_title`) && <p className="text-xs text-rose-500 mt-1">{errors[`project_${idx}_title`]}</p>}
              </div>
              <input placeholder="Tech Stack" value={p.tech} onChange={(e) => updateArray("projects", idx, "tech", e.target.value)} className={inputCls(`project_${idx}_tech`)} />
            </div>
            <div>
              <textarea rows={2} placeholder="What you built & impact" value={p.desc} onChange={(e) => updateArray("projects", idx, "desc", e.target.value)} className={inputCls(`project_${idx}_desc`)} />
              {showErr(`project_${idx}_desc`) && <p className="text-xs text-rose-500 mt-1">{errors[`project_${idx}_desc`]}</p>}
            </div>
            {resume.projects.length > 1 && (
              <button
                type="button"
                onClick={() => setResume((r) => ({ ...r, projects: r.projects.filter((_, i) => i !== idx) }))}
                className={`text-xs font-semibold flex items-center gap-1 ${dark ? "text-rose-400 hover:text-rose-300" : "text-rose-600 hover:text-rose-700"}`}
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
            )}
          </div>
        ))}
      </section>

      <section className={`rounded-2xl p-5 space-y-3 ${panel}`}>
        <div className="flex items-center justify-between">
          <h2 className={headingCls}>Experience / Internships</h2>
          <button
            type="button"
            onClick={() => setResume((r) => ({ ...r, experience: [...r.experience, { role: "", org: "", duration: "", desc: "" }] }))}
            className={`text-xs font-bold flex items-center gap-1 transition-colors ${
              dark ? "text-[#FF9B85] hover:text-white" : "text-[#E84825] hover:text-[#C83D1D]"
            }`}
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
        {resume.experience.map((exp, idx) => (
          <div
            key={idx}
            className={`p-3.5 rounded-xl border space-y-2.5 ${
              dark ? "border-[#2D2A32] bg-[#141316]/60" : "border-[#ECE6DC] bg-[#FAF6F0]/70"
            }`}
          >
            <div className="grid sm:grid-cols-3 gap-2.5">
              <div>
                <input placeholder="Role" value={exp.role} onChange={(e) => updateArray("experience", idx, "role", e.target.value)} className={inputCls(`exp_${idx}_role`)} />
                {showErr(`exp_${idx}_role`) && <p className="text-xs text-rose-500 mt-1">{errors[`exp_${idx}_role`]}</p>}
              </div>
              <div>
                <input placeholder="Company / Org" value={exp.org} onChange={(e) => updateArray("experience", idx, "org", e.target.value)} className={inputCls(`exp_${idx}_org`)} />
                {showErr(`exp_${idx}_org`) && <p className="text-xs text-rose-500 mt-1">{errors[`exp_${idx}_org`]}</p>}
              </div>
              <input placeholder="Duration" value={exp.duration} onChange={(e) => updateArray("experience", idx, "duration", e.target.value)} className={inputCls(`exp_${idx}_dur`)} />
            </div>
            <textarea rows={2} placeholder="Key contributions" value={exp.desc} onChange={(e) => updateArray("experience", idx, "desc", e.target.value)} className={inputCls(`exp_${idx}_desc`)} />
            {resume.experience.length > 1 && (
              <button
                type="button"
                onClick={() => setResume((r) => ({ ...r, experience: r.experience.filter((_, i) => i !== idx) }))}
                className={`text-xs font-semibold flex items-center gap-1 ${dark ? "text-rose-400 hover:text-rose-300" : "text-rose-600 hover:text-rose-700"}`}
              >
                <Trash2 className="w-3.5 h-3.5" /> Remove
              </button>
            )}
          </div>
        ))}

        <textarea
          rows={2}
          placeholder="Achievements / Certifications (optional)"
          value={resume.achievements}
          onChange={(e) => updateField("achievements", e.target.value)}
          className={inputCls("achievements")}
        />
      </section>

      <div className="flex gap-2.5">
        <button
          type="button"
          onClick={() => handlePreviewOrDownload(false)}
          className="flex-1 py-3 rounded-xl font-bold text-sm btn-coral"
        >
          Generate Resume Preview
        </button>
        <button
          type="button"
          onClick={() => handlePreviewOrDownload(true)}
          className={`px-5 py-3 rounded-xl border font-bold text-sm flex items-center gap-1.5 transition-colors ${
            dark
              ? "border-[#35313C] bg-[#1D1B20] text-[#F6F1EA] hover:bg-[#2A2630]"
              : "border-[#E6DFD4] bg-white text-[#24201C] hover:bg-[#FAF6F0]"
          }`}
        >
          <Download className="w-4 h-4" /> PDF
        </button>
      </div>
    </div>
  );
}
