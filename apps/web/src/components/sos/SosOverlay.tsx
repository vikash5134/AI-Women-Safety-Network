/**
 * SosOverlay — Professional emergency active screen
 * Fullscreen takeover with live timer, location status, helplines
 */
import { useEffect, useRef, useState } from 'react';
import { CheckCircle, ExternalLink, MapPin, Phone, AlertTriangle, Shield, Radio } from 'lucide-react';
import { useSosStore } from '../../store/sos.store';
import api from '../../lib/api';
import { addToast } from '../../hooks/useToast';

const HELPLINES = [
  { number: '112', label: 'Emergency' },
  { number: '100', label: 'Police' },
  { number: '1091', label: "Women's Helpline" },
];

export default function SosOverlay() {
  const { phase, sosId, trackingUrl, resolveSos } = useSosStore();
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [pingCount, setPingCount] = useState(0);

  useEffect(() => {
    if (phase === 'active') {
      setElapsed(0);
      setPingCount(0);
      elapsedRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
    } else {
      clearInterval(elapsedRef.current!);
      setElapsed(0);
    }
    return () => clearInterval(elapsedRef.current!);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'active' || !sosId || sosId === 'offline') return;
    pingIntervalRef.current = setInterval(() => {
      navigator.geolocation?.getCurrentPosition(async (pos) => {
        try {
          await api.post(`/api/sos/${sosId}/location`, {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy_m: pos.coords.accuracy,
          });
          setPingCount(n => n + 1);
        } catch {}
      });
    }, 10_000);
    return () => clearInterval(pingIntervalRef.current!);
  }, [phase, sosId]);

  if (phase !== 'active') return null;

  async function handleSafe() {
    try {
      if (sosId && sosId !== 'offline') {
        await api.post(`/api/sos/${sosId}/resolve`, { resolution: 'resolved' });
      }
      addToast("You're marked as safe. Contacts notified.", 'success');
    } catch {
      addToast('Marked safe locally.', 'info');
    } finally {
      resolveSos();
    }
  }

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  const elapsedStr = `${mins > 0 ? `${mins}m ` : ''}${secs}s`;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col animate-fade-in"
      role="alertdialog"
      aria-modal="true"
      aria-label="SOS emergency alert is active"
      style={{ background: '#0A0F1A' }}
    >
      {/* Top status bar */}
      <div
        className="flex items-center gap-3 px-5 py-3 flex-shrink-0"
        style={{
          background: 'var(--color-danger)',
          borderBottom: '1px solid rgba(255,255,255,0.15)',
        }}
        role="status"
        aria-live="polite"
      >
        <AlertTriangle className="w-5 h-5 text-white flex-shrink-0 animate-pulse" strokeWidth={2.5} aria-hidden />
        <p className="text-white font-bold flex-1" style={{ fontSize: '14px', letterSpacing: '0.01em' }}>
          SOS ALERT ACTIVE
        </p>
        <span
          className="text-white/80 font-bold tabular-nums"
          style={{ fontFamily: 'var(--font-mono)', fontSize: '14px' }}
          aria-live="assertive"
          aria-label={`Active for ${elapsedStr}`}
        >
          {elapsedStr}
        </span>
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">

        {/* Primary status card */}
        <div
          className="p-4 rounded-2xl"
          style={{ background: 'rgba(218,54,51,0.12)', border: '1px solid rgba(218,54,51,0.3)' }}
        >
          <div className="flex items-start gap-3">
            <div style={{
              width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
              background: 'rgba(218,54,51,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Radio style={{ width: '20px', height: '20px', color: 'var(--color-danger-text)' }} strokeWidth={2} />
            </div>
            <div>
              <p style={{ fontWeight: 700, fontSize: '15px', color: 'var(--color-text-primary)', marginBottom: '4px' }}>
                Emergency contacts notified
              </p>
              <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                Live GPS location is being broadcast every 10 seconds.
                {pingCount > 0 && (
                  <span style={{ color: 'var(--color-success-text)', fontWeight: 600 }}> {pingCount} pings sent.</span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Live tracking link */}
        <div
          className="p-4 rounded-2xl flex items-start gap-3"
          style={{ background: 'rgba(240,246,255,0.04)', border: '1px solid rgba(240,246,255,0.1)' }}
        >
          <div style={{
            width: '36px', height: '36px', borderRadius: '9px', flexShrink: 0,
            background: 'var(--color-accent-surface)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <MapPin style={{ width: '16px', height: '16px', color: 'var(--color-text-link)' }} strokeWidth={2} aria-hidden />
          </div>
          <div className="flex-1 min-w-0">
            <p style={{ fontWeight: 600, fontSize: '13px', color: 'var(--color-text-primary)', marginBottom: '4px' }}>
              Live location tracking
            </p>
            {trackingUrl ? (
              <a
                href={trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 hover:underline"
                style={{ color: 'var(--color-text-link)', fontSize: '12px' }}
              >
                Open live tracking link
                <ExternalLink className="w-3 h-3" aria-hidden />
              </a>
            ) : (
              <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>Connecting to servers…</p>
            )}
          </div>
          <Shield style={{ width: '14px', height: '14px', color: 'var(--color-success-text)', flexShrink: 0, marginTop: '2px' }} aria-label="Encrypted" />
        </div>

        {/* Emergency helplines */}
        <div>
          <p className="section-title">Emergency helplines</p>
          <div style={{ border: '1px solid rgba(240,246,255,0.1)', borderRadius: '12px', overflow: 'hidden' }}>
            {HELPLINES.map(({ number, label }, i) => (
              <a
                key={number}
                href={`tel:${number}`}
                className="flex items-center gap-3 px-4 py-3.5 transition-colors"
                style={{
                  borderBottom: i < HELPLINES.length - 1 ? '1px solid rgba(240,246,255,0.08)' : 'none',
                  background: 'rgba(240,246,255,0.02)',
                  color: 'var(--color-text-primary)',
                  textDecoration: 'none',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(240,246,255,0.06)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(240,246,255,0.02)')}
              >
                <div style={{
                  width: '30px', height: '30px', borderRadius: '8px', flexShrink: 0,
                  background: 'rgba(218,54,51,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Phone style={{ width: '13px', height: '13px', color: 'var(--color-danger-text)' }} aria-hidden />
                </div>
                <span className="flex-1 font-medium" style={{ fontSize: '14px' }}>{label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', fontWeight: 800, color: 'var(--color-danger-text)', letterSpacing: '0.02em' }}>
                  {number}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* I'm Safe button */}
      <div
        className="px-5 pb-8 pt-4 flex-shrink-0"
        style={{ borderTop: '1px solid rgba(240,246,255,0.08)' }}
      >
        <button
          onClick={handleSafe}
          className="w-full flex items-center justify-center gap-3 text-white font-bold rounded-2xl active:scale-[0.98]"
          style={{
            height: '58px',
            background: 'var(--color-success)',
            fontSize: '16px',
            border: 'none',
            cursor: 'pointer',
            letterSpacing: '-0.01em',
            transition: 'background 150ms ease, transform 100ms ease',
            boxShadow: '0 4px 16px rgba(46,160,67,0.35)',
          }}
          onMouseEnter={e => ((e.currentTarget as HTMLButtonElement).style.background = '#25843A')}
          onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.background = 'var(--color-success)')}
          aria-label="Mark myself as safe and end SOS alert"
        >
          <CheckCircle className="w-5 h-5" aria-hidden />
          I'm Safe — End Alert
        </button>
      </div>
    </div>
  );
}
