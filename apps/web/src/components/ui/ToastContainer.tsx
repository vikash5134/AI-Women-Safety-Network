/**
 * ToastContainer
 *
 * Uses design tokens (CSS variables) throughout — no ad-hoc Tailwind color
 * classes (emerald-*, red-*, amber-*, violet-*). No backdrop-blur (no glass).
 * Positioned top-right, auto-dismiss after 4 seconds.
 */

import { useEffect } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useToast, removeToast, type Toast } from '../../hooks/useToast';

const iconMap = {
  success: CheckCircle,
  error:   XCircle,
  warning: AlertTriangle,
  info:    Info,
};

const tokenMap = {
  success: {
    bg:     'var(--color-success-surface)',
    border: 'var(--color-success-border)',
    icon:   'var(--color-success-text)',
    text:   'var(--color-text-primary)',
  },
  error: {
    bg:     'var(--color-danger-surface)',
    border: 'var(--color-danger-border)',
    icon:   'var(--color-danger-text)',
    text:   'var(--color-text-primary)',
  },
  warning: {
    bg:     'var(--color-warning-surface)',
    border: 'var(--color-warning-border)',
    icon:   'var(--color-warning-text)',
    text:   'var(--color-text-primary)',
  },
  info: {
    bg:     'var(--color-accent-surface)',
    border: 'var(--color-accent-border)',
    icon:   'var(--color-text-link)',
    text:   'var(--color-text-primary)',
  },
};

function ToastItem({ toast }: { toast: Toast }) {
  const tokens = tokenMap[toast.type];
  const Icon = iconMap[toast.type];

  // Auto-dismiss
  useEffect(() => {
    const t = setTimeout(() => removeToast(toast.id), 4000);
    return () => clearTimeout(t);
  }, [toast.id]);

  return (
    <div
      role="alert"
      className="flex items-start gap-3 p-3 rounded-[10px] animate-slide-up max-w-sm w-full"
      style={{
        background: tokens.bg,
        border: `1px solid ${tokens.border}`,
        boxShadow: 'var(--shadow-overlay)',
      }}
    >
      <Icon
        style={{ width: '16px', height: '16px', color: tokens.icon, flexShrink: 0, marginTop: '1px' }}
        strokeWidth={2}
        aria-hidden
      />
      <p
        className="flex-1 leading-snug"
        style={{ fontSize: 'var(--text-sm-size)', color: tokens.text }}
      >
        {toast.message}
      </p>
      <button
        onClick={() => removeToast(toast.id)}
        style={{
          flexShrink: 0,
          color: 'var(--color-text-tertiary)',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: '2px',
          display: 'flex',
          alignItems: 'center',
          transition: 'color var(--motion-micro) var(--ease-std)',
        }}
        onMouseEnter={e => ((e.currentTarget as HTMLButtonElement).style.color = 'var(--color-text-primary)')}
        onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.color = 'var(--color-text-tertiary)')}
        aria-label="Dismiss notification"
      >
        <X style={{ width: '14px', height: '14px' }} aria-hidden />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const { toasts } = useToast();
  if (!toasts.length) return null;

  return (
    <div
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[200] flex flex-col gap-2 items-center"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map(t => <ToastItem key={t.id} toast={t} />)}
    </div>
  );
}
