/**
 * Auth store with sessionStorage persistence.
 * Token stays in memory only (sessionStorage cleared on tab close).
 * User profile persisted across soft refreshes.
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface AuthUser {
  id: string;
  display_name: string;
  email?: string;
  phone?: string;
  avatar_url?: string;
}

interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  setAccessToken: (token: string) => void;
  setUser: (user: AuthUser) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      user: null,
      setAccessToken: (accessToken) => set({ accessToken }),
      setUser: (user) => set({ user }),
      logout: () => set({ accessToken: null, user: null }),
    }),
    {
      name: 'wsn-auth',
      storage: createJSONStorage(() => sessionStorage),
      // Only persist user profile, NOT the access token (security: don't persist tokens)
      partialize: (state) => ({ user: state.user }),
    }
  )
);
