/**
 * Toast notification system — replaces inline alert() calls.
 */
import { useState, useCallback } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

let toastCounter = 0;
const listeners = new Set<(toasts: Toast[]) => void>();
let toastsState: Toast[] = [];

function notify(listeners: Set<(toasts: Toast[]) => void>, toasts: Toast[]) {
  listeners.forEach(fn => fn(toasts));
}

export function addToast(message: string, type: ToastType = 'info', duration = 4000) {
  const id = `toast-${Date.now()}-${toastCounter++}`;
  const toast: Toast = { id, message, type, duration };
  toastsState = [...toastsState, toast];
  notify(listeners, toastsState);

  if (duration > 0) {
    setTimeout(() => removeToast(id), duration);
  }
}

export function removeToast(id: string) {
  toastsState = toastsState.filter(t => t.id !== id);
  notify(listeners, toastsState);
}

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>(toastsState);

  useState(() => {
    listeners.add(setToasts);
    return () => { listeners.delete(setToasts); };
  });

  const toast = useCallback((message: string, type: ToastType = 'info', duration?: number) => {
    addToast(message, type, duration);
  }, []);

  const dismiss = useCallback((id: string) => {
    removeToast(id);
  }, []);

  return { toasts, toast, dismiss };
}
