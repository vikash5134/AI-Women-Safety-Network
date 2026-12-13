/**
 * FakeCallOverlay — Realistic phone call UI
 * Looks like a real iOS/Android incoming call screen
 */
import { useState, useEffect, useRef } from 'react';
import { Phone, PhoneOff, Volume2, Mic, Video, MicOff } from 'lucide-react';
import { useSosStore } from '../store/sos.store';
import { useAuthStore } from '../store/auth.store';

export default function FakeCallOverlay() {
  const { fakeCallActive, setFakeCall } = useSosStore();
  const user = useAuthStore(s => s.user);
  const [answered, setAnswered] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const ringRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [ringStep, setRingStep] = useState(0);

  useEffect(() => {
    if (!fakeCallActive) {
      setAnswered(false);
      setElapsed(0);
      setMuted(false);
      setSpeaker(false);
      clearInterval(intervalRef.current!);
      clearInterval(ringRef.current!);
    } else {
      ringRef.current = setInterval(() => setRingStep(r => r + 1), 600);
    }
    return () => { clearInterval(ringRef.current!); };
  }, [fakeCallActive]);

  useEffect(() => {
    if (answered) {
      clearInterval(ringRef.current!);
      intervalRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
    }
    return () => { clearInterval(intervalRef.current!); };
  }, [answered]);

  function fmt(s: number) {
    return `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;
  }

  if (!fakeCallActive) return null;

  // Use configured caller name from settings — fallback to "Mom"
  const callerName = 'Mom';
  const callerInitial = callerName[0].toUpperCase();
  const callerSubtitle = 'Mobile · Incoming call';

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Incoming call screen"
      style={{
        background: 'linear-gradient(170deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
      }}
    >
      {/* Status bar */}
      <div className="flex items-center justify-between px-6 pt-10 pb-2 flex-shrink-0">
        <span style={{ fontSize: '13px', fontWeight: 600, color: 'rgba(255,255,255,0.5)' }}>
          {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
        </span>
        <div className="flex items-center gap-2">
          <span className="rounded-full animate-pulse" style={{ width: '6px', height: '6px', background: '#4ade80', display: 'inline-block' }} />
          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)' }}>Encrypted</span>
        </div>
      </div>

      {/* Caller section */}
      <div className="flex flex-col items-center gap-4 mt-12 px-8 flex-1">

        {/* Avatar with rings */}
        <div className="relative flex items-center justify-center" style={{ width: '140px', height: '140px' }}>
          {/* Animated rings */}
          {!answered && (
            <>
              <div
                style={{
                  position: 'absolute', width: '140px', height: '140px', borderRadius: '50%',
                  border: '1.5px solid rgba(255,255,255,0.15)',
                  animation: 'sos-ring-1 2s ease-out infinite',
                }}
                aria-hidden
              />
              <div
                style={{
                  position: 'absolute', width: '140px', height: '140px', borderRadius: '50%',
                  border: '1.5px solid rgba(255,255,255,0.08)',
                  animation: 'sos-ring-2 2s ease-out 0.6s infinite',
                }}
                aria-hidden
              />
            </>
          )}

          {/* Avatar */}
          <div style={{
            width: '96px', height: '96px', borderRadius: '50%',
            background: 'linear-gradient(135deg, #0d9488, #0f766e)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '32px', fontWeight: 800, color: 'white',
            boxShadow: '0 8px 32px rgba(13,148,136,0.4)',
            position: 'relative', zIndex: 1,
            flexShrink: 0,
          }}>
            {callerInitial}
          </div>
        </div>

        {/* Caller info */}
        <div className="text-center">
          <h2 style={{ fontSize: '28px', fontWeight: 700, color: 'white', lineHeight: 1.2, letterSpacing: '-0.02em' }}>
            {callerName}
          </h2>
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', marginTop: '5px' }}>
            {answered ? '' : callerSubtitle}
          </p>

          {/* Call state */}
          {answered ? (
            <div className="flex items-center justify-center gap-2 mt-4">
              <span className="rounded-full animate-pulse" style={{ width: '6px', height: '6px', background: '#4ade80', display: 'inline-block' }} />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '20px', fontWeight: 700, color: '#4ade80', letterSpacing: '0.05em' }}>
                {fmt(elapsed)}
              </span>
            </div>
          ) : (
            <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.6)', marginTop: '10px', fontWeight: 500 }}>
              {ringStep % 2 === 0 ? 'Incoming call…' : 'Ringing…'}
            </p>
          )}
        </div>

        {/* In-call controls */}
        {answered && (
          <div className="flex items-center gap-8 mt-6 animate-fade-in">
            <CallControl
              icon={muted ? <MicOff style={{ width: '20px', height: '20px' }} /> : <Mic style={{ width: '20px', height: '20px' }} />}
              label={muted ? 'Unmute' : 'Mute'}
              active={muted}
              onClick={() => setMuted(m => !m)}
            />
            <CallControl
              icon={<Video style={{ width: '20px', height: '20px' }} />}
              label="Video"
              onClick={() => {}}
            />
            <CallControl
              icon={<Volume2 style={{ width: '20px', height: '20px' }} />}
              label="Speaker"
              active={speaker}
              onClick={() => setSpeaker(s => !s)}
            />
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div
        className="flex items-end justify-around px-12 pb-16 flex-shrink-0"
        style={{ paddingBottom: 'max(56px, calc(40px + env(safe-area-inset-bottom)))' }}
      >
        {!answered ? (
          <>
            {/* Decline */}
            <div className="flex flex-col items-center gap-2">
              <button
                onClick={() => setFakeCall(false)}
                style={{
                  width: '70px', height: '70px', borderRadius: '50%',
                  background: '#ef4444',
                  border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 4px 20px rgba(239,68,68,0.4)',
                  transition: 'transform 100ms ease, background 150ms ease',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = '#dc2626')}
                onMouseLeave={e => (e.currentTarget.style.background = '#ef4444')}
                aria-label="Decline call"
              >
                <PhoneOff style={{ width: '28px', height: '28px', color: 'white' }} />
              </button>
              <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)', fontWeight: 500 }}>Decline</span>
            </div>

            {/* Answer */}
            <div className="flex flex-col items-center gap-2">
              <button
                onClick={() => setAnswered(true)}
                style={{
                  width: '70px', height: '70px', borderRadius: '50%',
                  background: '#22c55e',
                  border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 4px 20px rgba(34,197,94,0.4)',
                  transition: 'transform 100ms ease, background 150ms ease',
                  animation: 'map-pulse 1.5s ease-in-out infinite',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = '#16a34a')}
                onMouseLeave={e => (e.currentTarget.style.background = '#22c55e')}
                aria-label="Answer call"
              >
                <Phone style={{ width: '28px', height: '28px', color: 'white' }} />
              </button>
              <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)', fontWeight: 500 }}>Answer</span>
            </div>
          </>
        ) : (
          /* End call */
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => setFakeCall(false)}
              style={{
                width: '70px', height: '70px', borderRadius: '50%',
                background: '#ef4444',
                border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 20px rgba(239,68,68,0.4)',
                transition: 'transform 100ms ease',
              }}
              aria-label="End call"
            >
              <PhoneOff style={{ width: '28px', height: '28px', color: 'white', transform: 'rotate(135deg)' }} />
            </button>
            <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)', fontWeight: 500 }}>End Call</span>
          </div>
        )}
      </div>
    </div>
  );
}

function CallControl({ icon, label, active, onClick }: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        onClick={onClick}
        style={{
          width: '56px', height: '56px', borderRadius: '50%',
          background: active ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.12)',
          border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: active ? '#0f172a' : 'white',
          transition: 'background 150ms ease',
        }}
        aria-label={label}
        aria-pressed={active}
      >
        {icon}
      </button>
      <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', fontWeight: 500 }}>{label}</span>
    </div>
  );
}
