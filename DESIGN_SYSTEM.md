# Design System — AI Women's Safety Network

> Version 1.0 · July 2026 · Applied to `apps/web/`

This document is the single source of truth for visual design decisions. All values here map directly to CSS custom properties defined in `apps/web/src/index.css` and Tailwind config tokens in `apps/web/tailwind.config.js`.

---

## Principles

1. **Calm confidence over alarm** — The UI should feel trustworthy and controlled, not anxious. Danger color is reserved strictly for SOS and alert states.
2. **Function first, decoration never** — Animations communicate state (countdown, connecting, active). No gratuitous motion.
3. **SOS is always reachable** — The SOS action must be instantly visible and thumb-reachable. No hunt-and-find.
4. **Accessibility is non-negotiable** — All interactive elements meet WCAG 2.1 AA contrast. Touch targets ≥44px. Color never the only signal.
5. **Mobile-first PWA** — Layouts tested at 375px first, then 768px, then 1280px+.

---

## Color Palette

### Brand / Safety Color
Used for active navigation, links, focus rings, primary buttons (non-SOS). Conveys calm, trust, and professional safety tooling (similar to hospital/emergency-services UIs).

| Token | Value | Usage |
|---|---|---|
| `--color-accent` | `#0F766E` (Teal 700) | Primary buttons, nav active, focus rings |
| `--color-accent-hover` | `#0D6B63` | Hover state for accent elements |
| `--color-accent-surface` | `rgba(15,118,110,0.12)` | Active nav backgrounds, subtle fills |
| `--color-accent-border` | `rgba(15,118,110,0.25)` | Borders on accent-tinted surfaces |
| `--color-text-link` | `#2DD4BF` (Teal 300) | Links on dark backgrounds (readable) |

### Danger / SOS Color
Used **only** for: SOS button, SOS active state, active alert banners, destructive actions, error states. Never used decoratively.

| Token | Value | Usage |
|---|---|---|
| `--color-danger` | `#DA3633` | SOS button fill, active alert backgrounds |
| `--color-danger-hover` | `#B91C1C` | Hover on danger elements |
| `--color-danger-surface` | `rgba(218,54,51,0.10)` | Subtle danger tint surfaces |
| `--color-danger-border` | `rgba(218,54,51,0.25)` | Borders on danger surfaces |
| `--color-danger-text` | `#F85149` | Danger text on dark backgrounds |

> **Contrast ratios:** `#DA3633` on white = 4.8:1 (AA ✓). `#F85149` on `#161B22` = 4.6:1 (AA ✓).

### Status Colors

| Token | Value | Usage |
|---|---|---|
| `--color-success` | `#2EA043` | Safe state, resolved alerts |
| `--color-success-text` | `#3FB950` | Success text on dark |
| `--color-warning` | `#D29922` | Offline, caution states |
| `--color-warning-text` | `#E3B341` | Warning text on dark |

### Surface / Canvas
| Token | Dark | Light | Usage |
|---|---|---|---|
| `--color-bg-canvas` | `#0F1117` | `#F6F8FA` | Page background |
| `--color-bg-surface` | `#161B22` | `#FFFFFF` | Card, sidebar, panel background |
| `--color-bg-elevated` | `#1C2128` | `#F6F8FA` | Input backgrounds, secondary surfaces |
| `--color-bg-overlay` | `#21262D` | `#EAEEF2` | Dropdowns, overlays |

### Text
| Token | Dark | Light | Usage |
|---|---|---|---|
| `--color-text-primary` | `#E6EDF3` | `#1F2328` | Body text, headings |
| `--color-text-secondary` | `#8B949E` | `#636C76` | Supporting text |
| `--color-text-tertiary` | `#6E7681` | `#818B98` | Metadata, timestamps, disabled |

---

## Typography

**Font:** Inter (variable, loaded from Google Fonts). System fallback: `-apple-system, BlinkMacSystemFont, system-ui, sans-serif`.

| Name | Size | Weight | Letter-spacing | Usage |
|---|---|---|---|---|
| Display | 28px | 700 | -0.02em | Auth headlines |
| H1 (page title) | 22px | 600 | -0.01em | Page headings |
| H2 (section) | 15px | 600 | 0 | Card titles |
| Body | 15px | 400–500 | 0 | Message text, descriptions |
| Small | 13px | 400–500 | 0 | Labels, captions |
| XS | 12px | 500 | 0.01em | Badges, metadata |
| 2XS | 11px | 500 | 0.02em | Timestamps, legal |

**Mono font:** Used for numbers, timers, phone numbers. `JetBrains Mono` → `Fira Code` → `ui-monospace` (system).

---

## Spacing Scale

Uses 4px base unit. Common values:

| Scale | Value | Usage |
|---|---|---|
| 1 | 4px | Gap between icon and text |
| 2 | 8px | Internal padding (badges, chips) |
| 3 | 12px | Card internal padding (tight) |
| 4 | 16px | Card internal padding (standard) |
| 6 | 24px | Section spacing |
| 8 | 32px | Page padding |
| 12 | 48px | Auth panel padding |

---

## Border Radius

| Token | Value | Usage |
|---|---|---|
| `--radius-xs` | 4px | — |
| `--radius-sm` | 8px | Inputs, chips, badges, small buttons |
| `--radius-md` | 12px | Cards, modals |
| `--radius-lg` | 16px | Bottom sheets, large modals |
| `--radius-full` | 9999px | Pills, avatar circles |

---

## Elevation / Shadow

No glow effects. Shadows convey physical elevation, not brand expression.

| Token | Value | Usage |
|---|---|---|
| `--shadow-resting` | `0 1px 3px rgba(0,0,0,0.12)` | Default cards |
| `--shadow-raised` | `0 4px 12px rgba(0,0,0,0.12), 0 1px 3px rgba(0,0,0,0.08)` | SOS button, primary action cards |
| `--shadow-overlay` | `0 8px 24px rgba(0,0,0,0.12), 0 2px 6px rgba(0,0,0,0.08)` | Modals, overlays |

**Card system (2 tiers):**
- Tier 1 `.card`: border only, no shadow
- Tier 2 `.card-raised`: shadow only, no border

A card never has both a shadow AND a border.

---

## Iconography

**Library:** `lucide-react` exclusively. No emoji in interactive UI.

| Context | Size | Stroke width |
|---|---|---|
| Navigation (sidebar) | 20px | 1.75 (default) / 2 (active) |
| Navigation (bottom bar) | 18px | 1.75 (default) / 2.5 (active) |
| Card / action icons | 16px | 1.75 |
| Inline / badge icons | 14px | 1.75 |
| SOS button | 32px | 2 |
| Danger indicators | 16px | 2 |

---

## Motion

**Rule:** Motion must communicate state, not decorate.

| Token | Duration | Usage |
|---|---|---|
| `--motion-micro` | 150ms | Hover, focus, toggle |
| `--motion-std` | 250ms | Card enter, slide |
| `--motion-page` | 350ms | Page transitions |

**Easing:**
- Standard: `cubic-bezier(0.4, 0, 0.2, 1)` — all transitions
- Spring: `cubic-bezier(0.34, 1.56, 0.64, 1)` — SOS confirm only

**Functional animations only:**
- `sos-ring-1 / sos-ring-2` — pulse rings on idle SOS button (signal: "this is a live, ready control")
- `sos-confirm` — spring pop when SOS activates (signal: "action registered")
- `typing-dot` — chat AI is responding
- `shimmer` — skeleton loading state
- `fade-in / slide-up` — page/component entry

**Never use:** `blob`, `float`, `breathing`, `glow-pulse`, `spin-slow`, or any purely decorative animation.

**`prefers-reduced-motion`:** All animations fall back to `fade-in-only` (opacity only, no transform).

---

## Component Rules

### SOS Button
- Shape: 160×160px circle
- Background: `--color-danger` (#DA3633)
- Icon: `AlertTriangle`, 32px, strokeWidth 2, white
- Label: "SOS", font-bold, tracking-widest, white
- Idle: 2 outward pulse rings (opacity 0.3 / 0.15), scale-in on hover
- Countdown: SVG ring countdown + large numeral in button face
- Active: solid outline ring, no scale animation
- Touch target: button is 160px (far exceeds 44px minimum)

### Buttons
- **Primary** (`.btn-primary`): teal background, white text — for non-emergency actions
- **Danger** (`.btn-danger`): red background — for destructive / emergency-adjacent actions
- **Safe** (`.btn-safe`): green background — for "I'm safe" / positive resolution
- **Ghost** (`.btn-ghost`): transparent, border — secondary/cancel
- Minimum height: 36px standard, 44px large (`.btn-lg`)

### Cards
- No glassmorphism. No `backdrop-filter: blur()` on content cards.
- No gradient fills on content cards.
- Hover: border-color transition from `--color-border-default` → `--color-border-strong`

### Bottom Navigation (mobile)
- Single brand accent color (teal) for active state — not per-tab color assignments
- Active: teal icon + teal label + teal dot indicator
- Inactive: slate-500 (text + icon)

### Toast / Notifications
- Positioned top-right
- No backdrop blur
- Use design token surface + border colors per type
- Auto-dismiss after 4 seconds
