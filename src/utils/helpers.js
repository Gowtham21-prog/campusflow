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
    opp.domain ? `• *Domain:* ${opp.domain}` : null,
    opp.stipend ? `• *Stipend:* ${opp.stipend}` : null,
    opp.type ? `• *Mode:* ${opp.type}${opp.location ? ` (${opp.location})` : ""}` : null,
    opp.departments?.length ? `• *Departments:* ${opp.departments.join(", ")}` : null,
    opp.yearEligibility?.length ? `• *Year:* ${opp.yearEligibility.join(", ")}` : null,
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
  body { font-family: "Inter", "Segoe UI", Arial, sans-serif; color: #18181b; margin: 32px; line-height: 1.45; font-size: 13px; }
  h1 { margin: 0; font-size: 24px; letter-spacing: -0.4px; }
  .meta { color: #52525b; margin-top: 4px; font-size: 12px; }
  h2 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.9px; color: #18181b; border-bottom: 1px solid #e4e4e7; padding-bottom: 4px; margin: 18px 0 8px; }
  .row { display: flex; justify-content: space-between; font-weight: 700; }
  .sub { color: #52525b; font-size: 12px; }
  .item { margin-bottom: 10px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { background: #f4f4f5; border: 1px solid #e4e4e7; padding: 2px 8px; border-radius: 6px; font-size: 12px; }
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
