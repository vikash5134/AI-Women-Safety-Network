# Requirements — AI Women's Safety Network

## Document Info
- Format: User Stories with EARS-format acceptance criteria
- EARS key: **W** = When, **I** = If, **A** = The system shall, **U** = Ubiquitously

---

## Epic 1 — Authentication & Privacy

### US-001: Email/Phone Registration
**As a** new user, **I want to** register with my email or phone number **so that** I have a secure account tied to my identity.

**Acceptance Criteria:**
- **When** a user submits a valid email and password, **the system shall** create an account, send an email verification link, and return a JWT access token upon verification.
- **When** a user submits a valid phone number, **the system shall** send a 6-digit OTP via SMS within 10 seconds.
- **When** the OTP is submitted within 5 minutes, **the system shall** verify it and complete registration.
- **If** the OTP expires or is incorrect, **the system shall** display an error and allow resend after 60 seconds.
- **If** a phone or email is already registered, **the system shall** display "Account already exists" and offer login.
- **Ubiquitously**, passwords shall be hashed with bcrypt (cost factor ≥ 12) and never stored in plaintext.

### US-002: Login
**As a** registered user, **I want to** log in securely **so that** I can access my safety features.

**Acceptance Criteria:**
- **When** a user submits valid credentials, **the system shall** return a JWT access token (15 min TTL) and a refresh token (30 day TTL) stored in an httpOnly cookie.
- **When** an access token expires, **the system shall** silently refresh it using the refresh token without requiring re-login.
- **If** login fails 5 consecutive times, **the system shall** lock the account for 15 minutes and notify the registered email/phone.
- **When** a user logs out, **the system shall** invalidate the refresh token server-side.

### US-003: Profile & Privacy Settings
**As a** user, **I want to** control what data is stored and shared **so that** my privacy is protected.

**Acceptance Criteria:**
- **When** a user opens Privacy Settings, **the system shall** display toggles for: location history retention (7d / 30d / never), audio analysis opt-in, and anonymous community reporting.
- **When** a user disables location history, **the system shall** stop persisting location records beyond the current active session.
- **When** a user requests data deletion, **the system shall** purge all personal data within 24 hours and confirm via email.
- **Ubiquitously**, all location data at rest shall be encrypted using AES-256.

---

## Epic 2 — Emergency Contacts Management

### US-004: Add Emergency Contacts
**As a** user, **I want to** add trusted contacts **so that** they can be notified in an emergency.

**Acceptance Criteria:**
- **When** a user adds a contact with name, phone, and email, **the system shall** save the contact and send them an opt-in notification explaining they are a safety contact.
- **The system shall** allow a maximum of 5 emergency contacts per user.
- **If** a contact's phone number is invalid, **the system shall** display a validation error before saving.
- **When** a user removes a contact, **the system shall** immediately remove them from all future alert dispatches.

### US-005: Contact Notification Preferences
**As an** emergency contact, **I want to** choose how I receive alerts **so that** I'm notified on the channel I monitor most.

**Acceptance Criteria:**
- **When** an emergency contact opens their preferences link, **the system shall** allow them to select: SMS, email, in-app (if they have an account), or all.
- **Ubiquitously**, SMS shall always remain as a fallback channel regardless of preferences, as it requires no app install.

---

## Epic 3 — SOS / Panic Button

### US-006: Manual SOS Trigger
**As a** user in danger, **I want to** trigger SOS with one tap **so that** help is notified immediately without complex interaction.

**Acceptance Criteria:**
- **When** the user taps the SOS button, **the system shall** display a 5-second countdown with a prominent Cancel option.
- **When** the countdown completes without cancellation, **the system shall** dispatch alerts to all emergency contacts within 10 seconds containing: user name, current GPS coordinates, Google Maps / Mapbox link, and timestamp.
- **The system shall** send alerts via all configured channels simultaneously (SMS via Twilio, email, in-app push via FCM).
- **When** SOS is active, **the system shall** begin streaming live GPS location updates every 10 seconds to the emergency response dashboard.
- **If** the device has no internet, **the system shall** queue the alert and retry every 30 seconds; if SMS is available, attempt an SMS immediately regardless of internet status.
- **When** a user cancels within the countdown, **the system shall** dismiss without sending any alert.
- **Ubiquitously**, the SOS button shall be reachable within 1 tap from the home screen.

### US-007: Auto-Cancel SOS
**As a** user who accidentally triggered SOS, **I want to** cancel it after the fact **so that** contacts are not unnecessarily alarmed.

**Acceptance Criteria:**
- **When** SOS is active, **the system shall** show a persistent "I'm Safe" button.
- **When** a user taps "I'm Safe" and confirms with their PIN or biometric, **the system shall** notify all contacts that the alert has been resolved.
- **If** a user cancels SOS, **the system shall** log the event as a false alarm in the audit log.

### US-008: Voice-Activated SOS
**As a** user whose hands are occupied, **I want to** trigger SOS with a voice phrase **so that** I can call for help discreetly.

**Acceptance Criteria:**
- **When** the user enables voice SOS in settings and grants microphone permission, **the system shall** listen for the configured trigger phrase (default: "Help me now") while the app is in foreground.
- **When** the trigger phrase is detected with confidence ≥ 0.85, **the system shall** initiate the SOS countdown (same flow as US-006).
- **If** microphone permission is denied, **the system shall** display an explanation and a link to device settings.
- **Ubiquitously**, voice SOS processing shall occur on-device to avoid sending raw audio to a server.

---

## Epic 4 — Live Location Sharing

### US-009: Timed Location Sharing
**As a** user going somewhere alone, **I want to** share my live location for a set time **so that** a trusted contact can monitor my journey.

**Acceptance Criteria:**
- **When** a user starts a location share session and selects duration (15 min / 30 min / 1 hr / custom), **the system shall** generate a shareable tracking link and notify selected contacts.
- **When** a session is active, **the system shall** push GPS updates to the tracking link every 15 seconds.
- **When** the session duration expires, **the system shall** automatically end sharing and notify contacts.
- **When** a user manually ends the session early, **the system shall** stop sharing and notify contacts "User has ended location sharing."
- **The system shall** display remaining session time prominently in the UI.

### US-010: Route Deviation Detection
**As a** trusted contact, **I want to** be alerted if the user deviates from their expected route **so that** I can check on them.

**Acceptance Criteria:**
- **When** a user starts navigation to a destination, **the system shall** record the expected route polyline.
- **When** the user's GPS position deviates more than 200 meters from the expected route for more than 60 seconds, **the system shall** send a deviation alert to emergency contacts with current location.
- **When** the user returns to within 100 meters of the route, **the system shall** send an "on route again" notification.
- **If** the user dismisses the deviation (intentional detour), **the system shall** recalculate the expected route from the new position.

---

## Epic 5 — Safe Route Navigation

### US-011: Safety-Scored Route Suggestions
**As a** user planning a journey, **I want to** see routes ranked by safety score, not just distance **so that** I can choose a safer path.

**Acceptance Criteria:**
- **When** a user enters a destination, **the system shall** return up to 3 route options, each annotated with: estimated travel time, distance, and a safety score (0–100).
- **The system shall** calculate safety score using: community incident reports within 500m of route, time-of-day weighting (incidents after 8pm weighted 1.5×), and lighting/infrastructure data where available.
- **When** a route passes through a flagged zone, **the system shall** display a visual warning overlay on the map.
- **If** no incident data is available for a route segment, **the system shall** display "insufficient data" for that segment rather than a false safe score.

### US-012: Unsafe Zone Highlighting
**As a** user, **I want to** see unsafe zones on the map **so that** I can avoid them proactively.

**Acceptance Criteria:**
- **When** the map loads, **the system shall** render a heatmap overlay of incident reports from the past 30 days.
- **When** a user taps a heatmap zone, **the system shall** display: incident count, incident types, and time distribution.
- **The system shall** update the heatmap at most every 5 minutes to avoid excessive re-renders.

---

## Epic 6 — Community Safety Network

### US-013: Incident Reporting
**As a** user who witnessed or experienced an unsafe situation, **I want to** report it on a shared map **so that** others in the area are warned.

**Acceptance Criteria:**
- **When** a user submits a report with type (harassment, poor lighting, suspicious activity, other), location, and optional description, **the system shall** pin the report on the community map within 5 seconds.
- **The system shall** allow anonymous reporting (no personal data stored with report) when the user has opted for anonymity in settings.
- **When** a user attaches a photo to a report, **the system shall** strip EXIF metadata before storing.
- **If** a report is submitted without GPS access, **the system shall** allow manual map-pin placement.

### US-014: Report Verification / Upvoting
**As a** community member, **I want to** verify or upvote incidents **so that** accurate reports gain prominence.

**Acceptance Criteria:**
- **When** a user upvotes a report, **the system shall** increment its verification count.
- **When** a report reaches 5 upvotes, **the system shall** promote it to "verified" status with a distinct visual badge.
- **If** a report receives 3 or more "not accurate" flags, **the system shall** move it to a moderation queue pending admin review.
- **The system shall** prevent the same user from upvoting or flagging the same report more than once.

### US-015: Community Map & Heatmap
**As a** user, **I want to** view a live map of community reports **so that** I have situational awareness.

**Acceptance Criteria:**
- **When** the community map loads, **the system shall** display reports from the past 7 days as map pins and a density heatmap.
- **The system shall** allow filtering by: incident type, time range, and verified-only.
- **When** viewing on mobile, **the system shall** cluster nearby pins to avoid visual clutter below zoom level 14.

---

## Epic 7 — Fake Call / Decoy Feature

### US-016: Trigger Fake Call
**As a** user in an uncomfortable situation, **I want to** fake an incoming call **so that** I have a plausible reason to leave.

**Acceptance Criteria:**
- **When** a user taps the Fake Call button, **the system shall** display a realistic incoming call screen within 3 seconds showing the configured caller name and photo.
- **The system shall** play an audio ringtone during the fake incoming screen.
- **When** a user "answers" the call, **the system shall** play a pre-recorded ambient conversation audio clip.
- **The system shall** allow the user to configure caller name, caller photo, and delay (immediate / 1 min / 5 min) in settings.
- **When** a user ends the fake call, **the system shall** return to the previous screen without any record in the real call log.

---

## Epic 8 — AI Safety Chatbot

### US-017: Conversational Safety Assistant
**As a** user feeling unsafe, **I want to** chat with a safety assistant **so that** I get immediate, actionable guidance.

**Acceptance Criteria:**
- **When** a user opens the chatbot, **the system shall** respond to an initial message within 2 seconds.
- **The system shall** answer queries about: nearest safe locations (police stations, hospitals, open businesses), safety tips, and how to use app features.
- **When** the chatbot detects distress keywords (e.g., "help", "scared", "following me", "danger"), **the system shall** proactively offer to trigger SOS or call a helpline.
- **If** the user confirms danger in the chat, **the system shall** initiate the SOS countdown without requiring the user to navigate away.
- **Ubiquitously**, chatbot responses related to physical safety shall include a disclaimer to contact emergency services (100/911) if in immediate danger.

### US-018: Nearby Safe Locations
**As a** user, **I want to** find nearby safe places **so that** I can reach safety quickly.

**Acceptance Criteria:**
- **When** a user asks for nearby safe locations, **the system shall** return the 3 closest results per category (police station, hospital, 24h store) within 5 km, sorted by distance.
- **The system shall** display each result with name, distance, estimated walking time, and a "Navigate" button.
- **If** location permission is denied, **the system shall** ask the user to enter their location manually.

---

## Epic 9 — AI Risk Detection (Audio & Anomaly)

### US-019: Distress Audio Detection
**As a** user in danger, **I want to** have the app detect distress sounds **so that** SOS is triggered even if I can't tap the button.

**Acceptance Criteria:**
- **When** audio analysis is enabled and the app detects distress sounds (screaming, shouting) for more than 3 consecutive seconds with confidence ≥ 0.80, **the system shall** initiate the SOS countdown.
- **When** distress audio is detected, **the system shall** display a visible alert indicating detection and allow the user to cancel within the countdown.
- **Ubiquitously**, raw audio shall never be transmitted; only the classification result (label + confidence) shall be sent to the server.
- **If** background noise causes false positives exceeding 3 per hour, **the system shall** suggest the user adjust sensitivity settings.

### US-020: Anomaly Detection — Stillness After Distress
**As an** emergency contact, **I want to** be alerted if the user stops moving after a distress signal **so that** I know something may be wrong.

**Acceptance Criteria:**
- **When** a distress audio event is logged and the user's GPS shows less than 5 meters of movement for 5 minutes afterward, **the system shall** classify this as a high-risk anomaly and send an alert to emergency contacts.
- **When** a user resumes normal movement after an anomaly, **the system shall** send an "anomaly resolved" notification.

---

## Epic 10 — Emergency Response Dashboard

### US-021: Contact Dashboard
**As an** emergency contact, **I want to** see a dashboard of active alerts **so that** I can coordinate a response.

**Acceptance Criteria:**
- **When** an SOS is triggered, **the system shall** update the contact's dashboard in real-time (< 5 second latency) showing: user name, live location on map, SOS trigger time, and elapsed time.
- **When** the user marks themselves safe, **the system shall** update the dashboard status immediately.
- **The system shall** maintain a log of past alerts accessible to the contact for 30 days.
- **If** the contact does not have the app, **the system shall** provide a web-only dashboard accessible via the link in the SMS/email alert (no account required, secured by a one-time token).

---

## Non-Functional Requirements

### NFR-001: Performance
- SOS alert delivery (SMS + push) shall complete within 10 seconds of trigger on a 4G connection.
- Map and navigation features shall be usable on a 3G connection (< 500kb initial payload).
- The PWA shall achieve a Lighthouse Performance score ≥ 70 on mobile.

### NFR-002: Availability & Resilience
- Alert queuing shall persist across app restarts using IndexedDB (client) and Redis (server).
- The system shall degrade gracefully: if the primary alert service is down, retry with exponential backoff up to 5 minutes.

### NFR-003: Accessibility
- All interactive elements shall have ARIA labels and be operable via screen reader.
- The app shall be usable one-handed (SOS reachable with thumb in bottom navigation).
- Voice control shall be supported via the Web Speech API for core navigation.
- Minimum touch target size: 44×44px.

### NFR-004: Security
- All API endpoints shall require JWT authentication except: login, register, OTP verify, and public contact dashboard token.
- Location data in transit shall use HTTPS/TLS 1.2+.
- Rate limiting: 100 req/min per IP on auth endpoints, 1000 req/min on general API.

### NFR-005: Privacy
- The app shall comply with GDPR/DPDP data minimization principles.
- Users shall be able to export all their data in JSON format.
- Anonymous incident reports shall have no linkage to user accounts in the database.
