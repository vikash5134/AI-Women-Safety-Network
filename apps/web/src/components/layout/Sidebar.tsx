/**
 * Sidebar — Professional desktop navigation
 * Live status indicator, SOS badge, keyboard hints
 */
import { NavLink, Link } from 'react-router-dom';
import {
  Home, Map, MessageCircle, Users, Settings,
  AlertTriangle, LogOut, Shield, ChevronRight,
  Activity
} from 'lucide-react';
import { useAuthStore } from '../../store/auth.store';
import { useSosStore } from '../../store/sos.store';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/api';

const NAV_ITEMS = [
  { to: '/',         icon: Home,          label: 'Dashboard', hint: 'G H' },
  { to: '/map',      icon: Map,           label: 'Live Map',  hint: 'G M' },
  { to: '/chat',     icon: MessageCircle, label: 'AI Chat',   hint: 'G C' },
  { to: '/contacts', icon: Users,         label: 'Contacts',  hint: 'G N' },
  { to: '/settings', icon: Settings,      label: 'Settings',  hint: 'G S' },
] as const;

function initials(name?: string) {
  return (name ?? 'U').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function Sidebar() {
  const user = useAuthStore(s => s.user);
  const { logout } = useAuthStore();
  const { startCountdown, phase } = useSosStore();
  const navigate = useNavigate();
  const sosActive = phase === 'active';

  async function handleLogout() {
    try { await api.post('/api/auth/logout'); }
    finally { logout(); navigate('/login'); }
  }

  return (
    <aside className="sidebar flex-shrink-0" aria-label="Main navigation">

      {/* ── Brand ───────────────────── */}
      <div className="px-4 py-4" style={{ borderBottom: '1px solid var(--color-border-default)' }}>
        <Link to="/" className="flex items-center gap-3" style={{ textDecoration: 'none' }}>
          <div style={{
            width: 36, height: 36,
            background: 'linear-gradient(135deg, #0F766E 0%, #0D9488 100%)',
            borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0, boxShadow: '0 2px 10px rgba(15,118,110,0.35)',
          }}>
            <Shield className="text-white" style={{ width: 18, height: 18 }} strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <p style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-text-primary)', lineHeight: 1, letterSpacing: '-0.02em' }}>
              SafeNet AI
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="rounded-full animate-pulse" style={{ width: 5, height: 5, background: 'var(--color-success)', display: 'inline-block' }} />
              <p style={{ fontSize: '10px', color: 'var(--color-success-text)', fontWeight: 600 }}>System Active</p>
            </div>
          </div>
        </Link>
      </div>

      {/* ── Nav ─────────────────────── */}
      <nav className="flex-1 overflow-y-auto py-3 px-2" aria-label="Primary navigation">
        <p style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--color-text-tertiary)', padding: '0 10px', marginBottom: 6 }}>
          Menu
        </p>

        <div className="flex flex-col gap-0.5">
          {NAV_ITEMS.map(({ to, icon: Icon, label, hint }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}
              aria-label={label}
            >
              {({ isActive }) => (
                <>
                  <span style={{
                    width: 28, height: 28, borderRadius: 7, flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: isActive ? 'var(--color-accent-surface)' : 'transparent',
                    transition: 'background 150ms ease',
                  }}>
                    <Icon style={{ width: 15, height: 15, color: isActive ? 'var(--color-accent)' : 'currentColor' }}
                      strokeWidth={isActive ? 2.5 : 1.75} aria-hidden />
                  </span>
                  <span style={{ flex: 1 }}>{label}</span>
                  {isActive
                    ? <ChevronRight style={{ width: 11, height: 11, color: 'var(--color-accent)', opacity: 0.5 }} />
                    : <span className="kbd hidden group-hover:flex">{hint}</span>
                  }
                </>
              )}
            </NavLink>
          ))}
        </div>

        {/* ── Emergency ───────────────── */}
        <div className="mt-5 pt-4" style={{ borderTop: '1px solid var(--color-border-default)' }}>
          <p style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--color-text-tertiary)', padding: '0 10px', marginBottom: 6 }}>
            Emergency
          </p>
          <button
            onClick={() => startCountdown()}
            id="sidebar-sos-btn"
            className="w-full flex items-center gap-3 rounded-xl active:scale-[0.98] relative"
            style={{
              padding: '10px 12px',
              background: sosActive ? 'rgba(220,38,38,0.2)' : 'var(--color-danger-surface)',
              border: `1px solid ${sosActive ? 'rgba(220,38,38,0.5)' : 'var(--color-danger-border)'}`,
              cursor: 'pointer',
              transition: 'background 150ms ease',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(220,38,38,0.2)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = sosActive ? 'rgba(220,38,38,0.2)' : 'var(--color-danger-surface)'; }}
            aria-label="Start SOS emergency countdown"
          >
            <div style={{
              width: 30, height: 30, borderRadius: 8,
              background: 'var(--color-danger)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              boxShadow: sosActive ? '0 0 12px rgba(220,38,38,0.5)' : 'none',
            }}>
              <AlertTriangle style={{ width: 15, height: 15, color: 'white' }} strokeWidth={2.5} />
            </div>
            <div className="flex-1 text-left min-w-0">
              <p style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-danger-text)', lineHeight: 1 }}>SOS Alert</p>
              <p style={{ fontSize: '10px', color: 'rgba(248,113,113,0.6)', marginTop: 3, lineHeight: 1 }}>
                {sosActive ? 'ACTIVE — contacts notified' : '5-second countdown'}
              </p>
            </div>
            {/* Active badge */}
            {sosActive ? (
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-danger)', display: 'inline-block', flexShrink: 0, animation: 'sos-breathe 1s ease-in-out infinite' }} />
            ) : (
              <span className="rounded-full animate-pulse flex-shrink-0"
                style={{ width: 7, height: 7, background: 'var(--color-danger)', display: 'inline-block' }} />
            )}
          </button>
        </div>
      </nav>

      {/* ── User profile ────────────── */}
      <div className="px-2 pb-3 pt-2" style={{ borderTop: '1px solid var(--color-border-default)' }}>
        <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl"
          style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)' }}>
          <div className="relative">
            <div className="avatar avatar-sm" style={{ borderRadius: 7, fontWeight: 700 }}>
              {initials(user?.display_name)}
            </div>
            <span style={{
              position: 'absolute', bottom: -2, right: -2,
              width: 8, height: 8, borderRadius: '50%',
              background: 'var(--color-success)',
              border: '1.5px solid var(--color-bg-elevated)',
              display: 'block',
            }} />
          </div>
          <div className="flex-1 min-w-0">
            <p style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-primary)', lineHeight: 1 }} className="truncate">
              {user?.display_name ?? 'User'}
            </p>
            <p style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', marginTop: 2 }} className="truncate">
              {user?.email ?? ''}
            </p>
          </div>
          <button onClick={handleLogout} className="btn-icon" style={{ width: 26, height: 26, borderRadius: 7 }}
            aria-label="Sign out" title="Sign out">
            <LogOut style={{ width: 12, height: 12 }} aria-hidden />
          </button>
        </div>
      </div>
    </aside>
  );
}
