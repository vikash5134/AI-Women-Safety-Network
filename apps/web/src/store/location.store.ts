import { create } from 'zustand';
import api from '../lib/api';

interface LocationShareSession {
  shareId: string;
  shareToken: string;
  expiresAt: string;
  destinationLabel?: string;
  polyline?: Array<[number, number]>;
}

interface LocationState {
  activeSession: LocationShareSession | null;
  pingIntervalId: number | null;
  startSession: (session: LocationShareSession) => void;
  endSession: () => Promise<void>;
  initializeSessionFromStorage: () => void;
}

export const useLocationStore = create<LocationState>((set, get) => ({
  activeSession: null,
  pingIntervalId: null,

  startSession: (session) => {
    // Clear any existing ping interval
    const existingInterval = get().pingIntervalId;
    if (existingInterval) {
      clearInterval(existingInterval);
    }

    localStorage.setItem('wsn_location_session', JSON.stringify(session));

    // Setup client-side GPS pinging every 15 seconds
    const interval = setInterval(() => {
      if (!navigator.geolocation) return;

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            await api.post('/api/location/ping', {
              share_id: session.shareId,
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy_m: pos.coords.accuracy,
            });
          } catch (err: any) {
            console.error('Failed to ping location:', err.message);
            if (err.response?.status === 400 && err.response?.data?.error?.includes('expired')) {
              // Automatically end if expired
              get().endSession();
            }
          }
        },
        (err) => console.warn('Geolocation error:', err),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }, 15000) as any;

    set({ activeSession: session, pingIntervalId: interval });
  },

  endSession: async () => {
    const session = get().activeSession;
    const interval = get().pingIntervalId;

    if (interval) {
      clearInterval(interval);
    }

    if (session) {
      try {
        await api.delete(`/api/location/share/${session.shareId}`);
      } catch (err) {
        console.error('Failed to end location share on API:', err);
      }
    }

    localStorage.removeItem('wsn_location_session');
    set({ activeSession: null, pingIntervalId: null });
  },

  initializeSessionFromStorage: () => {
    const stored = localStorage.getItem('wsn_location_session');
    if (stored) {
      try {
        const session = JSON.parse(stored);
        if (new Date() < new Date(session.expiresAt)) {
          get().startSession(session);
        } else {
          localStorage.removeItem('wsn_location_session');
        }
      } catch {
        localStorage.removeItem('wsn_location_session');
      }
    }
  },
}));
