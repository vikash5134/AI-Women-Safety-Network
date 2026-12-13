/**
 * Design tokens — single source of truth for the entire UI.
 * All colors, spacing, and animation values live here.
 */

export const colors = {
  // Brand (violet/purple)
  brand: {
    50:  'rgb(245 243 255)',
    100: 'rgb(237 233 254)',
    200: 'rgb(221 214 254)',
    400: 'rgb(167 139 250)',
    500: 'rgb(139 92 246)',
    600: 'rgb(124 58 237)',
    700: 'rgb(109 40 217)',
    900: 'rgb(46 16 101)',
  },
  // Danger (red)
  danger: {
    400: 'rgb(248 113 113)',
    500: 'rgb(239 68 68)',
    600: 'rgb(220 38 38)',
    700: 'rgb(185 28 28)',
  },
  // Safe (emerald)
  safe: {
    400: 'rgb(52 211 153)',
    500: 'rgb(16 185 129)',
    600: 'rgb(5 150 105)',
  },
  // Warning (amber)
  warn: {
    400: 'rgb(251 191 36)',
    500: 'rgb(245 158 11)',
  },
  // Glass surfaces
  glass: {
    white5:  'rgba(255,255,255,0.05)',
    white10: 'rgba(255,255,255,0.10)',
    white15: 'rgba(255,255,255,0.15)',
    white20: 'rgba(255,255,255,0.20)',
    dark10:  'rgba(0,0,0,0.10)',
    dark20:  'rgba(0,0,0,0.20)',
    dark40:  'rgba(0,0,0,0.40)',
  },
} as const;

export const gradients = {
  brand:    'linear-gradient(135deg, #7c3aed 0%, #a855f7 50%, #ec4899 100%)',
  danger:   'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)',
  safe:     'linear-gradient(135deg, #059669 0%, #10b981 100%)',
  midnight: 'linear-gradient(180deg, #0f0a1e 0%, #1a0533 50%, #0d0d1f 100%)',
  card:     'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%)',
  sosRing:  'conic-gradient(from 0deg, #dc2626, #ef4444, #f97316, #ef4444, #dc2626)',
} as const;

export const blur = {
  sm:  'blur(8px)',
  md:  'blur(16px)',
  lg:  'blur(32px)',
  xl:  'blur(48px)',
} as const;

export const radius = {
  sm:   '8px',
  md:   '12px',
  lg:   '16px',
  xl:   '20px',
  '2xl':'24px',
  full: '9999px',
} as const;

export const shadow = {
  glow:        '0 0 40px rgba(139,92,246,0.3)',
  glowDanger:  '0 0 60px rgba(239,68,68,0.5)',
  glowSafe:    '0 0 40px rgba(16,185,129,0.3)',
  card:        '0 8px 32px rgba(0,0,0,0.4)',
  float:       '0 20px 60px rgba(0,0,0,0.5)',
} as const;
