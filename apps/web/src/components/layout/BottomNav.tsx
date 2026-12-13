/**
 * BottomNav — Professional mobile/tablet navigation
 * Floating glass pill with smooth active indicators
 */
import { NavLink } from 'react-router-dom';
import { Home, Map, MessageCircle, Users, Settings } from 'lucide-react';

const navItems = [
  { to: '/',         icon: Home,          label: 'Home'     },
  { to: '/map',      icon: Map,           label: 'Map'      },
  { to: '/chat',     icon: MessageCircle, label: 'Chat'     },
  { to: '/contacts', icon: Users,         label: 'Contacts' },
  { to: '/settings', icon: Settings,      label: 'Settings' },
];

export default function BottomNav() {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 px-4 pb-safe"
      style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
      aria-label="Main navigation"
    >
      <div
        className="flex items-center justify-around max-w-md mx-auto px-2 py-2 rounded-[28px]"
        style={{
          background: 'rgba(22,27,34,0.96)',
          border: '1px solid rgba(240,246,255,0.1)',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 8px 40px rgba(0,0,0,0.6), 0 1px 0 rgba(255,255,255,0.04) inset',
        }}
      >
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            aria-label={label}
            style={{ textDecoration: 'none', flex: 1 }}
          >
            {({ isActive }) => (
              <div
                className="flex flex-col items-center gap-0.5 py-1.5 relative"
                style={{ minWidth: '48px' }}
              >
                {/* Active top dot */}
                {isActive && (
                  <span
                    className="absolute -top-0.5 left-1/2 -translate-x-1/2 rounded-full animate-bounce-in"
                    style={{ width: '5px', height: '5px', background: 'var(--color-accent)', display: 'block' }}
                    aria-hidden
                  />
                )}

                {/* Icon chip */}
                <span
                  className="flex items-center justify-center rounded-2xl transition-all duration-150"
                  style={{
                    width: '38px', height: '38px',
                    background: isActive ? 'var(--color-accent-surface)' : 'transparent',
                    border: isActive ? '1px solid var(--color-accent-border)' : '1px solid transparent',
                  }}
                >
                  <Icon
                    style={{
                      width: '18px', height: '18px',
                      color: isActive ? 'var(--color-accent)' : 'var(--color-text-tertiary)',
                      transition: 'color 150ms ease',
                    }}
                    strokeWidth={isActive ? 2.5 : 1.75}
                    aria-hidden
                  />
                </span>

                {/* Label */}
                <span style={{
                  fontSize: '10px', fontWeight: isActive ? 700 : 500,
                  letterSpacing: '0.02em',
                  color: isActive ? 'var(--color-accent)' : 'var(--color-text-tertiary)',
                  transition: 'color 150ms ease',
                }}>
                  {label}
                </span>
              </div>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
