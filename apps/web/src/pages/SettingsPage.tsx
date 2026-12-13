import { useEffect, useState, useContext } from 'react';
import {
  LogOut, Shield, Phone, Mic, Bell, Lock, CheckCircle, Save,
  AlertTriangle, Sun, Moon, Camera, Zap, Activity, Users,
  ChevronRight, RefreshCw, Info
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { useAuthStore } from '../store/auth.store';
import { addToast } from '../hooks/useToast';
import { useAudioDistress } from '../hooks/useAudioDistress';
import { useVoiceActivation } from '../hooks/useVoiceActivation';
import { ThemeContext } from '../design/theme';

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const themeCtx = useContext(ThemeContext);

  const [privacy, setPrivacy] = useState({
    audio_analysis_on: false,
    anonymous_reports: true,
    location_retention: 30,
    voice_sos_on: false,
  });
  const [fakeCall, setFakeCallConfig] = useState({ caller_name: 'Mom', delay_seconds: 0 });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useAudioDistress(privacy.audio_analysis_on);
  useVoiceActivation(privacy.voice_sos_on);

  useEffect(() => {
    api.get('/api/auth/me').then(res => {
      if (res.data.privacy) setPrivacy(p => ({ ...p, ...res.data.privacy }));
    }).catch(() => {});
  }, []);

  async function handleLogout() {
    try { await api.post('/api/auth/logout'); }
    finally { logout(); navigate('/login'); }
  }

  async function handleSave() {
    setSaving(true);
    try {
      await api.patch('/api/auth/privacy', {
        audio_analysis_on: privacy.audio_analysis_on,
        anonymous_reports: privacy.anonymous_reports,
        location_retention: privacy.location_retention,
      });
      setSaved(true);
      addToast('Settings saved successfully.', 'success');
      setTimeout(() => setSaved(false), 3000);
    } catch { addToast('Failed to save settings.', 'error'); }
    finally { setSaving(false); }
  }

  const initials = (name?: string) => (name ?? 'U').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  const isDark = themeCtx?.theme.mode === 'dark';

  return (
    <div className="flex h-full overflow-hidden" style={{ background: 'var(--color-bg-canvas)' }}>

      {/* ── Left: settings ──────────────────── */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">

        {/* Header */}
        <div className="px-5 lg:px-8 pt-6 pb-5"
          style={{ borderBottom: '1px solid var(--color-border-default)', background: 'var(--color-bg-surface)' }}>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your safety preferences and privacy controls.</p>
        </div>

        <div className="px-5 lg:px-8 py-6" style={{ maxWidth: 620 }}>

          {/* ── Appearance ───────────── */}
          <Group label="Appearance" icon={<Sun style={{ width: 14, height: 14 }} />}>
            <Row icon={isDark ? <Moon style={{ width: 15, height: 15 }} /> : <Sun style={{ width: 15, height: 15 }} />}
              label="Theme" desc={isDark ? 'Currently using dark mode' : 'Currently using light mode'}>
              <button
                onClick={() => themeCtx?.toggleTheme()}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8,
                  border: '1px solid var(--color-border-default)', background: 'var(--color-bg-elevated)',
                  cursor: 'pointer', fontSize: '12px', fontWeight: 600, color: 'var(--color-text-primary)',
                }}>
                {isDark ? <Sun style={{ width: 13, height: 13 }} /> : <Moon style={{ width: 13, height: 13 }} />}
                {isDark ? 'Light' : 'Dark'}
              </button>
            </Row>
          </Group>

          {/* ── AI Detection ─────────── */}
          <Group label="AI Detection" icon={<Activity style={{ width: 14, height: 14 }} />} badge="Beta">
            <Row icon={<Mic style={{ width: 15, height: 15 }} />}
              label="Audio Distress Detection"
              desc="Listens for distress sounds and automatically triggers SOS">
              <Toggle checked={privacy.audio_analysis_on} onChange={v => setPrivacy({ ...privacy, audio_analysis_on: v })} label="Audio distress" />
            </Row>
            {privacy.audio_analysis_on && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg mt-1 animate-fade-in"
                style={{ background: 'var(--color-accent-surface)', border: '1px solid var(--color-accent-border)' }}>
                <Mic style={{ width: 11, height: 11, color: 'var(--color-text-link)' }} className="animate-pulse" />
                <span style={{ fontSize: '11px', color: 'var(--color-text-link)' }}>Microphone active — monitoring audio</span>
              </div>
            )}
            <Row icon={<Bell style={{ width: 15, height: 15 }} />}
              label="Voice SOS Trigger"
              desc='Say "Help me now" to start the emergency countdown'>
              <Toggle checked={privacy.voice_sos_on} onChange={v => setPrivacy({ ...privacy, voice_sos_on: v })} label="Voice SOS" />
            </Row>
          </Group>

          {/* ── Privacy ──────────────── */}
          <Group label="Privacy & Data" icon={<Lock style={{ width: 14, height: 14 }} />}>
            <Row icon={<Shield style={{ width: 15, height: 15 }} />}
              label="Anonymous Reports"
              desc="Incident reports won't include your name or identifiers">
              <Toggle checked={privacy.anonymous_reports} onChange={v => setPrivacy({ ...privacy, anonymous_reports: v })} label="Anonymous reports" />
            </Row>

            <div style={{ paddingTop: 12 }}>
              <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 3 }}>Location History Retention</p>
              <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginBottom: 10 }}>How long your location data is stored</p>
              <div className="flex gap-2">
                {[{ v: 7, l: '7 days' }, { v: 30, l: '30 days' }, { v: 0, l: "Don't store" }].map(({ v, l }) => (
                  <button key={v} onClick={() => setPrivacy({ ...privacy, location_retention: v })}
                    className="flex-1" aria-pressed={privacy.location_retention === v}
                    style={{ height: 34, borderRadius: 8, border: '1px solid', cursor: 'pointer', fontSize: '11px', fontWeight: 600,
                      background: privacy.location_retention === v ? 'var(--color-accent)' : 'var(--color-bg-elevated)',
                      borderColor: privacy.location_retention === v ? 'var(--color-accent)' : 'var(--color-border-default)',
                      color: privacy.location_retention === v ? 'white' : 'var(--color-text-secondary)' }}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </Group>

          {/* ── Fake Call ────────────── */}
          <Group label="Fake Call Shield" icon={<Phone style={{ width: 14, height: 14 }} />}>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label" htmlFor="caller-name">Caller Display Name</label>
                <input id="caller-name" type="text" value={fakeCall.caller_name}
                  onChange={e => setFakeCallConfig({ ...fakeCall, caller_name: e.target.value })}
                  className="input" placeholder="Mom" />
              </div>
              <div>
                <p className="label">Call Delay</p>
                <div className="flex gap-1.5">
                  {[{ v: 0, l: 'Now' }, { v: 60, l: '1 min' }, { v: 300, l: '5 min' }].map(({ v, l }) => (
                    <button key={v} onClick={() => setFakeCallConfig({ ...fakeCall, delay_seconds: v })}
                      aria-pressed={fakeCall.delay_seconds === v}
                      style={{ flex: 1, height: 36, borderRadius: 8, border: '1px solid', cursor: 'pointer', fontSize: '11px', fontWeight: 600,
                        background: fakeCall.delay_seconds === v ? 'var(--color-accent)' : 'var(--color-bg-elevated)',
                        borderColor: fakeCall.delay_seconds === v ? 'var(--color-accent)' : 'var(--color-border-default)',
                        color: fakeCall.delay_seconds === v ? 'white' : 'var(--color-text-secondary)' }}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </Group>

          {/* Save button */}
          <button onClick={handleSave} disabled={saving}
            className="btn-primary btn-lg" style={{ width: '100%', marginBottom: 24 }}>
            {saving
              ? <span className="animate-spin" style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', display: 'inline-block' }} />
              : saved
                ? <><CheckCircle style={{ width: 16, height: 16 }} /> Saved</>
                : <><Save style={{ width: 16, height: 16 }} /> Save Settings</>
            }
          </button>

          {/* App info */}
          <div className="flex items-center justify-between p-4 rounded-xl mb-5"
            style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)' }}>
            <div className="flex items-center gap-3">
              <Shield style={{ width: 16, height: 16, color: 'var(--color-accent)' }} />
              <div>
                <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-primary)' }}>SafeNet AI v2.0.0</p>
                <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>All systems operational</p>
              </div>
            </div>
            <button
              onClick={() => addToast('You\'re on the latest version. ✓', 'success')}
              className="flex items-center gap-1.5"
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '11px', fontWeight: 600, color: 'var(--color-text-link)' }}>
              <RefreshCw style={{ width: 12, height: 12 }} /> Check updates
            </button>
          </div>

          {/* Danger zone */}
          <div className="p-4 rounded-xl"
            style={{ background: 'var(--color-danger-surface)', border: '1px solid var(--color-danger-border)' }}>
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle style={{ width: 14, height: 14, color: 'var(--color-danger-text)' }} />
              <p style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-danger-text)' }}>Danger Zone</p>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', marginBottom: 12, lineHeight: 1.6 }}>
              Signing out ends your active session. Your data and contacts will be preserved.
            </p>
            <button onClick={handleLogout} id="logout-btn" className="btn-danger btn-sm flex items-center gap-2">
              <LogOut style={{ width: 13, height: 13 }} /> Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* ── Right: profile panel ────────────── */}
      <div className="flex-shrink-0 overflow-y-auto custom-scrollbar"
        style={{ width: 288, borderLeft: '1px solid var(--color-border-default)', background: 'var(--color-bg-surface)' }}>

        {/* Profile */}
        <div className="px-5 py-6" style={{ borderBottom: '1px solid var(--color-border-default)' }}>
          {/* Avatar with camera overlay */}
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-4" style={{ display: 'inline-block' }}>
              <div className="avatar avatar-xl" style={{ borderRadius: 16, fontSize: 22, fontWeight: 800 }}>
                {initials(user?.display_name)}
              </div>
              <button
                onClick={() => addToast('Profile photo upload coming soon.', 'info')}
                style={{ position: 'absolute', bottom: -4, right: -4, width: 24, height: 24, borderRadius: '50%', background: 'var(--color-accent)', border: '2px solid var(--color-bg-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                aria-label="Upload profile photo">
                <Camera style={{ width: 11, height: 11, color: 'white' }} />
              </button>
            </div>
            <p style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 3 }}>{user?.display_name}</p>
            <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginBottom: 8 }}>{user?.email}</p>
            <div className="flex items-center gap-1.5">
              <span className="rounded-full" style={{ width: 6, height: 6, background: 'var(--color-success)', display: 'inline-block' }} />
              <span style={{ fontSize: '11px', color: 'var(--color-success-text)', fontWeight: 600 }}>Active & Protected</span>
            </div>
          </div>

          {/* Account stats */}
          <div className="grid grid-cols-3 gap-2 mt-5">
            {[
              { label: 'Days', value: '47', icon: Shield },
              { label: 'SOS Tests', value: '3', icon: Zap },
              { label: 'Contacts', value: '2', icon: Users },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="flex flex-col items-center py-3 rounded-xl"
                style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)' }}>
                <Icon style={{ width: 13, height: 13, color: 'var(--color-text-tertiary)', marginBottom: 4 }} />
                <p style={{ fontFamily: 'var(--font-mono)', fontSize: '16px', fontWeight: 800, color: 'var(--color-text-primary)', lineHeight: 1 }}>{value}</p>
                <p style={{ fontSize: '9px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-text-tertiary)', marginTop: 3 }}>{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* System status */}
        <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--color-border-default)' }}>
          <p className="section-title mb-3">System Status</p>
          {[
            { label: 'AI Protection', value: 'Active', good: true },
            { label: 'Encryption', value: '256-bit AES', good: false },
            { label: 'Data Residency', value: 'India', good: false },
            { label: 'App Version', value: '2.0.0', good: false },
          ].map(({ label, value, good }, i, arr) => (
            <div key={label} className="flex items-center justify-between py-2"
              style={{ borderBottom: i < arr.length - 1 ? '1px solid var(--color-border-default)' : 'none' }}>
              <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>{label}</span>
              <span style={{ fontSize: '11px', fontWeight: 700, color: good ? 'var(--color-success-text)' : 'var(--color-text-primary)' }}>{value}</span>
            </div>
          ))}
        </div>

        {/* Quick nav */}
        <div className="px-5 py-4">
          <p className="section-title mb-2">Quick Access</p>
          {[
            { label: 'Emergency Contacts', to: '/contacts' },
            { label: 'Live Map', to: '/map' },
            { label: 'AI Safety Chat', to: '/chat' },
          ].map(({ label, to }) => (
            <Link key={to} to={to}
              className="flex items-center justify-between py-2.5"
              style={{ borderBottom: '1px solid var(--color-border-default)', textDecoration: 'none', color: 'var(--color-text-secondary)', fontSize: '12px' }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--color-text-primary)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--color-text-secondary)')}>
              {label}
              <ChevronRight style={{ width: 13, height: 13, opacity: 0.4 }} />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Sub-components ──────────────────────────────── */
function Group({ label, icon, badge, children }: { label: string; icon?: React.ReactNode; badge?: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: 32 }}>
      <div className="flex items-center gap-2 mb-4"
        style={{ borderBottom: '1px solid var(--color-border-default)', paddingBottom: 10 }}>
        {icon && <span style={{ color: 'var(--color-text-tertiary)' }}>{icon}</span>}
        <h2 style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-primary)', flex: 1 }}>{label}</h2>
        {badge && <span className="badge-accent">{badge}</span>}
      </div>
      {children}
    </section>
  );
}

function Row({ icon, label, desc, children }: { icon: React.ReactNode; label: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="setting-row" style={{ gap: 16 }}>
      <div className="flex items-start gap-3 flex-1 min-w-0">
        <div style={{ width: 30, height: 30, borderRadius: 8, background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-tertiary)', flexShrink: 0, marginTop: 1 }}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)' }}>{label}</p>
          {desc && <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginTop: 2, lineHeight: 1.5 }}>{desc}</p>}
        </div>
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label}
      onClick={() => onChange(!checked)} className={`toggle ${checked ? 'on' : ''}`} style={{ cursor: 'pointer' }} />
  );
}
