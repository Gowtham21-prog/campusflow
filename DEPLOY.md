# CampusFlow — Free Deployment Guide (Cloudflare Workers + Firebase)

## 1. Extract & Install
```bash
unzip campusflow.zip -d campusflow
cd campusflow
npm install
cp .env.example .env
cp .dev.vars.example .dev.vars
```

## 2. Firebase Setup (Spark Plan — ₹0)
1. Go to https://console.firebase.google.com and create a project.
2. **Authentication → Sign-in method**: enable **Google** and **Email/Password**.
3. **Firestore Database → Create database** (Production mode).
4. Open **Firestore → Rules**, paste `firestore.rules`, and click **Publish**.
5. **Project Settings → General → Add Web App**: copy `apiKey`, `authDomain`, `projectId`, and `appId` into `.env`.

## 3. Gemini Free Tier API Key (for AI Auto-Fill)
1. Go to https://aistudio.google.com → **Get API key** (no billing needed).
2. Paste it into `.dev.vars` along with `FIREBASE_WEB_API_KEY` and `FIREBASE_PROJECT_ID`.

## 4. Test Locally (Frontend + Worker + WhatsApp OG Tags)
```bash
npm run preview:worker
```
Open `http://127.0.0.1:8787`.

## 5. Deploy Live to Cloudflare Workers (₹0)
```bash
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put FIREBASE_WEB_API_KEY
npx wrangler secret put FIREBASE_PROJECT_ID
npm run deploy
```

## 6. Authorize Live Domain for Google Sign-In
Copy your deployed URL (`campusflow.<subdomain>.workers.dev`) and add it under:
**Firebase Console → Authentication → Settings → Authorized domains → Add domain**.
