/**
 * OfflineBanner
 *
 * Uses design tokens instead of ad-hoc Tailwind color classes.
 * No backdrop blur — consistent with the no-glass-card rule.
 */

import { useState, useEffect } from 'react';
import { WifiOff } from 'lucide-react';

export default function OfflineBanner() {
  const [offline, setOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const goOnline = () => setOffline(false);
    const goOffline = () => setOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 px-4 py-2 flex-shrink-0"
      style={{
        background: 'var(--color-warning-surface)',
        borderBottom: '1px solid var(--color-warning-border)',
        fontSize: 'var(--text-xs-size)',
        color: 'var(--color-warning-text)',
        fontWeight: 500,
      }}
    >
      <WifiOff
        style={{ width: '14px', height: '14px', flexShrink: 0 }}
        strokeWidth={2}
        aria-hidden
      />
      <span>You're offline — SOS alerts will be queued and sent when reconnected</span>
    </div>
  );
}
