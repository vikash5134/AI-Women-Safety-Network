# Design — AI Women's Safety Network

---

## 1. System Architecture

### 1.1 High-Level Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENTS                              │
│  ┌───────────────────┐    ┌──────────────────────────────┐  │
│  │  PWA (React/TWC)  │    │  Emergency Contact Web View  │  │
│  │  - Service Worker │    │  (Token-gated, no login)     │  │
│  │  - IndexedDB      │    └──────────────────────────────┘  │
│  └────────┬──────────┘                                      │
└───────────┼─────────────────────────────────────────────────┘
            │ HTTPS / WSS
┌───────────▼─────────────────────────────────────────────────┐
│                      API GATEWAY / NGINX                     │
│            (rate limiting, TLS termination, routing)         │
└───────┬───────────────────────────────────────────┬─────────┘
        │ REST + Socket.IO                           │ REST
┌───────▼──────────────┐                 ┌──────────▼─────────┐
│    Core API Server   │                 │   AI Service       │
│    (Node/Express)    │◄───────────────►│   (FastAPI/Python) │
│                      │   internal HTTP │                     │
│  - Auth              │                 │  - Audio classify  │
│  - SOS / Alerts      │                 │  - Risk scoring    │
│  - Location          │                 │  - Chatbot intent  │
│  - Community reports │                 │  - Route scoring   │
│  - Contacts          │                 └────────────────────┘
│  - Fake call config  │
└──────┬───────┬────────┘
       │       │
┌──────▼──┐ ┌──▼──────────┐
│Postgres │ │   Redis      │
│(primary │ │  - Sessions  │
│ data)   │ │  - Alert Q   │
│         │ │  - Pub/Sub   │
│         │ │  - Rate limit│
└─────────┘ └─────────────┘

External Services:
  Twilio ──────── SMS alerts
  FCM / APNS ───── Push notifications
  Mapbox / GMaps ── Map tiles + routing
  OpenCage / Nominatim ── Reverse geocoding
  Places API ──────── Nearby safe locations
```

### 1.2 PWA Architecture

```
React App (Vite + PWA plugin)
├── Service Worker (Workbox)
│   ├── Cache: map tiles, app shell
│   ├── Background sync: queued SOS alerts
│   └── Push: FCM messages → local notification
├── IndexedDB (Dexie.js)
│   ├── pending_alerts (offline queue)
│   ├── location_cache
│   └── community_reports_cache
└── Web Workers
    └── audio-classifier.worker.js (TensorFlow.js)
```

### 1.3 Real-Time Communication

Socket.IO namespaces:
- `/sos` — SOS trigger/cancel, location stream during SOS
- `/location` — timed location sharing session
- `/community` — live incident report pins
- `/dashboard` — contact dashboard updates

Redis Pub/Sub bridges Socket.IO across horizontal server instances.

---

## 2. Data Models

### 2.1 User
```sql
users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone         VARCHAR(20) UNIQUE,
  email         VARCHAR(255) UNIQUE,
  password_hash VARCHAR(255),
  display_name  VARCHAR(100) NOT NULL,
  avatar_url    TEXT,
  otp_secret    VARCHAR(64),          -- TOTP / OTP verification
  is_verified   BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now()
)
```

### 2.2 Privacy Settings
```sql
user_privacy (
  user_id              UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  location_retention   SMALLINT DEFAULT 30,  -- days; 0 = never store
  audio_analysis_on    BOOLEAN DEFAULT FALSE,
  anonymous_reports    BOOLEAN DEFAULT TRUE,
  data_sharing_consent BOOLEAN DEFAULT FALSE,
  updated_at           TIMESTAMPTZ DEFAULT now()
)
```

### 2.3 Emergency Contacts
```sql
emergency_contacts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name         VARCHAR(100) NOT NULL,
  phone        VARCHAR(20),
  email        VARCHAR(255),
  notify_sms   BOOLEAN DEFAULT TRUE,
  notify_email BOOLEAN DEFAULT TRUE,
  notify_push  BOOLEAN DEFAULT FALSE,
  push_token   TEXT,                   -- their FCM token if they have the app
  created_at   TIMESTAMPTZ DEFAULT now()
)
-- Constraint: max 5 contacts per user (enforced in application layer + DB trigger)
```

### 2.4 SOS Events
```sql
sos_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id),
  triggered_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  trigger_type    VARCHAR(20) NOT NULL, -- 'manual'|'voice'|'audio_ai'|'anomaly'
  lat             DOUBLE PRECISION,
  lng             DOUBLE PRECISION,
  status          VARCHAR(20) DEFAULT 'active', -- 'active'|'resolved'|'false_alarm'
  resolved_at     TIMESTAMPTZ,
  alert_log       JSONB DEFAULT '[]'  -- [{channel, contact_id, sent_at, status}]
)
```

### 2.5 Location Tracking
```sql
location_shares (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id),
  share_token  VARCHAR(64) UNIQUE NOT NULL,  -- public tracking URL token
  expires_at   TIMESTAMPTZ NOT NULL,
  destination_lat  DOUBLE PRECISION,
  destination_lng  DOUBLE PRECISION,
  route_polyline   TEXT,              -- encoded polyline
  status       VARCHAR(20) DEFAULT 'active',
  created_at   TIMESTAMPTZ DEFAULT now()
)

location_pings (
  id           BIGSERIAL PRIMARY KEY,
  share_id     UUID NOT NULL REFERENCES location_shares(id) ON DELETE CASCADE,
  lat          DOUBLE PRECISION NOT NULL,
  lng          DOUBLE PRECISION NOT NULL,
  accuracy_m   REAL,
  recorded_at  TIMESTAMPTZ NOT NULL DEFAULT now()
)
-- Partition by recorded_at for performance; retain per privacy settings
```

### 2.6 Community Reports
```sql
incident_reports (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(id) ON DELETE SET NULL,  -- NULL if anonymous
  type         VARCHAR(40) NOT NULL,  -- 'harassment'|'poor_lighting'|'suspicious'|'other'
  description  TEXT,
  lat          DOUBLE PRECISION NOT NULL,
  lng          DOUBLE PRECISION NOT NULL,
  photo_url    TEXT,
  upvotes      INT DEFAULT 0,
  flags        INT DEFAULT 0,
  status       VARCHAR(20) DEFAULT 'active', -- 'active'|'verified'|'moderation'|'removed'
  reported_at  TIMESTAMPTZ DEFAULT now()
)

report_votes (
  report_id  UUID REFERENCES incident_reports(id) ON DELETE CASCADE,
  user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
  vote_type  VARCHAR(10),  -- 'upvote'|'flag'
  PRIMARY KEY (report_id, user_id)
)
```

### 2.7 Fake Call Config
```sql
fake_call_configs (
  user_id      UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  caller_name  VARCHAR(100) DEFAULT 'Mom',
  caller_photo TEXT,
  delay_seconds INT DEFAULT 0,  -- 0=immediate, 60=1min, 300=5min
  audio_clip   VARCHAR(50) DEFAULT 'default'  -- key to a stored audio file
)
```

### 2.8 Chat Sessions
```sql
chat_sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ DEFAULT now(),
  ended_at   TIMESTAMPTZ
)

chat_messages (
  id          BIGSERIAL PRIMARY KEY,
  session_id  UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  role        VARCHAR(10) NOT NULL,  -- 'user'|'assistant'
  content     TEXT NOT NULL,
  intent      VARCHAR(40),           -- classified intent for analytics
  sent_at     TIMESTAMPTZ DEFAULT now()
)
```

### 2.9 Risk Score Cache (Redis)
```
Key: risk:zone:{geohash5}:{hour_of_week}
Value: {score: 0-100, report_count: N, last_updated: ISO}
TTL: 1 hour
```

---

## 3. API Contracts

### 3.1 Auth

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | None | Register with email+password or phone |
| POST | `/api/auth/verify-otp` | None | Verify phone OTP |
| POST | `/api/auth/login` | None | Login, returns JWT + sets refresh cookie |
| POST | `/api/auth/refresh` | Cookie | Rotate access token |
| POST | `/api/auth/logout` | JWT | Invalidate refresh token |

**POST /api/auth/register**
```json
Request:  { "email": "a@b.com", "password": "...", "display_name": "Priya" }
Response: { "message": "Verification email sent" }

Request:  { "phone": "+919876543210", "display_name": "Priya" }
Response: { "message": "OTP sent", "otp_id": "uuid" }
```

**POST /api/auth/login**
```json
Request:  { "email": "a@b.com", "password": "..." }
Response: { "access_token": "jwt", "user": { "id", "display_name", "avatar_url" } }
```

### 3.2 Emergency Contacts

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/contacts` | JWT | List contacts |
| POST | `/api/contacts` | JWT | Add contact |
| PUT | `/api/contacts/:id` | JWT | Update contact |
| DELETE | `/api/contacts/:id` | JWT | Remove contact |

**POST /api/contacts**
```json
Request:  { "name": "Anjali", "phone": "+91...", "email": "anjali@..." }
Response: { "id": "uuid", "name": "Anjali", ... }
```

### 3.3 SOS

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/sos/trigger` | JWT | Initiate SOS event |
| POST | `/api/sos/:id/resolve` | JWT | Mark safe |
| GET | `/api/sos/active` | JWT | Check if SOS active |
| POST | `/api/sos/:id/location` | JWT | Push location update during SOS |

**POST /api/sos/trigger**
```json
Request:  {
  "lat": 28.6139, "lng": 77.2090,
  "trigger_type": "manual" | "voice" | "audio_ai"
}
Response: {
  "sos_id": "uuid",
  "alerts_queued": 3,
  "tracking_url": "https://app.com/track/token"
}
```

**POST /api/sos/:id/location** (called every 10s during active SOS)
```json
Request:  { "lat": 28.614, "lng": 77.210, "accuracy_m": 12 }
Response: { "ok": true }
```

### 3.4 Location Sharing

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/location/share` | JWT | Start a timed share session |
| DELETE | `/api/location/share/:id` | JWT | End share early |
| GET | `/api/location/track/:token` | None | Public tracking page data |
| POST | `/api/location/ping` | JWT | Push live location update |

**POST /api/location/share**
```json
Request:  {
  "duration_minutes": 30,
  "contact_ids": ["uuid1", "uuid2"],
  "destination": { "lat": 28.7, "lng": 77.1, "label": "Home" }
}
Response: {
  "share_id": "uuid",
  "share_token": "abc123",
  "tracking_url": "https://app.com/track/abc123",
  "expires_at": "2025-..."
}
```

### 3.5 Safe Route Navigation

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/routes/safe` | JWT | Get safety-scored routes |

**POST /api/routes/safe**
```json
Request:  {
  "origin": { "lat": 28.61, "lng": 77.20 },
  "destination": { "lat": 28.70, "lng": 77.10 },
  "mode": "walking" | "transit"
}
Response: {
  "routes": [
    {
      "route_id": "r1",
      "polyline": "encoded...",
      "distance_m": 2100,
      "duration_s": 1620,
      "safety_score": 82,
      "unsafe_segments": [
        { "start": [lat,lng], "end": [lat,lng], "reason": "3 incidents in 30 days" }
      ]
    }
  ]
}
```

### 3.6 Community Reports

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/reports` | JWT | List reports (query: bbox, type, since, verified_only) |
| POST | `/api/reports` | JWT | Submit incident report |
| POST | `/api/reports/:id/vote` | JWT | Upvote or flag |
| GET | `/api/reports/heatmap` | JWT | Aggregated heatmap data |

**GET /api/reports?bbox=sw_lat,sw_lng,ne_lat,ne_lng&since=7d**
```json
Response: {
  "reports": [
    {
      "id": "uuid", "type": "harassment",
      "lat": 28.61, "lng": 77.20,
      "upvotes": 7, "status": "verified",
      "reported_at": "...", "description": "..."
    }
  ],
  "total": 42
}
```

**GET /api/reports/heatmap?bbox=...&since=30d**
```json
Response: {
  "points": [
    { "lat": 28.61, "lng": 77.20, "weight": 0.8 }
  ]
}
```

### 3.7 AI Service (Internal)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/ai/audio/classify` | Classify audio features (not raw audio) |
| POST | `/ai/risk/score` | Score a route or zone |
| POST | `/ai/chat/intent` | Classify chatbot message intent |
| GET | `/ai/health` | Health check |

**POST /ai/audio/classify** (called from client-side after local feature extraction)
```json
Request:  { "mfcc_features": [[...]], "duration_ms": 3000 }
Response: { "label": "distress" | "normal", "confidence": 0.92 }
```

**POST /ai/chat/intent**
```json
Request:  { "message": "someone is following me", "history": [...] }
Response: {
  "intent": "distress" | "navigation" | "info" | "sos_confirm",
  "confidence": 0.95,
  "reply": "I can hear you're scared. Do you want me to trigger SOS right now?"
}
```

### 3.8 Chatbot

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/chat/message` | JWT | Send message, get response |
| GET | `/api/chat/nearby-safe` | JWT | Get nearest safe locations |

**POST /api/chat/message**
```json
Request:  { "session_id": "uuid", "message": "I need help" }
Response: {
  "reply": "...",
  "intent": "distress",
  "offer_sos": true,
  "nearby_safe": [...]
}
```

---

## 4. AI Component Architecture

### 4.1 Audio Distress Detection

**Production approach (plug-in later):**
- Fine-tuned YAMNet or AudioCLIP model on distress audio dataset
- Runs in-browser via TensorFlow.js Web Worker
- Inputs: 16kHz mono audio, sliding 3-second windows
- Output: label + confidence score

**Hackathon / Demo fallback (implemented now):**
- Rule-based: Web Audio API computes RMS amplitude + zero-crossing rate
- High amplitude (>threshold) + high ZCR = potential distress flag
- Two consecutive windows flagged → SOS countdown
- Clearly labeled in UI as "prototype detection" with a sensitivity slider
- `// TODO: Replace amplitude heuristic with TFLite model in audio.worker.js`

### 4.2 Risk Scoring

**Production approach:**
- Gradient boosted model (XGBoost) trained on incident reports + OSM infrastructure data + time features
- Features: incident density (500m radius), incident recency, lighting (OSM street lamps), pedestrian traffic proxy, time of day, day of week

**Hackathon / Demo fallback (implemented now):**
- Weighted formula computed server-side:
```
score = 100
      - (incident_count_30d * 5)         // max -50
      - (recent_incident_7d * 3)          // max -30
      - (night_time_bonus if hour 20-5)   // -10
      - (unverified_penalty)              // -10
score = clamp(score, 0, 100)
```
- `// TODO: Replace formula with ML model endpoint in risk.service.ts`

### 4.3 Safety Chatbot

**Production approach:**
- Fine-tuned LLM (Mistral 7B or GPT-4o) with RAG over local safety knowledge base
- Safety-specific prompt injection

**Hackathon / Demo fallback (implemented now):**
- Intent classification via keyword matching + simple Naive Bayes (trained on 50 labeled examples)
- Response templates per intent (distress / navigation / info / general)
- OpenAI API (GPT-3.5-turbo) for free-form responses, with fallback to templates if API key absent
- `// TODO: Replace keyword classifier with fine-tuned model in chat.service.ts`

### 4.4 Route Safety Overlay

**Demo implementation:**
- Query incident reports within bounding box of route
- Assign weight per 100m segment based on report density
- Render colored polyline on Mapbox (green → yellow → red)

### 4.5 Anomaly Detection (Stillness)

**Demo implementation:**
- Server-side rule: if `sos_event.status = 'active'` AND no location ping with movement >5m for 5 minutes → trigger anomaly alert
- Redis TTL key per SOS event tracks last significant movement
- `// TODO: Replace with sequence model (LSTM) for more nuanced anomaly detection`

---

## 5. Infrastructure & Deployment

```
Production:
  Frontend: Vercel / Netlify (static PWA)
  Backend API: Railway / Render (Node container)
  AI Service: Hugging Face Spaces / Render (FastAPI container)
  Database: Supabase (managed Postgres) or Railway Postgres
  Redis: Upstash (serverless Redis)
  File Storage: Cloudinary (incident photos, caller photos)
  SMS: Twilio
  Push: Firebase Cloud Messaging

Demo (local):
  docker-compose up
  Services: postgres, redis, api (node), ai (python), nginx
```

### 5.1 Environment Variables
```
# Core API
DATABASE_URL=
REDIS_URL=
JWT_SECRET=
JWT_REFRESH_SECRET=
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM_NUMBER=
FIREBASE_SERVICE_ACCOUNT_JSON=
MAPBOX_ACCESS_TOKEN=
GOOGLE_PLACES_API_KEY=
AI_SERVICE_URL=http://ai:8000
ENCRYPTION_KEY=          # AES-256 key for location data at rest

# AI Service
OPENAI_API_KEY=          # optional, chatbot fallback
MODEL_PATH=              # path to TFLite/ONNX model files
```

---

## 6. Security Design

### 6.1 Authentication Flow
```
1. Login → POST /auth/login
2. Server returns: access_token (JWT, 15min) in response body
                   refresh_token in httpOnly Secure SameSite=Strict cookie
3. Client stores access_token in memory (NOT localStorage)
4. On 401: client silently calls POST /auth/refresh
5. On logout: POST /auth/logout → server adds refresh_token to Redis denylist
```

### 6.2 Location Data Encryption
- Location pings encrypted at rest using AES-256-GCM
- Encryption key stored in environment / secrets manager, never in DB
- `location_pings.lat/lng` stored as encrypted BYTEA, decrypted in application layer

### 6.3 Emergency Contact Dashboard Token
- One-time token (UUID v4, SHA-256 hashed in DB) issued per SOS event
- Token embedded in SMS/email alert link
- Token valid for 48 hours after SOS resolved
- Dashboard returns only: live location, SOS status, user first name

---

## 7. Offline & Resilience Design

```
SOS Alert Queue (client-side):
  1. Tap SOS → store alert in IndexedDB (pending_alerts)
  2. Attempt immediate HTTP POST /sos/trigger
  3. If fails → Service Worker registers BackgroundSync task "sos-sync"
  4. When connectivity restored → BackgroundSync fires → POST alert
  5. Parallel: attempt SMS via Twilio (server) — server also retries if Twilio fails
  6. Server: Redis queue "alert_queue" with exponential backoff worker

Location ping during poor connectivity:
  - Buffer up to 10 pings in IndexedDB
  - Flush batch on reconnect via POST /location/ping/batch
```
