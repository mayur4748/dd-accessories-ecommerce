'use client';

import { create } from 'zustand';
import { api, setAccessToken } from '@/lib/api';
import type { User } from '@/lib/types';

interface AuthState {
  user: User | null;
  loading: boolean;
  initialized: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { name: string; email: string; password: string; phone?: string }) => Promise<User>;
  logout: () => Promise<void>;
  loadMe: () => Promise<void>;
  init: () => Promise<void>;
}

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  loading: false,
  initialized: false,

  login: async (email, password) => {
    const data = await api.post<{ user: User; accessToken: string }>(
      '/auth/login',
      { email, password },
      { auth: false }
    );
    setAccessToken(data.accessToken);
    set({ user: data.user });
    return data.user;
  },

  register: async (payload) => {
    const data = await api.post<{ user: User; accessToken: string }>('/auth/register', payload, {
      auth: false,
    });
    setAccessToken(data.accessToken);
    set({ user: data.user });
    return data.user;
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* ignore */
    }
    setAccessToken(null);
    set({ user: null });
  },

  loadMe: async () => {
    try {
      const data = await api.get<{ user: User }>('/auth/me');
      set({ user: data.user });
    } catch {
      set({ user: null });
    }
  },

  // On app start: if an access token exists, hydrate the user. Otherwise try a
  // silent refresh using the httpOnly refresh cookie.
  init: async () => {
    if (get().initialized) return;
    set({ loading: true });
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('dd_access_token') : null;
      if (token) {
        await get().loadMe();
      } else {
        try {
          const data = await api.post<{ user: User; accessToken: string }>(
            '/auth/refresh',
            undefined,
            { auth: false }
          );
          setAccessToken(data.accessToken);
          set({ user: data.user });
        } catch {
          /* not logged in */
        }
      }
    } finally {
      set({ loading: false, initialized: true });
    }
  },
}));
