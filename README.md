# PaceUp — CBSE Class 9 & Class 10 Gamified Study Platform

PaceUp is a colorful, gamified, desktop-first study platform built for **CBSE Class 9 and Class 10** students. It tracks the full NCERT syllabus, auto-switches into **Revision + Practice Mode** upon 100% syllabus completion, classifies chapters into customizable **Red / Yellow / Green Zones**, schedules **2-3-4 Day Spaced Repetition**, and generates **Gemini AI Daily & Weekly Study Plans** that respect manual overrides.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion (`motion`), Lucide React, Canvas Confetti
- **Backend Server:** Node.js + Express (`server.ts`) serving Vite in development and `dist/` in production
- **AI Engine:** Google Gemini API (`@google/genai`, `gemini-4-hydrogen`) via server-side `/api/ai/*` routes
- **Database & Auth:** Firebase Authentication (Google Sign-In + Email/Password) & Cloud Firestore (`firestore.rules` + `firebase-blueprint.json`)

---

## Project Structure

```text
├── server.ts                          # Express full-stack entry + Gemini AI routes
├── index.html                         # HTML entry + Outfit / Plus Jakarta Sans / JetBrains Mono
├── firebase-blueprint.json            # Firestore data schema blueprint
├── firebase-applet-config.json        # Public Firebase web SDK config
├── firestore.rules                    # Hardened Firestore security rules
├── .env.example                       # Environment variable template
└── src/
    ├── App.tsx                        # Workspace shell, sidebar nav, motion transitions
    ├── index.css                      # Tailwind v4 theme & typography tokens
    ├── types/paceup.ts                # Core TypeScript domain types
    ├── data/cbseSyllabus.ts           # Complete CBSE Class 9 & 10 catalog + badges
    ├── lib/
    │   ├── firebase.ts                # Firebase SDK init + structured error handler
    │   └── gamification.ts            # XP/levels, 234 scheduler, zone advisor logic
    ├── hooks/
    │   └── usePaceUpStore.ts          # Real-time Firestore sync + state mutations
    └── components/
        ├── AuthView.tsx               # Sign-in / Sign-up (Google + Email/Password)
        ├── OverviewDashboard.tsx      # KPI strip, mode switcher, today's queue
        ├── SyllabusTracker.tsx        # Editable chapters, topics, priority, AI zones
        ├── Revision234View.tsx        # Customizable 2-3-4 spaced repetition engine
        ├── AiPlannerView.tsx          # Daily/Weekly AI planner with locked overrides
        ├── PracticeAnalyticsView.tsx  # AI MCQ drills, weak-area radar, visual charts
        ├── ExamDatesheetView.tsx      # Subject countdowns & custom exam datesheet
        ├── ProfileGamificationView.tsx# Editable profile, badges, JSON backup export
        ├── ZoneControl.tsx            # Accessible Red / Yellow / Green zone controls
        └── ErrorBoundary.tsx          # React + Firestore error boundary
```

---

## Running Locally from GitHub

### 1. Clone & Install

```bash
git clone <your-github-repo-url>
cd paceup
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and add your Gemini API key:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="your_gemini_api_key_here"
APP_URL="http://localhost:3000"
```

### 3. Firebase Setup (for your own fork/environment)

The repository already includes `firebase-applet-config.json` and `firestore.rules`:
- **Google Sign-In** works out of the box on authorized domains (add `localhost` and your production domain under **Firebase Console → Authentication → Settings → Authorized domains**).
- To enable **Email & Password** sign-in on your own Firebase project, open **Firebase Console → Authentication → Sign-in method** and enable **Email/Password**.
- Deploy updated rules anytime using the Firebase CLI:

```bash
firebase deploy --only firestore:rules
```

### 4. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Production Build & Deployment

```bash
npm run lint
npm run build
NODE_ENV=production npm start
```

Set `GEMINI_API_KEY` and `NODE_ENV=production` in your hosting provider (Cloud Run, Railway, Render, Fly.io, or a Node server). The Express server on `server.ts` serves both `/api/ai/*` endpoints and the built static `dist/` frontend on port `3000` (or `process.env.PORT`).
