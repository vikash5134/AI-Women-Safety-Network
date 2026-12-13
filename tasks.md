# Tasks — AI Women's Safety Network

## Build Strategy

**Priority order:** Auth + Core UI → SOS (demoable core flow) → Location sharing → Community reporting → AI risk features

**Guiding principle:** Every phase ends with a working, demoable vertical slice. Do not start the next phase until the current one passes its smoke test.

---

## Phase 1 — Project Setup & Auth (Est: 4–6h)

### TASK-001: Repository & Tooling Setup
- Initialize monorepo: `apps/web` (React + Vite + Tailwind), `apps/api` (Node/Express), `apps/ai` (FastAPI)
- Configure `docker-compose.yml` with: postgres, redis, api, ai, nginx
- Add `.env.example` with all required variables
- Set up ESLint + Prettier + Husky pre-commit for `apps/web` and `apps/api`
- Configure Vite PWA plugin (Workbox) with offline shell caching

**Done when:** `docker compose up` runs all services; `http://localhost:3000` serves the React shell.

---

### TASK-002: Database Schema & Migrations
- Set up Knex.js (or Prisma) migration tooling in `apps/api`
- Write migrations for: `users`, `user_privacy`, `emergency_contacts`, `sos_events`, `location_shares`, `location_pings`, `incident_reports`, `report_votes`, `fake_call_configs`, `chat_sessions`, `chat_messages`
- Seed script: 1 demo user, 2 emergency contacts, 5 sample incident reports

**Done when:** `npm run migrate && npm run seed` completes without errors; tables visible in DB.

---

### TASK-003: Auth API — Register & OTP
- `POST /api/auth/register` — email+password and phone+OTP paths
- `POST /api/auth/verify-otp` — validate OTP, issue JWT
- OTP generation and SMS send via Twilio (or log to console in dev if `TWILIO_MOCK=true`)
- Email verification send via Nodemailer / SendGrid
- bcrypt password hashing, JWT signing (access + refresh tokens)
- Redis: store OTP with 5-minute TTL; store refresh token denylist

**Done when:** Register via Postman creates user; OTP (printed to console in dev) validates and returns JWT.

---

### TASK-004: Auth API — Login, Refresh, Logout
- `POST /api/auth/login` — validate credentials, return tokens
- `POST /api/auth/refresh` — rotate access token from httpOnly cookie
- `POST /api/auth/logout` — denylist refresh token
- Auth middleware: `verifyJWT` for protected routes
- Rate limiting: `express-rate-limit` on auth endpoints (5 req/15min)

**Done when:** Full auth cycle (register → login → refresh → logout) works end-to-end in Postman.

---

### TASK-005: Auth UI — Register & Login Screens
- `/register` — name, email/phone, password, form validation
- `/login` — email/phone + password, OTP entry screen
- React Context (`AuthContext`) storing `access_token` in memory
- Axios instance with automatic token refresh interceptor
- Tailwind mobile-first layout; 44px touch targets; bottom-aligned CTAs

**Done when:** A new user can register, verify OTP, log in, and land on the home screen in the browser.

---

### TASK-006: User Profile & Settings Screen
- `/settings` — display name, avatar upload (Cloudinary)
- Privacy settings toggles (map to `user_privacy` table)
- Emergency contacts management UI (CRUD, max 5)
- Fake call configuration (caller name, photo, delay)

**Done when:** User can update settings; changes persist across logout/login.

---

## Phase 2 — SOS Core Flow (Est: 6–8h)

*This is the highest-priority demoable feature.*

### TASK-007: SOS API
- `POST /api/sos/trigger` — create `sos_events` row, return `sos_id`
- `POST /api/sos/:id/location` — upsert location pings during active SOS
- `POST /api/sos/:id/resolve` — mark resolved / false alarm
- `GET /api/sos/active` — check if user has active SOS

**Done when:** POST /api/sos/trigger creates event row; subsequent location posts attach to it.

---

### TASK-008: Alert Dispatch Service
- `alertService.ts` — dispatches alerts to all emergency contacts
- Twilio SMS: format message with name, maps link, timestamp
- FCM push: send to contact push tokens
- Email: Nodemailer template with live tracking link
- All dispatch attempts logged to `sos_events.alert_log` (JSONB)
- Retry worker: Redis queue (`bull`/`bullmq`) with exponential backoff (5 retries, max 5 min)

**Done when:** Triggering SOS sends SMS to a test Twilio number within 10 seconds.

---

### TASK-009: Real-Time SOS via Socket.IO
- Socket.IO server: `/sos` namespace
- On SOS trigger: emit `sos:started` to user's room + all contact rooms
- On location ping: emit `sos:location` to contact rooms
- On resolve: emit `sos:resolved`
- Redis adapter for Socket.IO (multi-instance support)

**Done when:** Two browser windows (user + contact) show live location updates in real time.

---

### TASK-010: SOS UI — Panic Button & Countdown
- Home screen: large, prominent SOS button (bottom center, thumb-reachable)
- Tap → 5-second countdown overlay with animated ring and "Cancel" button
- Post-trigger: red banner "SOS Active — tap to cancel" with "I'm Safe" button
- "I'm Safe" requires PIN confirmation (4-digit, set during onboarding)
- Haptic feedback on trigger (Vibration API)
- Show dispatch status (SMS sent ✓, Email sent ✓, Push ✓)

**Done when:** One-tap SOS from home screen triggers countdown; confirming sends real alert; "I'm Safe" resolves it.

---

### TASK-011: Emergency Contact Dashboard (Web)
- Public route: `/dashboard/:token` (no login required)
- Fetch SOS event data via token: user name, trigger time, status
- Mapbox GL map showing: last known location marker, updates in real time via Socket.IO
- "Safe" / "Active" status badge with elapsed time
- Works without app install (link from SMS)

**Done when:** Opening the SMS link in a separate browser shows live map updates when SOS is active.

**✅ CORE DEMO FLOW COMPLETE after TASK-011**

---

### TASK-012: Offline SOS Queuing
- IndexedDB (Dexie.js): `pending_alerts` table
- Service Worker `BackgroundSync` registration for `sos-sync` tag
- On sync event: POST queued alerts to API
- UI: "Offline — SOS queued, will send when connected" banner

**Done when:** Toggle airplane mode, trigger SOS, reconnect — alert arrives.

---

### TASK-013: Voice-Activated SOS
- Settings toggle: Enable Voice SOS + configure trigger phrase
- Web Speech API `SpeechRecognition` continuous listener (foreground only)
- On phrase match (confidence ≥ 0.85): initiate SOS countdown
- Fallback: if Web Speech API unavailable, show "Voice SOS not supported on this browser"

**Done when:** Speaking trigger phrase initiates countdown.

---

## Phase 3 — Live Location & Navigation (Est: 5–7h)

### TASK-014: Mapbox Integration
- Install `mapbox-gl` + `react-map-gl`
- Map component: rendered map with current user location dot
- Heatmap layer: load incident report points from API
- Unsafe zone overlay: colored polylines
- Map tiles cached in Service Worker (Workbox cache strategy: NetworkFirst with offline fallback)

**Done when:** Map loads with user's location and sample heatmap data.

---

### TASK-015: Timed Location Sharing API
- `POST /api/location/share` — create share session, notify contacts
- `POST /api/location/ping` — receive pings from client
- `POST /api/location/ping/batch` — offline flush endpoint
- `GET /api/location/track/:token` — public tracking endpoint (read-only)
- `DELETE /api/location/share/:id` — end session early
- Auto-expire sessions: cron job or Redis TTL triggers `location_shares.status = 'expired'`

**Done when:** Share session creates tracking URL; pings update the record.

---

### TASK-016: Location Sharing UI
- "Share Location" FAB on home screen
- Duration picker (15m / 30m / 1h / custom)
- Contact selector (from emergency contacts)
- Active session banner with countdown timer + "Stop Sharing" button
- Public `/track/:token` view: map with live dot, "Last updated X seconds ago"

**Done when:** User shares location; contact opens tracking link and sees live updates.

---

### TASK-017: Route Deviation Detection
- Client: on navigation start, POST route polyline to API
- Server-side worker: every 30 seconds, check latest ping against stored polyline
- Deviation algorithm: point-to-polyline distance using Haversine formula
- If distance > 200m for > 60s: emit Socket.IO event + dispatch alert to contacts
- User can dismiss deviation (recalculates expected route)

**Done when:** Simulating off-route GPS coordinates triggers deviation alert.

---

### TASK-018: Safe Route Navigation UI
- Search bar: origin + destination inputs with autocomplete (Mapbox Geocoding API)
- POST `/api/routes/safe` → display 3 route cards with safety score badges
- Route cards: distance, time, score (color-coded: green/yellow/red)
- Map shows all routes; selected route highlighted; unsafe segments colored red
- "Navigate" button: opens route in Mapbox navigation or external maps app

**Done when:** Entering a destination shows 3 routes with safety scores; tapping one highlights it on map.

---

## Phase 4 — Community Reporting (Est: 4–5h)

### TASK-019: Incident Report API
- `POST /api/reports` — create report, EXIF strip photo (Sharp.js), return map pin
- `GET /api/reports` — paginated, filterable by bbox/type/since/verified
- `GET /api/reports/heatmap` — weighted point cloud for heatmap layer
- `POST /api/reports/:id/vote` — upvote or flag; enforce one vote per user
- Auto-promote to "verified" at 5 upvotes (DB trigger or app logic)
- Auto-queue for moderation at 3 flags

**Done when:** POST creates report; GET returns it; voting updates counts.

---

### TASK-020: Community Map UI
- Map tab: incident pins + heatmap layer (from TASK-014 base map)
- Tap pin: bottom sheet with report details (type, description, upvotes, time)
- "Report Incident" FAB: form with type selector, description, photo upload, map pin
- Filter bar: type chips, "Verified only" toggle, time range selector
- Pin clustering at zoom < 14 (Mapbox cluster layer)
- Real-time: new reports appear via Socket.IO `/community` namespace

**Done when:** User submits report; it appears on map within 5 seconds for all users viewing.

---

### TASK-021: Heatmap Admin Aggregation
- Scheduled job (node-cron): every hour, aggregate report data into geohash5 buckets
- Store in Redis: `risk:zone:{geohash5}:{hour_of_week}` → score JSON
- Route scoring service reads from this cache

**Done when:** Heatmap data updates on schedule; risk scoring uses cached zone scores.

---

## Phase 5 — Fake Call & Chatbot (Est: 3–4h)

### TASK-022: Fake Call Feature
- Settings: configure caller name, upload caller photo (Cloudinary), set delay
- Home screen: "Fake Call" button (secondary action, less prominent than SOS)
- Trigger: display full-screen incoming call UI (caller name, photo, ringtone)
- Answer: show "call in progress" screen playing ambient audio clip
- End call: dismiss screen, no device call log entry
- Delay support: if delay > 0, show a "Call scheduled in Xm" toast; Web Worker setTimeout

**Done when:** Tapping fake call shows incoming call screen with ringtone; answering plays audio.

---

### TASK-023: AI Chatbot — Backend (Rule-based fallback)
- FastAPI service: `POST /ai/chat/intent` — keyword + simple scoring intent classifier
- Intent classes: `distress`, `navigation`, `sos_confirm`, `nearby_safe`, `info`, `general`
- Response templates per intent in JSON file (easily editable)
- If `OPENAI_API_KEY` set: pass through to GPT-3.5-turbo with safety system prompt
- `POST /api/chat/message` in Node API: calls AI service, stores message, returns response
- `GET /api/chat/nearby-safe` — Google Places / Mapbox POI search for police, hospital, pharmacy

**Done when:** POST /api/chat/message with "someone is following me" returns distress intent + offer_sos: true.

---

### TASK-024: Chatbot UI
- Chat screen: message bubbles, input bar, send button
- Auto-scroll to latest message
- When `offer_sos: true` in response: show inline "Trigger SOS" button in chat
- When `intent: nearby_safe`: render mini-map card with nearest locations
- Typing indicator during response fetch
- Accessibility: ARIA live region for new messages

**Done when:** Chat conversation with distress phrase surfaces SOS button inline.

---

## Phase 6 — AI Risk Features (Est: 4–6h)

*⚠️ These features use rule-based fallbacks. See AI Feasibility Notes at bottom.*

### TASK-025: Audio Distress Detection (Rule-based)
- `audio.worker.js`: Web Worker using Web Audio API
- Every 3-second window: compute RMS amplitude + zero-crossing rate
- Threshold logic: if RMS > 0.15 AND ZCR > 0.25 for 2 consecutive windows → flag
- Post message to main thread with `{ label: 'distress', confidence: simulatedScore }`
- Main thread: if `label === 'distress'` AND audio analysis enabled → initiate SOS countdown
- Settings: audio sensitivity slider (low / medium / high adjusts thresholds)
- `// TODO: Replace with TensorFlow.js YAMNet model loaded in this worker`

**Done when:** Clapping into mic at high volume triggers distress flag in dev tools console.

---

### TASK-026: Risk Score Service (Formula-based)
- `riskService.ts` in AI service (FastAPI) OR in Node API
- Accept: route segments (list of lat/lng pairs) OR single zone (geohash)
- Query: incident reports within 500m radius per segment, last 30 days
- Apply formula from design.md Section 4.2
- Return per-segment score + overall route score
- Cache result in Redis with 1h TTL
- `// TODO: Replace formula with XGBoost model inference`

**Done when:** POST /api/routes/safe returns routes with different safety scores based on seeded incident data.

---

### TASK-027: Anomaly Detection (Stillness rule)
- Server-side worker (setInterval or Bull job, every 30s)
- For each active SOS event: check location pings in last 5 minutes
- If max displacement < 5 meters AND SOS active > 2 minutes → anomaly event
- Dispatch alert: "⚠️ [User] hasn't moved in 5 minutes after SOS trigger"
- Redis key `sos:last_movement:{sos_id}` tracks last significant ping
- `// TODO: Replace with LSTM sequence classifier`

**Done when:** Simulating frozen GPS during active SOS triggers anomaly alert to contacts.

---

## Phase 7 — Polish, Accessibility & PWA (Est: 3–4h)

### TASK-028: Accessibility Pass
- Audit all interactive elements for ARIA labels (`aria-label`, `role`, `aria-live`)
- SOS button: `aria-label="Emergency SOS — tap to trigger safety alert"`
- Focus management: modals trap focus; on close, focus returns to trigger
- Color contrast: all text ≥ 4.5:1 WCAG AA
- Touch targets: verify all buttons ≥ 44×44px
- Test with screen reader (NVDA/TalkBack)

### TASK-029: PWA Completion
- `manifest.json`: name, icons (192, 512), `display: standalone`, `theme_color`
- Offline fallback page (Service Worker)
- Install prompt handling (`beforeinstallprompt`)
- Push notification permission request flow
- iOS Safari: meta tags for status bar, standalone mode

### TASK-030: Loading, Error, and Empty States
- Skeleton loaders for map, chat, route list
- Error boundaries per route with retry button
- Empty states: no contacts → "Add your first emergency contact" CTA
- Offline banner: persistent top bar when Service Worker detects offline

### TASK-031: End-to-End Demo Script Validation
- Smoke test the core demo flow manually:
  1. Register new user
  2. Add 1 emergency contact (use your own phone for Twilio test)
  3. Trigger SOS → verify SMS received within 10s
  4. Open tracking link → verify live map updates
  5. Tap "I'm Safe" → verify contact dashboard updates
  6. Submit community incident report → verify it appears on map
  7. Open chatbot → type "someone is following me" → verify SOS offer
- Document demo script in `DEMO.md`

---

## AI Feasibility Notes

### Features implementable now (rule-based, fully demoable)

| Feature | Approach | Demo quality |
|---------|----------|-------------|
| Audio distress detection | Web Audio API amplitude + ZCR thresholds | Works for loud distress sounds; some false positives |
| Risk scoring | Weighted incident formula | Correctly reflects seeded data; visually convincing |
| Chatbot intent | Keyword matching + response templates; GPT-3.5 if API key present | Handles the 5–6 expected demo intents well |
| Anomaly detection | Stillness rule on GPS pings | Works reliably for demo |
| Route safety overlay | Incident density heatmap per segment | Visually compelling; scores are meaningful |

### Features requiring real ML (not feasible to train from scratch)

| Feature | What's hard | Realistic path |
|---------|------------|----------------|
| Audio distress model (high accuracy) | Needs labeled training data (screaming vs. music vs. speech) + GPU training | Use Google's pre-trained YAMNet (TF.js, drop-in) — feasible in 1 day |
| Fine-tuned safety chatbot | LLM fine-tuning requires data + compute | Use GPT-3.5/4 with a strong safety system prompt — feasible now |
| XGBoost risk model | Needs real incident dataset with ground truth labels | Formula fallback is good enough for demo; collect data post-launch |
| Anomaly LSTM | Needs time-series training data of normal vs. distress movement patterns | Rule-based is functionally equivalent for demo purposes |

### Recommended AI quick wins for hackathon

1. **YAMNet via TensorFlow.js** — Google's pre-trained audio classifier. Load in a Web Worker, run on 3s audio windows. Detects "screaming" class. Zero training required. [~2h integration effort]

2. **OpenAI GPT-3.5-turbo chatbot** — Add a safety-focused system prompt. Handles distress detection, nearby locations queries, and free-form safety advice. Cost: ~$0.002 per message. [~1h integration effort]

3. **Mapbox + incident data = safety scores** — The route scoring is a pure data + algorithm problem. With seeded incident data it looks great in demo. [Already in TASK-026]

---

## Task Summary by Phase

| Phase | Tasks | Est. Time | Demo milestone |
|-------|-------|-----------|----------------|
| 1 — Setup & Auth | 001–006 | 4–6h | User can register and log in |
| 2 — SOS | 007–013 | 6–8h | **SOS → SMS → map (core demo)** |
| 3 — Location & Nav | 014–018 | 5–7h | Live location share + safe routes |
| 4 — Community | 019–021 | 4–5h | Incident map + heatmap |
| 5 — Fake call & Chat | 022–024 | 3–4h | Chatbot + fake call |
| 6 — AI features | 025–027 | 4–6h | Audio detection + risk scores |
| 7 — Polish | 028–031 | 3–4h | PWA install + accessibility |
| **Total** | **31 tasks** | **~29–40h** | |

**Minimum viable demo (Phases 1–2): ~10–14 hours**
