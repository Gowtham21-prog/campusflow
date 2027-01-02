export function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function getDeviceId() {
  let id = localStorage.getItem("cf_device_id");
  if (!id) {
    id = "dev_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    localStorage.setItem("cf_device_id", id);
  }
  return id;
}

export function formatDateShort(val) {
  if (!val) return "Not specified";
  if (typeof val === "object" && typeof val.toDate === "function") {
    return val.toDate().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }
  const s = String(val);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    }
  }
  return s;
}

export function parseStipendValue(str) {
  if (!str) return 0;
  const s = String(str).toLowerCase();
  if (s.includes("unpaid")) return 0;
  const match = s.replace(/,/g, "").match(/(\d+(\.\d+)?)/);
  if (!match) return 0;
  let num = parseFloat(match[1]);
  if (/\d+\s*k\b/.test(s)) num *= 1000;
  if (s.includes("lpa")) num *= 8333;
  return Math.round(num);
}

export function isExpiringSoon(deadline) {
  return getDeadlineStatus(deadline) === "closing_soon";
}

export function getDeadlineStatus(deadline) {
  if (!deadline || !/^\d{4}-\d{2}-\d{2}/.test(String(deadline))) return null;
  const datePart = String(deadline).slice(0, 10);
  const endOfDay = new Date(`${datePart}T23:59:59`).getTime();
  if (Number.isNaN(endOfDay)) return null;
  const diffDays = (endOfDay - Date.now()) / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return "expired";
  if (diffDays <= 5) return "closing_soon";
  return "open";
}

function titleCaseCity(raw) {
  const lower = raw.toLowerCase();
  if (
    lower === "remote" ||
    lower === "online" ||
    lower === "wfh" ||
    lower === "work from home" ||
    lower === "anywhere" ||
    lower === "online / anywhere"
  ) {
    return "Remote";
  }
  if (
    lower === "pan india" ||
    lower === "pan-india" ||
    lower === "across india" ||
    lower === "all india"
  ) {
    return "Pan India";
  }
  if (lower === "bangalore") return "Bengaluru";
  if (lower === "delhi ncr" || lower === "ncr" || lower === "delhi/ncr") return "Delhi NCR";
  if (lower === "hyderbad") return "Hyderabad";
  return raw
    .split(/\s+/)
    .map((word) => {
      if (word.length <= 3 && word === word.toUpperCase() && /^[A-Z]+$/.test(word)) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

export function parseLocations(rawLocation) {
  if (!rawLocation) return [];
  const raw = Array.isArray(rawLocation) ? rawLocation.join(", ") : String(rawLocation);
  const parts = raw
    .replace(/\band\b/gi, ",")
    .split(/[,/|;&\n]+/)
    .map((s) => s.replace(/^[\s\-–—.]+|[\s\-–—.]+$/g, "").trim())
    .filter(Boolean);

  const seen = new Set();
  const result = [];
  for (const part of parts) {
    const normalized = titleCaseCity(part);
    const key = normalized.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(normalized);
    }
  }
  return result;
}

export function formatYearEligibility(years) {
  if (!Array.isArray(years) || years.length === 0) return [];
  const lowerSet = new Set(years.map((y) => String(y).trim().toLowerCase()));
  const hasFinal = lowerSet.has("final year");
  const hasPreFinal = lowerSet.has("pre-final year") || lowerSet.has("prefinal year");

  if (hasFinal && hasPreFinal) {
    const others = years.filter((y) => {
      const l = String(y).trim().toLowerCase();
      return l !== "final year" && l !== "pre-final year" && l !== "prefinal year";
    });
    return [...others, "Final/Pre-Final Year"];
  }
  return years;
}

export function normalizeCategory(raw) {
  const s = String(raw || "").trim();
  if (!s) return "Internship";
  const lower = s.toLowerCase();
  if (lower.includes("hack")) return "Hackathon";
  if (lower.includes("comp") || lower.includes("contest") || lower.includes("challenge")) return "Competition";
  if (lower.includes("workshop") || lower.includes("bootcamp") || lower.includes("training")) return "Workshop";
  if (lower.includes("event") || lower.includes("webinar") || lower.includes("summit") || lower.includes("meetup") || lower.includes("seminar")) return "Event";
  if (lower.includes("scholar") || lower.includes("fellowship") || lower.includes("grant")) return "Scholarship";
  if (lower.includes("full-time") || lower.includes("full time") || lower.includes("job") || lower.includes("placement") || lower.includes("fte")) return "Full-time/Job";
  if (lower.includes("intern")) return "Internship";
  return s;
}

export function getCategoryStyle(category, dark) {
  const norm = normalizeCategory(category);
  const map = {
    Internship: {
      light: "bg-sky-100/80 text-sky-800 border-sky-200/90",
      dark: "bg-sky-500/15 text-sky-300 border-sky-400/30",
      icon: "text-sky-500"
    },
    Hackathon: {
      light: "bg-amber-100/85 text-amber-900 border-amber-200/90",
      dark: "bg-amber-500/15 text-amber-300 border-amber-400/30",
      icon: "text-amber-500"
    },
    Competition: {
      light: "bg-rose-100/80 text-rose-800 border-rose-200/90",
      dark: "bg-rose-500/15 text-rose-300 border-rose-400/30",
      icon: "text-rose-500"
    },
    Event: {
      light: "bg-emerald-100/80 text-emerald-800 border-emerald-200/90",
      dark: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
      icon: "text-emerald-500"
    },
    Workshop: {
      light: "bg-emerald-100/80 text-emerald-800 border-emerald-200/90",
      dark: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
      icon: "text-emerald-500"
    },
    Scholarship: {
      light: "bg-orange-100/85 text-orange-800 border-orange-200/90",
      dark: "bg-orange-500/15 text-orange-300 border-orange-400/30",
      icon: "text-orange-500"
    },
    "Full-time/Job": {
      light: "bg-teal-100/80 text-teal-800 border-teal-200/90",
      dark: "bg-teal-500/15 text-teal-300 border-teal-400/30",
      icon: "text-teal-500"
    }
  };
  const fallback = {
    light: "bg-[#F3ECE2] text-[#4A433B] border-[#E4DAD0]",
    dark: "bg-[#2D2A32] text-[#E6DFD6] border-[#3F3B45]",
    icon: "text-[#FF5A36]"
  };
  const entry = map[norm] || fallback;
  return { label: norm, cls: dark ? entry.dark : entry.light, iconCls: entry.icon };
}

export function normalizeUrl(url) {
  const s = String(url || "").trim();
  if (!s) return "";
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}

export function formatWhatsAppAnnouncement(opp, oppId) {
  const link = `${window.location.origin}/opp/${oppId}`;
  const lines = [
    `*${opp.title || "Internship Opportunity"}*`,
    opp.company ? `Company: *${opp.company}*` : null,
    "",
    opp.category ? `• *Category:* ${opp.category}` : null,
    opp.domain ? `• *Domain:* ${opp.domain}` : null,
    opp.stipend ? `• *Stipend:* ${opp.stipend}` : null,
    opp.type ? `• *Mode:* ${opp.type}${opp.location ? ` (${opp.location})` : ""}` : null,
    opp.departments?.length ? `• *Departments:* ${opp.departments.join(", ")}` : null,
    opp.yearEligibility?.length ? `• *Year:* ${formatYearEligibility(opp.yearEligibility).join(", ")}` : null,
    opp.deadline ? `• *Deadline:* ${formatDateShort(opp.deadline)}` : null,
    "",
    "View details & apply:",
    link
  ];
  return lines.filter((l) => l !== null).join("\n");
}

export function compressImageFile(file, maxDim = 1400, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve({ base64: dataUrl.split(",")[1], mimeType: "image/jpeg", previewUrl: dataUrl });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function validateResume(r) {
  const errors = {};
  if (!r.fullName.trim()) errors.fullName = "Full name is required.";
  else if (r.fullName.trim().length < 2) errors.fullName = "Enter a valid full name.";

  if (!r.email.trim()) errors.email = "Email is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim())) errors.email = "Enter a valid email address.";

  if (!r.phone.trim()) errors.phone = "Phone number is required.";
  else if (!/^\+?\d[\d\s-]{8,14}\d$/.test(r.phone.trim())) errors.phone = "Enter a valid 10-digit phone number.";

  if (r.linkedin.trim() && !/^(https?:\/\/)?(www\.)?linkedin\.com\/.+/i.test(r.linkedin.trim())) {
    errors.linkedin = "Enter a valid LinkedIn profile URL.";
  }
  if (r.github.trim() && !/^(https?:\/\/)?(www\.)?github\.com\/.+/i.test(r.github.trim())) {
    errors.github = "Enter a valid GitHub profile URL.";
  }

  if (!r.college.trim()) errors.college = "College name is required.";
  if (!r.degree.trim()) errors.degree = "Degree & Department are required.";

  if (!r.gradYear.trim()) errors.gradYear = "Graduation year is required.";
  else if (!/^(202[4-9]|203[0-5])$/.test(r.gradYear.trim())) errors.gradYear = "Use a 4-digit year (e.g., 2027).";

  if (r.cgpa.trim()) {
    const val = parseFloat(r.cgpa);
    if (Number.isNaN(val) || val < 0 || val > 10) errors.cgpa = "CGPA must be between 0 and 10.";
  }

  if (!r.skills.trim()) errors.skills = "List at least 2 skills (comma-separated).";

  r.projects.forEach((p, idx) => {
    const any = p.title.trim() || p.tech.trim() || p.desc.trim();
    if (any && !p.title.trim()) errors[`project_${idx}_title`] = "Project title is required.";
    if (any && !p.desc.trim()) errors[`project_${idx}_desc`] = "Add a short project description.";
  });

  r.experience.forEach((e, idx) => {
    const any = e.role.trim() || e.org.trim() || e.duration.trim() || e.desc.trim();
    if (any && !e.role.trim()) errors[`exp_${idx}_role`] = "Role is required.";
    if (any && !e.org.trim()) errors[`exp_${idx}_org`] = "Organization is required.";
  });

  return errors;
}

export function downloadResumePdf(r) {
  const skillsList = r.skills.split(",").map((s) => s.trim()).filter(Boolean);
  const validProjects = r.projects.filter((p) => p.title.trim() || p.desc.trim());
  const validExp = r.experience.filter((e) => e.role.trim() || e.org.trim());

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(r.fullName)} — Resume</title>
<style>
  body { font-family: "Plus Jakarta Sans", "Segoe UI", Arial, sans-serif; color: #24201c; margin: 32px; line-height: 1.48; font-size: 13px; }
  h1 { margin: 0; font-size: 24px; letter-spacing: -0.4px; }
  .meta { color: #6d6358; margin-top: 4px; font-size: 12px; }
  h2 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.9px; color: #e84825; border-bottom: 1.5px solid #ece6dc; padding-bottom: 4px; margin: 18px 0 8px; }
  .row { display: flex; justify-content: space-between; font-weight: 700; }
  .sub { color: #6d6358; font-size: 12px; }
  .item { margin-bottom: 10px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { background: #faf6f0; border: 1px solid #e6dfd4; padding: 2px 8px; border-radius: 6px; font-size: 12px; color: #3f3730; }
</style>
</head>
<body>
  <h1>${escapeHtml(r.fullName)}</h1>
  <div class="meta">
    ${[r.email, r.phone, r.location, r.linkedin, r.github].filter(Boolean).map(escapeHtml).join("  •  ")}
  </div>
  ${r.summary.trim() ? `<h2>Summary</h2><p>${escapeHtml(r.summary)}</p>` : ""}
  <h2>Education</h2>
  <div class="row"><span>${escapeHtml(r.college)}</span><span>${escapeHtml(r.gradYear)}</span></div>
  <div class="sub">${escapeHtml(r.degree)}${r.cgpa ? ` · CGPA: ${escapeHtml(r.cgpa)}` : ""}</div>
  ${skillsList.length ? `<h2>Skills</h2><div class="chips">${skillsList.map((s) => `<span class="chip">${escapeHtml(s)}</span>`).join("")}</div>` : ""}
  ${validProjects.length ? `<h2>Projects</h2>${validProjects.map((p) => `<div class="item"><div class="row"><span>${escapeHtml(p.title)}</span><span class="sub">${escapeHtml(p.tech)}</span></div><div>${escapeHtml(p.desc)}</div></div>`).join("")}` : ""}
  ${validExp.length ? `<h2>Experience</h2>${validExp.map((e) => `<div class="item"><div class="row"><span>${escapeHtml(e.role)} — ${escapeHtml(e.org)}</span><span class="sub">${escapeHtml(e.duration)}</span></div><div>${escapeHtml(e.desc)}</div></div>`).join("")}` : ""}
  ${r.achievements.trim() ? `<h2>Achievements</h2><p style="white-space:pre-line">${escapeHtml(r.achievements)}</p>` : ""}
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  const win = window.open("", "_blank");
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  } else {
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(r.fullName || "resume").replace(/\s+/g, "_")}_Resume.html`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
