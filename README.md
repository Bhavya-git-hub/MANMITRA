# 🧠 MannMitra — AI-Based Student Mental Health Support System

> **MannMitra ("Mind-Friend")** is a confidential, stigma-free digital wellbeing platform for
> students in higher education. Talk to an empathetic AI companion, self-screen with validated
> tools, book a campus counsellor anonymously, learn coping skills, track your mood, and lean on
> a moderated peer community — all in one installable web app.

> ⚠️ **Safety notice:** MannMitra is a supportive *first-aid* tool, **not** a substitute for
> professional care or emergency services. Every AI surface detects crisis language and surfaces
> real helplines. If you are in immediate danger, call your local emergency number.

---

## ✨ Features

| # | Feature | Status |
|---|---------|--------|
| 1 | **Mitra** — empathetic AI first-aid chatbot (Gemini + RAG + crisis detection) | 🚧 |
| 2 | Self-assessment screening (PHQ-9 / GAD-7 / GHQ-12) | 🚧 |
| 3 | Confidential, anonymous counsellor booking | 🚧 |
| 4 | Psychoeducational resource hub (multilingual, offline via PWA) | 🚧 |
| 5 | Moderated peer-support community | 🚧 |
| 6 | Mood tracker + private journal with trends | 🚧 |
| 7 | Crisis / SOS quick-access helplines | 🚧 |
| 8 | Admin/counsellor dashboard (anonymised analytics) | 🚧 |

Cross-cutting: JWT auth + 3-role RBAC, guest mode, i18n (en/hi/+1), PWA, rate limiting,
security headers, structured logging, tests + CI.

---

## 🏗️ Tech Stack

- **Frontend:** React + Vite (PWA), Tailwind CSS, React Router, React Query, Zustand, i18next, Recharts
- **Backend:** Node.js + Express, MongoDB (Mongoose), JWT, Socket.io, Zod, Helmet, Pino
- **AI:** Google Gemini (free tier) with a fast rule-based crisis-detection safety layer
- **Infra (all free tiers):** Vercel (client) · Render (API) · MongoDB Atlas · Brevo/Resend (email)

## 📁 Structure

```
mannmitra/
├─ server/   # Express + MongoDB API
└─ client/   # React (Vite) PWA   [added on Day 8]
```

## 🚀 Getting Started

```bash
# 1. Install dependencies (workspaces)
npm install

# 2. Configure environment
cp .env.example server/.env      # fill in MONGO_URI, JWT secrets, GEMINI_API_KEY

# 3. Load the starter content (resource library + demo accounts)
npm run seed                     # add --fresh to reload, --no-users for content only

# 4. Run the API + client together
npm run dev                      # API :5000 · client :5173
```

Seeding is idempotent, so it is safe to re-run. Outside production it also creates demo
accounts (`admin@`, `counsellor.priya@`, `counsellor.arjun@`, `student.demo@mannmitra.app`)
with the password `MannMitra!2025` — override with `SEED_PASSWORD`. In production those
accounts are skipped unless you pass `--demo-users` *and* set `SEED_PASSWORD` yourself.

You'll need a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster and a free
[Gemini API key](https://aistudio.google.com/app/apikey). See `.env.example` for all variables.

## 🗓️ Development Log

Built as a 30-day college software-engineering project. See [`PROGRESS.md`](./PROGRESS.md) for
the day-by-day changelog.

## 📄 License

MIT — for educational use. Helpline data must be kept accurate for any real deployment.
