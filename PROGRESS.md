# 🗓️ MannMitra — Development Log

A day-by-day changelog of the 30-day build. Each entry maps to a git commit.

---

## Day 1 — Project scaffolding & backend foundation

**Goal:** Stand up a clean, runnable backend skeleton with production-grade plumbing.

- Initialised the monorepo (npm workspaces: `server` + `client`), `.gitignore`, `.env.example`.
- **Config layer:** environment validation with Zod (`config/env.js`), structured Pino logger,
  resilient MongoDB connector with retry/backoff.
- **HTTP foundation:** Express app with Helmet, CORS, compression, cookie-parser, morgan logging,
  and a global rate limiter. Bootable server with graceful shutdown + `/api/health` probe.
- **Error handling:** central `ApiError` class, `asyncHandler`, and an error middleware that
  normalises Zod / Mongoose / duplicate-key errors into clean JSON.
- **Middleware:** JWT authentication (with optional/guest mode), role-based authorization,
  request validation, and per-route rate limiters (api/auth/chat).
- **Data models (Mongoose):** `User` (roles + anonymous handle), `Screening`, `Booking`,
  `MoodEntry`, `Resource`, `Post` (forum), `ChatSession`.

**Result:** `npm run dev:server` boots and `/api/health` returns `{ status: "ok" }`.

---
<!-- New day entries are appended above this line as the project progresses. -->
