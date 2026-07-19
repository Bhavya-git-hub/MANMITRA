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

## Day 2 — Authentication & role-based access control

**Goal:** Real accounts, sessions, and roles — the gate every other feature sits behind.

- **Register / login** with bcrypt-hashed passwords and a password policy (Zod validated).
- **JWT sessions:** short-lived access token + long-lived refresh token stored in an httpOnly,
  SameSite cookie; `/api/auth/refresh` silently rotates access tokens; `/logout` clears it.
- **`/api/auth/me`** returns the current user; `GET` guarded by the `authenticate` middleware.
- **Guest mode** supported at the middleware level (`authenticate({ required: false })`) for the
  chatbot/forum to work anonymously later.
- Consent capture on registration (`consentAcceptedAt`) and students-only self-signup
  (counsellors/admins are provisioned).
- Auth endpoints wrapped with a strict rate limiter to blunt brute-force attempts.

**Result:** Full register → login → me → refresh → logout flow works against `/api/auth/*`.

---
## Day 3 — Mitra AI chatbot + crisis-safety layer

**Goal:** A working empathetic chatbot that is safe by construction and costs nothing to run.

- **Gemini client** (`services/ai/geminiClient.js`) wrapping `@google/generative-ai`, with
  **graceful degradation** — no API key or an API error falls back to a canned empathetic reply,
  so the chatbot never goes fully dark.
- **Chat orchestration** (`services/ai/chatService.js`): crisis-detect → RAG grounding →
  LLM reply → safety wrap. Deterministic detector runs first; the LLM is a *second opinion* only
  for ambiguous text, and we always take the **higher** risk level (never de-escalate).
- **HIGH-risk short-circuit:** on active-crisis language we skip the LLM entirely and return a
  fixed, safe message + helplines — no chance of a harmful generation at the worst moment.
- **Chat API** (`/api/chat`): send message, list sessions, fetch transcript — all working in
  **guest mode** (anonymous students via `guestKey`) as well as logged-in.
- **Always-on SOS** (`/api/sos`): crisis resources with no auth, no LLM, no DB write.
- Multilingual empathetic + crisis fallbacks (en / hi / pa).

**Result:** `POST /api/chat` returns grounded, safe replies; crisis phrases trigger escalation
with accurate helplines; the endpoint works with or without a `GEMINI_API_KEY`.

---

## Day 4 — Self-screening (PHQ-9 / GAD-7 / GHQ-12) + Resource Hub

**Goal:** Standardised self-assessment with real scoring, plus the content library behind RAG.

- **Screening instruments** (`services/screening/instruments.js`): PHQ-9, GAD-7, and GHQ-12 with
  published questions, options, cut-off **severity bands**, and tailored advice — one source of
  truth the client can render from.
- **Scoring service** validates answer length/range per tool and derives score → severity →
  advice. PHQ-9 **item 9 (self-harm)** flags risk and attaches crisis escalation to the result.
- **Screening API** (`/api/screening`): list instruments (public), submit + score (student,
  persisted), and personal history.
- **Resource Hub API** (`/api/resources`): public full-text search + topic/type/language filters
  + pagination for students; **admin-only** create/update/delete CRUD. Same `$text` index that
  grounds Mitra's RAG answers.

**Result:** A student can complete PHQ-9/GAD-7/GHQ-12 and get a scored, banded result with
safe escalation on the self-harm item; the resource library is searchable and admin-manageable.

---
## Day 5 — Anonymous counsellor booking

**Goal:** Let students book a counsellor without ever revealing who they are.

- **Slot model semantics** without touching the schema: availability is `student == null`,
  and the lifecycle rides the existing status enum — `pending` (open) → `confirmed` (booked) →
  `completed` / `cancelled`. Exported `BOOKING_MODES` so validator + model share one enum.
- **Booking API** (`/api/booking`):
  - Public discovery — `GET /counsellors` (staff directory) and `GET /slots` (open, future
    slots with counsellor/date/mode filters) so students can browse before logging in.
  - Counsellor — `POST /slots` publishes one or many slots (per-slot duplicate handling on the
    `counsellor+startsAt` unique index), `DELETE /slots/:id` (unbooked only), `GET /schedule`,
    `PATCH /:id` to complete a session + attach private notes.
  - Student — `POST /slots/:id/book`, `GET /mine`.
  - Shared — `PATCH /:id/cancel`, authorised inside the controller (either party, own record).
- **Race-safe booking:** claiming a slot is a conditional `findOneAndUpdate` (`student: null,
  status: 'pending'`) so two students racing the same slot can't both win; a `409` is returned
  to the loser, and a slot that lapsed mid-flight is released and rejected.
- **Anonymity invariant enforced:** anywhere a booked student is returned to a counsellor
  (`/schedule`, `/:id`) the student is projected to `anonId` **only** — never email or
  displayName. Students see counsellors by their real staff profile.

**Result:** A counsellor publishes availability; a student books a slot anonymously; each side
sees only what they should — counsellors see `Mitra-XXXXXX`, never a real identity.

---
<!-- New day entries are appended above this line as the project progresses. -->
