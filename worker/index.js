const EXTRACTION_SCHEMA = {
  type: "OBJECT",
  properties: {
    company: { type: "STRING", nullable: true },
    title: { type: "STRING", nullable: true },
    category: {
      type: "STRING",
      enum: ["Internship", "Hackathon", "Competition", "Event", "Workshop", "Scholarship", "Full-time/Job"]
    },
    domain: {
      type: "STRING",
      enum: ["Software", "Cybersecurity", "AI", "Data Analytics", "Data Science", "Cloud", "Designing"]
    },
    type: {
      type: "STRING",
      enum: ["Online", "Hybrid", "On-site"]
    },
    location: { type: "STRING", nullable: true },
    stipend: { type: "STRING", nullable: true },
    duration: { type: "STRING", nullable: true },
    yearEligibility: {
      type: "ARRAY",
      items: { type: "STRING", enum: ["1st/2nd Year", "Pre-Final Year", "Final Year"] }
    },
    minCgpa: { type: "STRING", nullable: true },
    departments: { type: "ARRAY", items: { type: "STRING" } },
    skills: { type: "ARRAY", items: { type: "STRING" } },
    deadline: { type: "STRING", nullable: true, description: "YYYY-MM-DD if clear, else exact text" },
    description: { type: "STRING", nullable: true },
    applyUrl: { type: "STRING", nullable: true }
  },
  required: ["category", "domain", "type", "yearEligibility", "departments", "skills"]
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({ ok: true, service: "campusflow-worker" }, 200);
    }

    if (url.pathname === "/api/extract" && request.method === "POST") {
      return handleExtract(request, env);
    }

    if (url.pathname.startsWith("/opp/") && request.method === "GET") {
      const oppId = decodeURIComponent(url.pathname.slice("/opp/".length).split("/")[0] || "");
      return handleOpportunityOg(request, env, oppId);
    }

    return env.ASSETS.fetch(request);
  }
};

async function handleExtract(request, env) {
  try {
    if (!env.GEMINI_API_KEY || !env.FIREBASE_WEB_API_KEY) {
      return json({ error: "Worker secrets GEMINI_API_KEY / FIREBASE_WEB_API_KEY not configured." }, 500);
    }

    const authHeader = request.headers.get("Authorization") || "";
    const idToken = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!idToken) return json({ error: "Sign in required to use AI Auto-Fill." }, 401);

    const authRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_WEB_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken })
      }
    );
    if (!authRes.ok) return json({ error: "Invalid or expired login session." }, 401);

    const authData = await authRes.json();
    const userEmail = authData?.users?.[0]?.email?.toLowerCase();
    if (!userEmail) return json({ error: "Verified email session required." }, 403);

    const allowedList = (env.ALLOWED_AI_EMAILS || "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);

    if (allowedList.length > 0 && !allowedList.includes(userEmail)) {
      return json({ error: "Your account is not in ALLOWED_AI_EMAILS." }, 403);
    }

    const { rawText = "", imageBase64 = null, imageMimeType = "image/jpeg" } = await request.json();
    if (!rawText.trim() && !imageBase64) {
      return json({ error: "Paste a notice message or upload a circular image first." }, 400);
    }

    const parts = [
      {
        text: `Extract internship, hackathon, competition, event, workshop, scholarship, or placement/job opportunity details from this WhatsApp notice or circular image.
Rules:
- NEVER invent missing details. Return null for unknown strings and [] for unknown arrays.
- Classify category cleanly into one of: "Internship", "Hackathon", "Competition", "Event", "Workshop", "Scholarship", "Full-time/Job".
- Map Remote / Work from Home / Online to type = "Online".
- Map departments cleanly from: CSE, IT, AI & DS, AI & ML, Cybersecurity, ECE, EEE, MECH, CIVIL.
- Copy the application URL verbatim if present.
- Keep description concise (2-3 plain sentences).

Notice text:
${rawText}`
      }
    ];

    if (imageBase64) {
      parts.push({ inlineData: { mimeType: imageMimeType, data: imageBase64 } });
    }

    const primary = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const models = [...new Set([primary, "gemini-3.6-flash", "gemini-3.8-flash"])];
    let lastStatus = 502;
    let lastError = "";
    const errors = [];

    for (const model of models) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: EXTRACTION_SCHEMA
            }
          })
        }
      );

      if (geminiRes.ok) {
        const geminiData = await geminiRes.json();
        const text = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) return json({ error: "Empty AI response." }, 502);
        return json({ data: JSON.parse(text), model }, 200);
      }

      lastStatus = geminiRes.status;
      const rawErr = await geminiRes.text();
      let errMsg = rawErr;
      try {
        const parsed = JSON.parse(rawErr);
        errMsg = parsed?.error?.message || rawErr;
      } catch {
        // Keep raw text when response body is not JSON
      }
      lastError = errMsg || `HTTP ${lastStatus}`;
      errors.push({ model, status: lastStatus, message: lastError });
    }

    return json(
      {
        error: `Gemini error (${lastStatus}): ${lastError}`,
        details: lastError,
        attempts: errors
      },
      lastStatus
    );
  } catch (err) {
    return json({ error: err.message || "Extraction error" }, 500);
  }
}

async function handleOpportunityOg(request, env, oppId) {
  const spaResponse = await env.ASSETS.fetch(new URL("/", request.url));
  if (!oppId || !env.FIREBASE_PROJECT_ID) return spaResponse;

  try {
    const docUrl = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/opportunities/${encodeURIComponent(oppId)}`;
    const docRes = await fetch(docUrl);
    if (!docRes.ok) return spaResponse;

    const doc = await docRes.json();
    const f = doc.fields || {};
    if (f.status?.stringValue !== "published") return spaResponse;

    const company = f.company?.stringValue || "Internship";
    const title = f.title?.stringValue || "Opportunity";
    const stipend = f.stipend?.stringValue;
    const type = f.type?.stringValue;
    const deadline = f.deadline?.stringValue;

    const ogTitle = `${title} — ${company}`;
    const descParts = [
      stipend ? `Stipend: ${stipend}` : null,
      type || null,
      deadline ? `Deadline: ${deadline}` : null
    ].filter(Boolean);

    const ogDesc = descParts.length
      ? `${descParts.join(" · ")} | View & apply on CampusFlow.`
      : "View eligibility, details, and apply on CampusFlow.";

    const injected = `
      <meta property="og:type" content="website" />
      <meta property="og:title" content="${escapeHtml(ogTitle)}" />
      <meta property="og:description" content="${escapeHtml(ogDesc)}" />
      <meta property="og:url" content="${escapeHtml(request.url)}" />
      <meta name="twitter:card" content="summary" />
    `;

    return new HTMLRewriter()
      .on('meta[property^="og:"]', { element(el) { el.remove(); } })
      .on("title", { element(el) { el.setInnerContent(ogTitle); } })
      .on("head", { element(el) { el.append(injected, { html: true }); } })
      .transform(spaResponse);
  } catch {
    return spaResponse;
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
