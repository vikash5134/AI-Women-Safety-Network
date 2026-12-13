import { useEffect, useRef, useState } from 'react';
import {
  Shield, MapPin, Users, Phone, MessageCircle, Navigation,
  AlertTriangle, Lock, Activity, Zap, Clock, ArrowUpRight,
  CheckCircle2, Radio, Star
} from 'lucide-react';
import { Link as RouterLink } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';
import { useSosStore } from '../store/sos.store';
import { useLocationStore } from '../store/location.store';
import SosButton from '../components/sos/SosButton';
import { Button } from '../components/ui/Button';

/* ── Constants ──────────────────────────────────── */
const DIAL_NUMBERS = [
  { num: '112', label: 'Emergency' },
  { num: '100', label: 'Police' },
  { num: '1091', label: "Women's Helpline" },
];

const ACTIVITY = [
  { icon: CheckCircle2, color: 'var(--color-success)', label: 'Location shared safely', time: '2h ago' },
  { icon: Users,        color: 'var(--color-accent)',   label: 'Contact Anjali added',     time: 'Yesterday' },
  { icon: Shield,       color: 'var(--color-warning)',  label: 'SOS test completed',       time: '3 days ago' },
];

const FEATURES = [
  { label: 'AI Threat Detection',  desc: 'Audio distress monitoring',  icon: Activity,  active: true  },
  { label: 'Live GPS Sharing',     desc: 'Real-time location link',    icon: MapPin,    active: true  },
  { label: 'Voice SOS Trigger',    desc: 'Say "Help me now"',          icon: Radio,     active: false },
  { label: 'Fake Call Shield',     desc: 'Escape any situation',       icon: Phone,     active: true  },
];

/* ── Safety Ring SVG ─────────────────────────────── */
function SafetyRing({ score }: { score: number }) {
  const R = 52, C = 2 * Math.PI * R;
  const offset = C - (score / 100) * C;
  const ringRef = useRef<SVGCircleElement>(null);
  useEffect(() => {
    if (ringRef.current) {
      ringRef.current.style.strokeDashoffset = String(C);
      requestAnimationFrame(() => {
        setTimeout(() => {
          if (ringRef.current) ringRef.current.style.strokeDashoffset = String(offset);
        }, 100);
      });
    }
  }, []);

  const color = score >= 90 ? '#4ADE80' : score >= 70 ? '#FBBF24' : '#F87171';
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: 128, height: 128 }}>
        <svg width="128" height="128" viewBox="0 0 128 128" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="64" cy="64" r={R} fill="none" stroke="rgba(148,163,184,0.1)" strokeWidth="10" />
          <circle
            ref={ringRef}
            cx="64" cy="64" r={R}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C}
            style={{ transition: 'stroke-dashoffset 1.4s cubic-bezier(0.4,0,0.2,1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1.75rem', fontWeight: 800, color, lineHeight: 1 }}>
            {score}
          </span>
          <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Safety
          </span>
        </div>
      </div>
      <div style={{ textAlign: 'center' }}>
        <p style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
          {score >= 90 ? 'Excellent' : score >= 70 ? 'Good' : 'Needs Attention'}
        </p>
        <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginTop: 2 }}>
          3 of 4 protections active
        </p>
      </div>
    </div>
  );
}

/* ── Main Page ───────────────────────────────────── */
export default function HomePageNew() {
  const user = useAuthStore(s => s.user);
  const sosPhase = useSosStore(s => s.phase);
  const { activeSession, endSession } = useLocationStore();
  const [time, setTime] = useState(new Date());
  const [shareTime, setShareTime] = useState('');

  useEffect(() => {
    const iv = setInterval(() => setTime(new Date()), 60000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (!activeSession) { setShareTime(''); return; }
    const iv = setInterval(() => {
      const ms = new Date(activeSession.expiresAt).getTime() - Date.now();
      if (ms <= 0) { endSession(); return; }
      setShareTime(`${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`);
    }, 1000);
    return () => clearInterval(iv);
  }, [activeSession]);

  const h = time.getHours();
  const greeting = h < 6 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 20 ? 'Good evening' : 'Good night';
  const firstName = user?.display_name?.split(' ')[0] ?? 'there';

  return (
    <main className="page overflow-y-auto">

      {/* ── Header ─────────────────────────────── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', fontWeight: 500, marginBottom: 4 }}>
            {time.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-text-primary)', letterSpacing: '-0.03em', lineHeight: 1.1 }}>
            {greeting}, {firstName} 👋
          </h1>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
          style={{ background: 'var(--color-success-surface)', border: '1px solid var(--color-success-border)' }}>
          <span className="rounded-full animate-pulse" style={{ width: 6, height: 6, background: 'var(--color-success)', display: 'inline-block' }} />
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-success-text)', letterSpacing: '0.03em' }}>PROTECTED</span>
        </div>
      </div>

      {/* ── Alert banners ──────────────────────── */}
      {sosPhase === 'active' && (
        <div className="flex items-center gap-3 p-3 rounded-xl mb-4 animate-glow-pulse"
          style={{ background: 'var(--color-danger-surface)', border: '1px solid var(--color-danger-border)' }}>
          <AlertTriangle style={{ width: 16, height: 16, color: 'var(--color-danger-text)', flexShrink: 0 }} />
          <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-danger-text)' }}>
            SOS active — emergency contacts have been notified with your location
          </p>
        </div>
      )}
      {activeSession && (
        <div className="flex items-center gap-3 p-3 rounded-xl mb-4"
          style={{ background: 'var(--color-success-surface)', border: '1px solid var(--color-success-border)' }}>
          <Navigation style={{ width: 14, height: 14, color: 'var(--color-success-text)', flexShrink: 0 }} />
          <p className="flex-1" style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-success-text)' }}>
            Location sharing active{shareTime && <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 400, color: 'var(--color-text-secondary)', marginLeft: 8 }}>{shareTime}</span>}
          </p>
          <Button size="sm" onClick={endSession} style={{ background: 'var(--color-danger-surface)', border: '1px solid var(--color-danger-border)', color: 'var(--color-danger-text)' }}>Stop</Button>
        </div>
      )}

      {/* ── Main grid ──────────────────────────── */}
      <div className="grid gap-5 lg:grid-cols-[1fr_296px]">

        {/* LEFT COLUMN */}
        <div className="flex flex-col gap-5">

          {/* Safety Ring + SOS — hero card */}
          <div className="card-glow rounded-2xl overflow-hidden" style={{ padding: '32px 24px' }}>
            <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 60% at 50% 100%, rgba(220,38,38,0.05), transparent)', pointerEvents: 'none' }} />
            <div className="flex flex-col lg:flex-row items-center gap-8 relative">
              {/* Ring */}
              <div className="flex flex-col items-center gap-0">
                <SafetyRing score={98} />
              </div>
              {/* SOS + label */}
              <div className="flex flex-col items-center gap-4 flex-1">
                <div style={{ opacity: 0.55, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle style={{ width: 12, height: 12, color: 'var(--color-danger-text)' }} />
                  <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--color-text-secondary)' }}>Emergency Command</span>
                </div>
                <SosButton />
                <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', textAlign: 'center', maxWidth: 220, lineHeight: 1.5 }}>
                  Press to start a 5-second countdown. Instantly alerts contacts with your GPS location.
                </p>
              </div>
            </div>
          </div>

          {/* Emergency dial buttons */}
          <div>
            <p className="section-title">Emergency Numbers</p>
            <div className="grid grid-cols-3 gap-3">
              {DIAL_NUMBERS.map(({ num, label }) => (
                <a key={num} href={`tel:${num}`} className="dial-btn" style={{ textDecoration: 'none' }}>
                  <Phone style={{ width: 16, height: 16, color: 'var(--color-danger-text)', marginBottom: 2 }} />
                  <span className="dial-num">{num}</span>
                  <span className="dial-label">{label}</span>
                </a>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div>
            <p className="section-title">Quick Actions</p>
            <div className="grid grid-cols-2 gap-3">
              <ActionCard icon={<Phone style={{ width: 18, height: 18 }} />} label="Fake Call" desc="Escape any situation" onClick={() => useSosStore.getState().setFakeCall(true)} accent="danger" />
              <ActionCard icon={<MapPin style={{ width: 18, height: 18 }} />} label={activeSession ? 'Sharing Live' : 'Share Location'} desc={activeSession ? shareTime || 'Active' : 'Send GPS link'} href="/map" accent="teal" live={!!activeSession} />
              <ActionCard icon={<MessageCircle style={{ width: 18, height: 18 }} />} label="AI Safety Chat" desc="Emergency guidance 24/7" href="/chat" accent="green" />
              <ActionCard icon={<Users style={{ width: 18, height: 18 }} />} label="My Contacts" desc="Manage safety network" href="/contacts" accent="neutral" />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col gap-5">

          {/* Protection status */}
          <div>
            <p className="section-title">Protection Status</p>
            <div className="card" style={{ padding: '0 16px' }}>
              {FEATURES.map((f, i) => (
                <div key={i} className="flex items-center gap-3 py-3"
                  style={{ borderBottom: i < FEATURES.length - 1 ? '1px solid var(--color-border-default)' : 'none' }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: f.active ? 'var(--color-accent-surface)' : 'var(--color-bg-elevated)',
                    border: `1px solid ${f.active ? 'var(--color-accent-border)' : 'var(--color-border-default)'}`,
                    color: f.active ? 'var(--color-text-link)' : 'var(--color-text-tertiary)',
                  }}>
                    <f.icon style={{ width: 14, height: 14 }} strokeWidth={1.75} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-primary)', lineHeight: 1.2 }} className="truncate">{f.label}</p>
                    <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }} className="truncate">{f.desc}</p>
                  </div>
                  <div className={`toggle ${f.active ? 'on' : ''} flex-shrink-0`} style={{ pointerEvents: 'none' }} />
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div>
            <p className="section-title">Recent Activity</p>
            <div className="card" style={{ padding: '0 16px' }}>
              {ACTIVITY.map((a, i) => (
                <div key={i} className="activity-item">
                  <div className="activity-dot" style={{ background: a.color }} />
                  <div className="flex-1 min-w-0">
                    <p style={{ fontSize: '12px', fontWeight: 500, color: 'var(--color-text-primary)', lineHeight: 1.3 }}>{a.label}</p>
                    <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginTop: 2 }}>{a.time}</p>
                  </div>
                  <a.icon style={{ width: 13, height: 13, color: a.color, flexShrink: 0 }} strokeWidth={2} />
                </div>
              ))}
            </div>
          </div>

          {/* Safety tips */}
          <div>
            <p className="section-title">Safety Tips</p>
            <div className="flex flex-col gap-3">
              {[
                { tip: 'Share your route before travel', detail: 'Let a trusted contact know your destination and ETA.' },
                { tip: 'Use live location when walking alone', detail: 'Contacts can monitor your position in real time.' },
                { tip: 'Trust your instincts — always', detail: 'If something feels wrong, leave immediately and call 112.' },
              ].map((t, i) => (
                <div key={i} className="flex gap-3 pl-3" style={{ borderLeft: '2px solid var(--color-accent)' }}>
                  <div>
                    <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 2 }}>{t.tip}</p>
                    <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', lineHeight: 1.5 }}>{t.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Privacy footer */}
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg"
            style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)' }}>
            <Lock style={{ width: 12, height: 12, color: 'var(--color-text-tertiary)', flexShrink: 0 }} />
            <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>
              E2E encrypted · GDPR compliant · Data never sold
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

/* ── ActionCard ──────────────────────────────────── */
function ActionCard({ icon, label, desc, href, onClick, accent, live }: {
  icon: React.ReactNode; label: string; desc: string;
  href?: string; onClick?: () => void;
  accent: 'teal' | 'red' | 'green' | 'neutral' | 'danger';
  live?: boolean;
}) {
  const bg: Record<string, string> = {
    teal: 'var(--color-accent-surface)', red: 'var(--color-danger-surface)',
    danger: 'var(--color-danger-surface)', green: 'var(--color-success-surface)',
    neutral: 'var(--color-bg-elevated)',
  };
  const fg: Record<string, string> = {
    teal: 'var(--color-text-link)', red: 'var(--color-danger-text)',
    danger: 'var(--color-danger-text)', green: 'var(--color-success-text)',
    neutral: 'var(--color-text-secondary)',
  };

  const inner = (
    <>
      <div className="flex items-start justify-between mb-3">
        <div style={{ width: 38, height: 38, borderRadius: 10, background: bg[accent], color: fg[accent], display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          {icon}
        </div>
        {live && (
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: 'var(--color-success-surface)', border: '1px solid var(--color-success-border)', fontSize: 9, fontWeight: 700, color: 'var(--color-success-text)', textTransform: 'uppercase' }}>
            <span className="rounded-full animate-pulse" style={{ width: 4, height: 4, background: 'currentColor', display: 'inline-block' }} />
            Live
          </span>
        )}
      </div>
      <p style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 3 }}>{label}</p>
      <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>{desc}</p>
      <div style={{ marginTop: 10, color: 'var(--color-text-tertiary)' }}>
        <ArrowUpRight style={{ width: 13, height: 13 }} />
      </div>
    </>
  );

  const base: React.CSSProperties = { display: 'flex', flexDirection: 'column', padding: 16, textDecoration: 'none', cursor: 'pointer' };
  if (href) return <RouterLink to={href} className="card card-interactive" style={base}>{inner}</RouterLink>;
  return <button onClick={onClick} className="card card-interactive text-left w-full" style={base}>{inner}</button>;
}
