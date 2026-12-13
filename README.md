# AI Women's Safety Network

A real-time, AI-powered personal safety platform for women — SOS alerts, live location sharing, community incident map, AI safety chatbot, and fake call feature.

---

## Quick Start

### Option A — Docker Compose (recommended)

**Prerequisites:** Docker Desktop

```bash
# 1. Copy environment config
cp .env.example apps/api/.env

# 2. Start all services
docker compose up

# 3. Run database migrations + seed
docker compose exec api npm run migrate
docker compose exec api npm run seed

# 4. Open the app
# Frontend: http://localhost:3000
# API:      http://localhost:5000
# AI:       http://localhost:8000
```

---

### Option B — Local Development (no Docker)

**Prerequisites:** Node.js 20+, Python 3.11+, PostgreSQL 14+, Redis 7+

#### 1. Start PostgreSQL & Redis

Make sure PostgreSQL and Redis are running locally with:
- Postgres: `wsn_user` / `wsn_pass` / database `womens_safety`
- Redis: default port 6379

```bash
# Create the Postgres database
psql -U postgres -c "CREATE USER wsn_user WITH PASSWORD 'wsn_pass';"
psql -U postgres -c "CREATE DATABASE womens_safety OWNER wsn_user;"
```

#### 2. API Server

```bash
cd apps/api
npm install
npm run migrate
npm run seed
npm run dev
# → Runs on http://localhost:5000
```

#### 3. AI Service

```bash
cd apps/ai
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Mac/Linux:
source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
# → Runs on http://localhost:8000
```

#### 4. Frontend

```bash
cd apps/web
npm install
npm run dev
# → Runs on http://localhost:3000
```

---

---

## Environment Variables

Copy `apps/api/.env` and fill in:

| Variable | Required | Description |
|----------|----------|-------------|
| `TWILIO_MOCK=true` | Default | Set `false` + add Twilio creds for real SMS |
| `TWILIO_ACCOUNT_SID` | For real SMS | From Twilio dashboard |
| `TWILIO_AUTH_TOKEN` | For real SMS | From Twilio dashboard |
| `TWILIO_FROM_NUMBER` | For real SMS | Your Twilio phone number |
| `OPENAI_API_KEY` | Optional | Enables GPT chatbot responses |
| `VITE_MAPBOX_TOKEN` | Optional | Enables interactive map (in `apps/web/.env`) |

---

## Project Structure

```
├── apps/
│   ├── api/            Node.js/Express API + Socket.IO
│   │   └── src/
│   │       ├── controllers/    Route handlers
│   │       ├── db/             Migrations + seeds
│   │       ├── middleware/     Auth, rate limiting, error handling
│   │       ├── routes/         Express routers
│   │       ├── services/       SMS, email, alert dispatch
│   │       └── utils/          JWT, Redis, logger, geo
│   ├── ai/             FastAPI AI service (Python)
│   │   └── routers/    Chat intent, audio classify, risk score
│   └── web/            React + Vite PWA
│       └── src/
│           ├── components/     SOS button, fake call, nav
│           ├── pages/          Home, map, chat, contacts, settings
│           ├── store/          Zustand state (auth, sos)
│           └── lib/            Axios API client
├── docker-compose.yml
├── requirements.md     User stories (EARS format)
├── design.md           Architecture + API contracts
├── tasks.md            Implementation tasks
└── DEMO.md             5-minute demo script
```

---

## Features Implemented (Phases 1 & 2)

- ✅ User registration (email + phone OTP)
- ✅ JWT auth with silent refresh
- ✅ Emergency contacts management (up to 5)
- ✅ SOS panic button with 5-second countdown
- ✅ SOS alert dispatch (SMS via Twilio, email)
- ✅ Live location streaming during SOS (Socket.IO)
- ✅ Public contact tracking dashboard (no login required)
- ✅ AI safety chatbot (keyword intent + GPT-3.5 optional)
- ✅ Community incident reports API
- ✅ Safety-scored route API (rule-based)
- ✅ Fake call overlay
- ✅ Offline detection banner
- ✅ Mobile-first PWA UI
- ✅ Accessibility: ARIA labels, touch targets ≥44px

## Planned (Phases 3–6)

- ⬜ Mapbox interactive map integration
- ⬜ Live location share sessions
- ⬜ Route deviation detection
- ⬜ Audio distress detection (Web Audio API)
- ⬜ Community map with real-time pins
- ⬜ Firebase push notifications

---

## API Health Check

```bash
curl http://localhost:5000/health
curl http://localhost:8000/ai/health
```
