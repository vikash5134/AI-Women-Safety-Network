/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'monospace'],
      },
      colors: {
        // Brand — teal (calm, trustworthy, safety-coded)
        brand: {
          50:  '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
        },
        // Danger — used ONLY for SOS, alerts, destructive actions
        danger: {
          50:  '#fef2f2',
          100: '#fee2e2',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
        },
        // Safe / success
        safe: {
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
        },
        // Warning
        warn: {
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        },
        // Neutral surfaces (used with CSS vars)
        surface: {
          50:  'rgba(255,255,255,0.04)',
          100: 'rgba(255,255,255,0.06)',
          200: 'rgba(255,255,255,0.10)',
          300: 'rgba(255,255,255,0.16)',
        },
      },
      boxShadow: {
        // Physical elevation — no glows
        'resting': '0 1px 3px rgba(0,0,0,0.12)',
        'raised':  '0 4px 12px rgba(0,0,0,0.14), 0 1px 3px rgba(0,0,0,0.08)',
        'overlay': '0 8px 24px rgba(0,0,0,0.16), 0 2px 6px rgba(0,0,0,0.08)',
        // SOS solid ring — not a glow
        'sos':     '0 0 0 4px rgba(218,54,51,0.2), 0 4px 20px rgba(0,0,0,0.3)',
        // Card subtle
        'card':    '0 2px 8px rgba(0,0,0,0.12)',
      },
      borderRadius: {
        '3xl': '24px',
        '4xl': '32px',
      },
      animation: {
        // Entry
        'fade-in':       'fade-in 0.25s ease forwards',
        'slide-up':      'slide-up 0.25s cubic-bezier(0.4,0,0.2,1) forwards',
        'slide-down':    'slide-down 0.25s ease forwards',
        // Loading
        'shimmer':       'shimmer 1.4s linear infinite',
        // SOS — functional, communicates live/ready state
        'sos-ring-1':    'sos-ring-1 2s ease-out infinite',
        'sos-ring-2':    'sos-ring-2 2s ease-out 0.6s infinite',
        // SOS activated — spring confirm
        'sos-confirm':   'sos-confirm 0.25s cubic-bezier(0.34,1.56,0.64,1)',
        // Navigation active indicator
        'bounce-in':     'bounce-in 0.2s cubic-bezier(0.34,1.56,0.64,1) forwards',
      },
      spacing: {
        'safe-bottom': 'env(safe-area-inset-bottom)',
      },
    },
  },
  plugins: [],
};
