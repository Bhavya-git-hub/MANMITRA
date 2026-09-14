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
## Day 6 — Moderated peer-support forum

**Goal:** A safe, anonymous space for students to support each other — safety-first, never
de-anonymising, and self-moderating on crisis language.

- **Auto-moderation** (`services/forum/moderation.js`) reuses the deterministic
  `crisisDetector` the chatbot uses: every post/comment body is scanned as it's written.
  High-risk → the thread is **flagged for staff** and the author is handed **helpline
  escalation** in the response, but the content is **not silenced** (peers can still respond).
  Medium distress → flagged for review; low/none → clean.
- **Forum API** (`/api/forum`):
  - Guest-friendly reads — `GET /posts` (full-text search + topic filter + `new`/`top` sort +
    pagination) and `GET /posts/:id`. Hidden posts are invisible to everyone but moderators.
  - Student participation — `POST /posts`, `POST /posts/:id/comments`,
    `POST /posts/:id/upvote` (toggle), `POST /posts/:id/report`, and delete-own.
  - Moderation (counsellor + admin) — `GET /moderation/queue`, `PATCH .../moderate`
    (hide/unhide + resolve flags), and per-comment hide.
- **Anonymity, enforced at serialization.** A single `serializePost` projector guarantees the
  real `author` ObjectId and the raw `upvotes` voter list are **never** sent to any client
  (not even admins) — authors appear only as `authorAnon` (snapshotted at write time), and
  votes collapse to `upvoteCount` + `hasUpvoted`. `"top"` is sorted by vote count in the DB
  (aggregation), not per-page.
- **Search:** added a weighted `$text` index on the `Post` collection (title > body).
- **Safety touch-up:** verification surfaced a false negative in the shared crisis detector —
  gerund forms like *"killing myself"* / *"hanging myself"* slipped past the `-ing`-less
  patterns. Tightened `kill`/`hang` HIGH-risk patterns to catch them (benefits chat + SOS too;
  false negatives are the one thing the detector must not do).

**Result:** Students post and reply anonymously; crisis language auto-flags the thread and
shows the author helplines without hiding them; moderators get a queue and hide/resolve tools;
no endpoint ever leaks a real identity or who upvoted what. Verified end-to-end (29 assertions)
against an in-memory Mongo.

---
## Day 7 — Mood tracking & trends

**Goal:** A private daily check-in + journal that turns into an at-a-glance trend the student
actually finds motivating.

- **One entry per day**, upsert semantics — re-submitting a day overwrites it (guaranteed by the
  unique `{user, date}` index), so `PUT /api/mood` is idempotent and safe to retry.
- **Mood API** (`/api/mood`, student-only, always scoped to `req.user`):
  - `PUT /` check-in (mood 1–5 + tags + private note, any day key, defaults to today).
  - `GET /` windowed history (`from`/`to`/`limit`), `GET /today` (or `null`).
  - `GET /stats` — trend summary over the last `days` days: average, mood distribution,
    top tags, **current check-in streak**, plus a `series` array for the chart.
  - `DELETE /:date`.
- **Zero-dependency analytics** (`services/mood/trends.js`) — pure functions for day-key
  arithmetic, streaks, and summarisation (no timezone/date library). The streak has a **one-day
  grace**: it counts from yesterday when today isn't logged yet, so it doesn't read 0 all
  morning and punish the user before they've had a chance to check in.
- **Privacy:** entries never cross users — every query is filtered by `req.user._id`; there is
  no cross-user or staff read path (mood data is the student's alone).

**Result:** A student checks in once a day, sees their streak and a 30-day trend, and keeps a
private journal — all personal, all their own. Verified end-to-end (27 assertions incl. unit
tests for streak/summary math) against an in-memory Mongo.

---
## Day 8 — Admin analytics (aggregate & anonymised)

**Goal:** Give staff the institutional picture — where students are struggling and whether the
safety net is catching people — without ever exposing a student.

- **Analytics API** (`/api/admin/analytics`, admin-only, rolling `?days=` window):
  - `/overview` — headline tiles (students, counsellors, screenings, chats, bookings, posts,
    mood check-ins, escalated chats).
  - `/screening` — volume + severity mix per instrument, avg score, self-harm flag rate, trend.
  - `/mood` — aggregate daily mood series, distribution, top tags.
  - `/forum` — volume by topic + moderation backlog (flagged, hidden, still-to-action).
  - `/bookings` — counsellor capacity utilisation (booked / published slots), status + mode mix.
  - `/crisis` — the safety dashboard: chat sessions by risk tier, escalations, screening
    self-harm flags, forum crisis flags. **Counts only** — never who, never what was said.
- **Privacy is the feature, not a footnote.** All aggregation lives in
  `services/analytics/analyticsService.js` under two hard rules: no per-student row/id/free text
  ever leaves it, and **small cells are suppressed**. In a mental-health context a bucket of one
  ("1 student severe on 2026-07-14") is re-identifying when combined with outside knowledge, so
  any cohort below `MIN_COHORT` (5) reports `null` + `suppressed: true` rather than a number —
  and suppression blanks the derived stats (`avgScore`, `avgMood`) too, not just the count.
- **Honest clients:** every response echoes `meta.minCohort`, so the dashboard can label a
  suppressed bucket *"fewer than 5 — hidden to protect privacy"* instead of rendering it as 0.
- Rates are only reported once their own denominator clears the floor.

**Result:** An admin gets a real dashboard — severity trends, crisis volume, moderation backlog,
counsellor utilisation — that is mathematically incapable of pointing at an individual. Verified
end-to-end (32 assertions), including an anonymity sweep that scans every endpoint's payload for
student emails, `anonId`s, and ObjectIds.

---
## Day 9 — Client PWA scaffold + auth flow

**Goal:** Stand up the React PWA that the eight backend days were building toward — installable,
offline-aware, and wired to the real auth contract. Root `npm run dev` / `build` work for the
first time.

- **Tooling:** Vite + React 18, Tailwind (calm teal brand tokens), and `vite-plugin-pwa`
  (auto-updating service worker, web manifest, app icon). Dev server **proxies `/api` → the
  Express server on :5000**, so the httpOnly `mm_refresh` cookie (scoped to `/api/auth`) stays
  first-party — no CORS/credentials dance in dev; prod points `VITE_API_URL` at the API origin.
- **Auth, done properly** (`store/auth.js` + `lib/api.js`):
  - The access token lives **in memory only** (Zustand store, never localStorage). Persistence is
    the refresh cookie's job: on boot the app calls `/auth/refresh`, so a reload silently
    re-authenticates without exposing a long-lived token to XSS.
  - The API client transparently **refreshes on 401 and replays** the original request, with a
    single shared in-flight refresh so a burst of calls triggers exactly one `/auth/refresh`, not
    a stampede. A failed refresh clears the session.
  - Zustand (not context) was chosen deliberately so the plain-module API client can read the
    token and clear auth without a React tree.
- **Shell + first screens:** app layout with anon-handle-aware nav, `ProtectedRoute` (holds on a
  spinner during boot refresh instead of flashing `/login`), Home (hero + feature grid), Login,
  Register (matches the server's password policy + consent + language), a thin authenticated
  Dashboard, and 404. Register/Login surface the API's normalized error messages.
- **Safety on the client too:** an always-visible **“Need help now”** SOS button (no auth, no
  LLM) fetches `/api/sos`, and **falls back to a baked-in helpline list** so the crisis surface
  works even fully offline / if the API is down — it can never fail closed. Mirrors the backend's
  always-on SOS invariant.

**Result:** `npm run dev` runs API + client together; a student can register, log in, stay
logged in across reloads, and reach a guarded dashboard — appearing to everyone else only as
their `Mitra-XXXXXX` handle. Verified: production `vite build` (PWA SW + manifest emitted) and a
dev-server boot serving the app shell. Feature screens (chat, screening, booking, forum, mood)
hang off the dashboard tiles on later days.

---
## Day 10 — Mitra chat screen (the first real feature UI)

**Goal:** Wire the Day 3 chatbot to an actual conversation screen — including guest mode and,
most importantly, the crisis surface.

- **Chat screen** (`pages/Chat.jsx`): message bubbles, typing indicator, auto-scroll, "New chat",
  stable `sessionId` across turns, and RAG `sources` shown as chips under a reply. On a network
  error the student's text is **restored to the input** rather than lost — losing what someone
  just typed about their mental state is the wrong failure mode.
- **Guest mode honoured.** `/chat` is deliberately **public** — the backend supports anonymous
  chat, so a student in distress can talk to Mitra without signing up first. `lib/guest.js`
  persists a random `guestKey` in localStorage (not a secret, carries no identity) so anonymous
  history survives a reload; it is sent **only** when logged out, since the server scopes
  ownership by account otherwise.
- **Escalation surfaced inline** (`EscalationCard`), never collapsible or dismissible — if the
  safety layer decided a student should see helplines, the UI doesn't get to hide them.
- **Tone follows risk level, and that's a safety decision.** Live testing confirmed the detector
  is biased toward false positives by design: "stressed about my exams" returns `risk: low` *with*
  an escalation payload. Rendering a red emergency alarm on every mildly stressed message would
  desensitise students to it and blunt the signal when it's genuinely high. So `high` shouts
  (red, `aria-live="assertive"`), everything else offers gently (amber, `polite`).
- **Helpline rendering de-duplicated** into a shared `HelplineList`, now used by both the SOS
  modal and the escalation card — the most important content in the app can't drift between copies.
- Chat wired into the nav, the Home feature grid, and the Dashboard tile.

**Result:** A student — signed in or completely anonymous — can hold a real conversation with
Mitra, and crisis language surfaces accurate helplines inline. Verified live end-to-end against a
running API through the Vite proxy (14 assertions): guest chat, session continuity, the crisis
path (`risk: high` + escalation + real helplines), guest history, and the guards (no `guestKey`
→ 400, empty message → 400, unknown session → 404). Also confirmed graceful degradation — with
no `GEMINI_API_KEY` the canned empathetic fallback still returns a usable reply.

---
## Day 11 — Self-screening UI (PHQ-9 / GAD-7 / GHQ-12)

**Goal:** Put the Day 4 instruments in front of students — readable before signup, scored and
banded after, with the self-harm escalation surfaced exactly as the backend intends.

- **Screening hub** (`pages/Screening.jsx`): one card per instrument (name, framing question,
  length, honest time estimate), plus the signed-in student's own result history.
- **Questionnaire** (`pages/ScreeningTool.jsx`): accessible `fieldset`/`legend` radio groups, a
  sticky progress bar + submit that stays reachable without scrolling back down, and a result view
  with score / max, a severity meter, and the instrument's tailored advice.
- **The GHQ-12 trap, avoided.** GHQ-12 uses bimodal **0-0-1-1** scoring, so two of its four options
  share the value `0`. Keying the radio group on the option's *value* would make picking “Better
  than usual” also light up “Same as usual”. The UI tracks the chosen **option index** and only
  derives values at submit time. Verification asserts this property of the payload directly, so a
  future instrument with duplicate values can't silently reintroduce the bug.
- **Public to read, account to score** — mirroring the API, which serves `/screening/instruments`
  unauthenticated but requires a student for `POST /screening`. A guest can read every question
  before deciding to sign up; the submit button explains why it's disabled instead of bouncing
  them to `/login` mid-questionnaire and losing their answers.
- **Escalation, unchanged in spirit.** A PHQ-9 item-9 flag renders the same non-dismissible
  `EscalationCard` the chat uses. New `SeverityBadge` is deliberately *muted* — even “Severe” is a
  rose tint, not an alarm. A questionnaire band is not an emergency; the crisis surface is what
  shouts, and dressing every band as a red alert would dilute it.
- Wired into the nav, Home feature grid, and Dashboard tile.

**Result:** A student picks an instrument, answers it, and gets a scored, banded result with advice
— and helplines immediately if the self-harm item is flagged. Verified with 21 assertions
(instrument contract over real HTTP, the unauthenticated-submit guard, and the scoring service
across **every reachable severity band** of all three tools), plus a production `vite build` and a
dev-server run serving the new routes through the Vite API proxy.

> **Note on verification:** this session had no MongoDB available (the sandbox blocks the
> `mongodb-memory-server` binary download), so DB-backed paths — persistence and `/screening/history`
> — were exercised through the scoring service and the HTTP contract rather than a live database.

---
## Day 12 — Seed data: the resource library, demo accounts & availability

**Goal:** Make a fresh clone actually usable. `npm run seed` was wired into `package.json` on
Day 1 but pointed at a file that didn't exist — and without content, the Resource Hub is empty
*and* Mitra's RAG has nothing to ground answers in.

- **The library is real content, not filler** (`seed/resources.data.js`): 16 psychoeducational
  resources across 8 topics — anxiety, depression, sleep, exam stress, relationships, peer support,
  self-care, substance use — including 3 in Hindi. Each has a summary, 3+ search tags, and a body
  written to be *retrievable*: the words a distressed student actually types ("can't sleep",
  "no motivation", "panic") rather than clinical vocabulary, because the same `$text` index serves
  both the hub's search box and `services/ai/retriever.js`.
- **Seeder** (`seed/seed.js`) — **idempotent by construction.** Resources upsert on
  `(title, language)`, users upsert on email (keeping their `_id` and `anonId`, so data already
  attached to a demo account survives a re-seed), and slots lean on the existing unique
  `(counsellor, startsAt)` index — a duplicate key is treated as "already published", not an error.
- **It refuses to invent accounts in production.** The demo logins have known emails and a known
  password; seeding them into a production database would hand anyone who read this repo an admin
  account. Outside production they're created by default; in production they're skipped unless you
  pass `--demo-users` *and* set `SEED_PASSWORD` yourself.
- **`--fresh` only deletes what it may.** It clears seeded resources and **unbooked** slots only —
  wiping a booked slot would silently cancel a real student's session.
- Two counsellors get staggered weekday availability (10:00 / 11:00 / 14:00 / 16:00, 45 min, mixed
  in-person / video / phone) for the next two weeks, so the booking screens have something to show.

**Result:** `npm install && npm run seed && npm run dev` gives a working app with a stocked library,
a grounded chatbot, bookable slots, and one account per role. Verified with 15 assertions — every
document validated against **both** contracts it must satisfy (the Mongoose model *and* the
`POST /api/resources` Zod schema), upsert-key uniqueness, Devanagari in the Hindi entries, a
retrieval spot-check that common student phrasings hit the corpus, and a sweep confirming no entry
makes a diagnostic or "cure" claim.

> As on Day 11, no MongoDB was available in this session, so the seeder's document contracts and
> data were verified offline rather than by running it against a live database.

---
## Day 13 — Resource Hub UI

**Goal:** Make the Day 12 library browsable — search, filters, and a reading view — with the
whole thing public.

- **Hub** (`pages/Resources.jsx`): debounced full-text search, format and language selects, topic
  chips, a 9-per-page grid, and pagination.
- **Filters live in the URL, not in component state.** A search that helped someone is then
  shareable, survives a reload, and the back button steps through filters instead of leaving the
  page. Typing is debounced *into* the URL at 300 ms so a keystroke doesn't push a history entry
  or refire a query.
- **New endpoint `GET /api/resources/topics`** — distinct topics with counts, aggregated over
  published content. The chips are built from it rather than a hard-coded client list, so the UI
  can never offer a topic that returns nothing, or miss one an admin has just started using.
  Registered **above** `/:id`: left below it, `topics` would be matched as an id and rejected by
  the ObjectId validator before reaching the handler. Verification asserts exactly that ordering.
- **Stale responses can't win.** Each search effect cancels on cleanup, so a slow reply for
  "anx" can't overwrite the results for "anxiety".
- **Reading view** (`pages/ResourceDetail.jsx`) renders the body as **plain-text paragraphs, never
  HTML**. The content is admin-authored, but rendering it as markup would make the hub an XSS
  surface the moment an admin account is compromised or content is imported from elsewhere. Tags
  are clickable and drop back into search; the page ends by offering Mitra and a self-check,
  because reading only goes so far.
- Empty states are honest — a filtered miss offers "clear filters", while a genuinely empty library
  says to run `npm run seed`.

**Result:** A student (signed in or not) can search the library in English or Hindi, filter by topic
and format, and read a resource on a clean page. Verified with 15 assertions — route ordering for
`/topics` versus `/:id`, the paging/filter query contract including that every format and language
the UI offers is one the API accepts, and that every seeded topic is filterable — plus a production
build and a dev-server run compiling the new modules.

---
<!-- New day entries are appended above this line as the project progresses. -->
