import { create } from 'zustand';

import type { User } from '@billow/types';

import * as authService from '@/lib/auth-service';

type AuthState = {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  loadUser: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  loadUser: async () => {
    try {
      set({ isLoading: true });

      // First try to get stored user without server call (for faster UI)
      const storedUser = await authService.getStoredUser();
      if (storedUser) {
        set({ user: storedUser, isAuthenticated: true, isLoading: false });
      }

      // Then verify session with server
      const sessionData = await authService.getSession();
      if (sessionData) {
        set({
          user: sessionData.user,
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    } catch (error) {
      console.error('Failed to load user:', error);
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  signIn: async (email: string, password: string) => {
    const { user } = await authService.signIn(email, password);
    set({ user, isAuthenticated: true });
  },

  signUp: async (name: string, email: string, password: string) => {
    const { user } = await authService.signUp(name, email, password);
    set({ user, isAuthenticated: true });
  },

  signOut: async () => {
    await authService.signOut();
    set({ user: null, isAuthenticated: false });
  },
}));
