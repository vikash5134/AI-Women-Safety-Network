# Demo Script — AI Women's Safety Network

## Core Demo Flow (5 minutes)

### Step 1 — Login
- Go to `http://localhost:3000`
- Use demo credentials: `priya@demo.com` / `Demo@1234`

### Step 2 — Trigger SOS
- Tap the large red **SOS** button on the home screen
- Watch the 5-second countdown with the animated ring
- Let it complete (or cancel to demo that path)
- On trigger: SOS banner appears, API logs show SMS (mocked) and email dispatch

### Step 3 — View Tracking Dashboard
- After SOS triggers, copy the tracking URL from the console or the banner
- Open it in a **separate incognito window** (simulates contact's view)
- Show: user name, SOS status, location coordinates, "Open in Google Maps" link
- Back in the app, tap the "I'm Safe" button → watch the dashboard update to "resolved"

### Step 4 — Community Map
- Tap **Map** in the bottom nav
- Show the pre-seeded incident reports list (from seed data)
- Point out the incident types: harassment, poor lighting, suspicious activity

### Step 5 — Safety Chat
- Tap **Chat** in the bottom nav
- Type: "Someone is following me"
- Show: AI detects distress intent, offers inline SOS button
- Tap the inline SOS button → countdown starts (can cancel)

### Step 6 — Fake Call
- Back on Home screen, tap **Fake Call** in Quick Actions
- Show: incoming call screen with "Mom" and ringtone UI
- Tap Answer → show "call in progress" screen
- Tap End → returns to app

### Step 7 — Contacts
- Tap **Contacts** in bottom nav
- Show 2 pre-seeded contacts (Anjali, Ravi)
- Add a new contact live to show the form

---

## Where to Watch SOS Logs
When running locally, Twilio is mocked. SOS alert details print to the **API server console**:
```
[MOCK SMS] SOS Alert → +919876543211
   Message: 🚨 EMERGENCY ALERT: Priya Sharma has triggered SOS.
   📍 Location: https://maps.google.com/maps?q=28.6139,77.2090
   🔴 Live tracking: http://localhost:3000/track/abc123...
```

---

## Real SMS (Optional)
Set in `apps/api/.env`:
```
TWILIO_MOCK=false
TWILIO_ACCOUNT_SID=ACxxx
TWILIO_AUTH_TOKEN=xxx
TWILIO_FROM_NUMBER=+1xxx
```
Add your own phone as an emergency contact and trigger SOS — you'll receive a real SMS.
