'use client';

import { create } from 'zustand';
import { api } from '@/lib/api';
import type { WishlistItem } from '@/lib/types';

interface WishlistState {
  items: WishlistItem[];
  loading: boolean;
  refresh: () => Promise<void>;
  add: (productId: string) => Promise<void>;
  remove: (productId: string) => Promise<void>;
  has: (productId: string) => boolean;
  reset: () => void;
}

export const useWishlist = create<WishlistState>((set, get) => ({
  items: [],
  loading: false,

  refresh: async () => {
    set({ loading: true });
    try {
      const data = await api.get<{ wishlist: WishlistItem[] }>('/wishlist');
      set({ items: data.wishlist });
    } catch {
      set({ items: [] });
    } finally {
      set({ loading: false });
    }
  },

  add: async (productId) => {
    const data = await api.post<{ wishlist: WishlistItem[] }>('/wishlist', { product_id: productId });
    set({ items: data.wishlist });
  },

  remove: async (productId) => {
    const data = await api.del<{ wishlist: WishlistItem[] }>(`/wishlist/${productId}`);
    set({ items: data.wishlist });
  },

  has: (productId) => get().items.some((i) => i.product_id === productId),

  reset: () => set({ items: [] }),
}));
