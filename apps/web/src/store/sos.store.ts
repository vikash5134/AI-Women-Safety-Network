import { create } from 'zustand';

type SosPhase = 'idle' | 'countdown' | 'active';

interface SosState {
  phase: SosPhase;
  sosId: string | null;
  trackingUrl: string | null;
  countdown: number;
  fakeCallActive: boolean;
  startCountdown: () => void;
  cancelCountdown: () => void;
  activateSos: (sosId: string, trackingUrl: string) => void;
  resolveSos: () => void;
  setFakeCall: (active: boolean) => void;
}

export const useSosStore = create<SosState>((set) => ({
  phase: 'idle',
  sosId: null,
  trackingUrl: null,
  countdown: 5,
  fakeCallActive: false,
  startCountdown: () => set({ phase: 'countdown', countdown: 5 }),
  cancelCountdown: () => set({ phase: 'idle', countdown: 5 }),
  activateSos: (sosId, trackingUrl) => set({ phase: 'active', sosId, trackingUrl, countdown: 5 }),
  resolveSos: () => set({ phase: 'idle', sosId: null, trackingUrl: null, countdown: 5 }),
  setFakeCall: (active) => set({ fakeCallActive: active }),
}));
