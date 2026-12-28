'use client';

import { create } from 'zustand';
import { api } from '@/lib/api';
import type { Cart } from '@/lib/types';

interface CartState {
  cart: Cart | null;
  loading: boolean;
  refresh: () => Promise<void>;
  add: (productId: string, quantity?: number) => Promise<void>;
  update: (itemId: string, quantity: number) => Promise<void>;
  remove: (itemId: string) => Promise<void>;
  clear: () => Promise<void>;
  reset: () => void;
}

export const useCart = create<CartState>((set) => ({
  cart: null,
  loading: false,

  refresh: async () => {
    set({ loading: true });
    try {
      const data = await api.get<{ cart: Cart }>('/cart');
      set({ cart: data.cart });
    } catch {
      set({ cart: null });
    } finally {
      set({ loading: false });
    }
  },

  add: async (productId, quantity = 1) => {
    const data = await api.post<{ cart: Cart }>('/cart/items', {
      product_id: productId,
      quantity,
    });
    set({ cart: data.cart });
  },

  update: async (itemId, quantity) => {
    const data = await api.patch<{ cart: Cart }>(`/cart/items/${itemId}`, { quantity });
    set({ cart: data.cart });
  },

  remove: async (itemId) => {
    const data = await api.del<{ cart: Cart }>(`/cart/items/${itemId}`);
    set({ cart: data.cart });
  },

  clear: async () => {
    const data = await api.del<{ cart: Cart }>('/cart');
    set({ cart: data.cart });
  },

  reset: () => set({ cart: null }),
}));
