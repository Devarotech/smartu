# SmartYou — WAEC & JAMB Adaptive Study Platform

SmartYou is a mobile-first adaptive exam preparation platform helping Nigerian secondary-school students pass **WASSCE** and **JAMB UTME** at their first sitting.

## Key Features
- **17-Subject Question Bank & 15-Question Landing Sprint**: Try 15 mixed or subject-specific WAEC/JAMB questions with instant 5-part explanations before signing up.
- **Adaptive Mastery & CBT Mock Simulator**: Timed JAMB UTME & WASSCE CBT interface with rough-work scratchpad, question grid filters, and topic mastery diagnostics.
- **KaTeX Math & Science Rendering + Audio Read-Aloud**: Crisp formula typesetting for Mathematics, Physics, and Chemistry alongside offline-ready audio read-aloud.
- **Grounded AI Tutor**: Pre-answer Socratic hints and grounded follow-up Q&A on worked solutions.
- **Live 1v1 WebSocket Duels**: Real-time head-to-head challenge rooms with instant score updates and presence tracking.
- **Teacher Classroom Heatmaps & Parent Reports**: Class-wide topic mastery heatmaps, assignments, and shareable, expirable read-only parent progress links (`/report/:token`).
- **Offline-First PWA**: Installable mobile web app with IndexedDB attempt queueing and automatic sync.

---

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, KaTeX, `vite-plugin-pwa`
- **Backend**: Node.js, Express, `ws` WebSocket server (`/ws/duels`)
- **Database**: PostgreSQL with Drizzle ORM

---

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set your PostgreSQL `DATABASE_URL` and `GEMINI_API_KEY`.
3. Push the database schema:
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts
   ```
4. Start the development server on port `3000`:
   ```bash
   npm run dev
   ```

---

## Deployment Guide

### Option A — Vercel (Frontend) + Cloud Run / Railway / Render (Backend)
Because SmartYou uses an Express API, PostgreSQL, and **persistent WebSockets (`/ws/duels`)**, Vercel hosts the static frontend while a Node/Docker host runs the backend server:

1. **Deploy the Backend** (Google Cloud Run, Railway, or Render) from this GitHub repository using the included `Dockerfile` (or `npm run build` + `npm start`):
   - Set environment variables:
     - `DATABASE_URL` — your PostgreSQL connection string
     - `GEMINI_API_KEY` — server-side Gemini API key
     - `SESSION_SECRET` — strong random 32+ character string for persistent sessions
     - `FRONTEND_ORIGIN` — your Vercel domain(s), e.g. `https://your-app.vercel.app`
     - `PORT` — `3000` (or platform-provided port)
2. **Deploy the Frontend on Vercel**:
   - Import this GitHub repository in Vercel (`vercel.json` automatically sets Vite build and SPA routing).
   - Set Vercel Environment Variables:
     - `VITE_API_BASE_URL` = `https://your-backend-domain`
     - `VITE_WS_BASE_URL` = `wss://your-backend-domain` *(optional; auto-derived from `VITE_API_BASE_URL` if omitted)*
   - Deploy! Every push to `main` on GitHub automatically rebuilds both services.

### Option B — Single-Host Full-Stack Deploy (Simplest)
Connect this GitHub repository directly to **Google Cloud Run**, **Railway**, or **Render** using the included `Dockerfile`. The Express server serves both the built Vite frontend (`dist/`) and `/api/*` + `/ws/duels` from a single URL with no cross-origin configuration needed:
- Set `DATABASE_URL`, `GEMINI_API_KEY`, and `SESSION_SECRET` (leave `VITE_API_BASE_URL` and `FRONTEND_ORIGIN` empty).
