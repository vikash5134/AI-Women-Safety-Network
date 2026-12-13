/**
 * SosButton — Three states: idle → countdown → active
 * Idle: breathing glow animation on button face + expanding rings
 * Countdown: SVG arc timer with live seconds
 * Active: pulsing confirm state
 */
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, X, CheckCircle } from 'lucide-react';
import { useSosStore } from '../../store/sos.store';
import api from '../../lib/api';
import { addToast } from '../../hooks/useToast';

const CD = 5;
const R = 72;
const CIRC = 2 * Math.PI * R;

export default function SosButton() {
  const { phase, startCountdown, cancelCountdown, activateSos } = useSosStore();
  const [count, setCount] = useState(CD);
  const [confirmed, setConfirmed] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reduced = typeof window !== 'undefined'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;

  useEffect(() => {
    if (phase === 'countdown') {
      setCount(CD);
      intervalRef.current = setInterval(() => {
        setCount(p => {
          if (p <= 1) { clearInterval(intervalRef.current!); triggerSos(); return 0; }
          return p - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current!);
      setCount(CD);
    }
    return () => clearInterval(intervalRef.current!);
  }, [phase]);

  async function triggerSos() {
    try {
      navigator.vibrate?.([200, 100, 200, 100, 300]);
      const pos = await getPos();
      const { data } = await api.post('/api/sos/trigger', {
        lat: pos?.coords.latitude  ?? 28.6139,
        lng: pos?.coords.longitude ?? 77.2090,
        trigger_type: 'manual',
      });
      setConfirmed(true);
      setTimeout(() => setConfirmed(false), 1500);
      activateSos(data.sos_id, data.tracking_url);
      addToast('SOS sent — emergency contacts notified.', 'error');
    } catch {
      activateSos('offline', '');
      addToast('SOS queued — will send when reconnected.', 'warning');
    }
  }

  function getPos(): Promise<GeolocationPosition | null> {
    return new Promise(res => {
      if (!navigator.geolocation) return res(null);
      navigator.geolocation.getCurrentPosition(res, () => res(null), { timeout: 5000, enableHighAccuracy: true });
    });
  }

  const offset = CIRC - (count / CD) * CIRC;

  /* ── COUNTDOWN ─────────────────────────── */
  if (phase === 'countdown') {
    return (
      <div className="flex flex-col items-center gap-6"
        role="alertdialog" aria-live="assertive"
        aria-label={`SOS countdown: ${count} seconds`}>

        <div className="relative flex items-center justify-center" style={{ width: 192, height: 192 }}>
          {/* Outer glow ring */}
          <div style={{
            position: 'absolute', width: 192, height: 192, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(220,38,38,0.15) 0%, transparent 70%)',
            animation: reduced ? 'none' : 'sos-breathe 1s ease-in-out infinite',
          }} />

          {/* SVG progress ring */}
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 160 160" style={{ width: 192, height: 192 }} aria-hidden>
            <circle cx="80" cy="80" r={R} fill="none" stroke="rgba(220,38,38,0.15)" strokeWidth="6" />
            <circle cx="80" cy="80" r={R} fill="none"
              stroke="var(--color-danger)" strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={CIRC}
              strokeDashoffset={offset}
              style={{ transition: 'stroke-dashoffset 1s linear', filter: 'drop-shadow(0 0 6px rgba(220,38,38,0.6))' }}
            />
          </svg>

          {/* Center face */}
          <div className="relative flex flex-col items-center justify-center rounded-full"
            style={{ width: 128, height: 128, background: 'var(--color-danger)', boxShadow: '0 0 0 4px rgba(220,38,38,0.2), var(--shadow-raised)' }}>
            <span className="text-white font-black tabular-nums"
              style={{ fontSize: '2.75rem', lineHeight: 1, letterSpacing: '-0.04em',
                animation: !reduced ? 'countdown-shake 0.15s ease-in-out' : 'none' }}>
              {count}
            </span>
            <span className="text-white/60 font-bold" style={{ fontSize: '0.625rem', letterSpacing: '0.15em' }}>SEC</span>
          </div>
        </div>

        <div className="text-center">
          <p style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-text-primary)', letterSpacing: '-0.01em' }}>
            Sending SOS in {count}s…
          </p>
          <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginTop: 4 }}>
            Emergency contacts will receive your live location
          </p>
        </div>

        <button onClick={() => { cancelCountdown(); navigator.vibrate?.(30); }}
          className="btn-ghost btn-lg flex items-center gap-2"
          style={{ minWidth: 160, borderRadius: 12 }}
          aria-label="Cancel SOS">
          <X style={{ width: 16, height: 16 }} />
          Cancel Alert
        </button>
      </div>
    );
  }

  /* ── IDLE / ACTIVE ─────────────────────── */
  return (
    <div className="relative flex items-center justify-center">
      {/* Expanding pulse rings — idle only */}
      {phase === 'idle' && !reduced && (
        <>
          <div className="absolute rounded-full sos-ring-1"
            style={{ width: 160, height: 160, border: '1.5px solid var(--color-danger)', opacity: 0.25 }} aria-hidden />
          <div className="absolute rounded-full sos-ring-2"
            style={{ width: 160, height: 160, border: '1.5px solid var(--color-danger)', opacity: 0.12 }} aria-hidden />
        </>
      )}

      <button
        onClick={() => { if (phase === 'idle') { navigator.vibrate?.(60); startCountdown(); } }}
        disabled={phase === 'active'}
        className={`relative flex flex-col items-center justify-center gap-1.5 rounded-full
          focus-visible:outline-none transition-transform
          ${phase === 'idle' ? 'active:scale-95' : ''}
          ${phase === 'active' ? 'animate-sos-confirm' : ''}
          disabled:cursor-default`}
        style={{
          width: 160, height: 160,
          background: phase === 'active'
            ? 'linear-gradient(135deg, #B91C1C, var(--color-danger))'
            : 'var(--color-danger)',
          boxShadow: phase === 'idle' && !reduced
            ? '0 0 0 0 rgba(220,38,38,0.4), var(--shadow-raised)'
            : phase === 'active'
              ? '0 0 0 6px rgba(220,38,38,0.25), var(--shadow-raised)'
              : 'var(--shadow-raised)',
          animation: phase === 'idle' && !reduced ? 'sos-breathe 2.5s ease-in-out infinite' : 'none',
        }}
        onFocus={e => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 0 3px var(--color-bg-canvas), 0 0 0 5px var(--color-danger)'; }}
        onBlur={e => { (e.currentTarget as HTMLButtonElement).style.boxShadow = 'var(--shadow-raised)'; }}
        aria-label={phase === 'active' ? 'SOS active — contacts notified' : 'Tap to send SOS emergency alert'}
        aria-pressed={phase === 'active'}
      >
        {confirmed ? (
          <CheckCircle className="text-white" style={{ width: 36, height: 36 }} strokeWidth={2.5} />
        ) : (
          <AlertTriangle className="text-white" style={{ width: 34, height: 34, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))' }} strokeWidth={2.5} aria-hidden />
        )}
        <span className="text-white font-black tracking-widest"
          style={{ fontSize: '1.25rem', letterSpacing: '0.14em', textShadow: '0 1px 3px rgba(0,0,0,0.3)' }}>
          {confirmed ? 'SENT' : 'SOS'}
        </span>
        {phase === 'active' && (
          <span className="text-white/70 font-semibold" style={{ fontSize: '0.625rem', letterSpacing: '0.1em' }}>
            ACTIVE
          </span>
        )}
      </button>
    </div>
  );
}
