'use client';

import { create } from 'zustand';
import { api } from '@/lib/api';
import { useAuth } from '@/store/auth';
import type { Cart } from '@/lib/types';

// Minimal product info captured when a guest adds an item, so the cart can be
// rendered from localStorage without a network call.
export interface CartSnapshot {
  name: string;
  slug: string;
  unit_price: number;
  image?: string | null;
  stock: number;
}

interface GuestItem extends CartSnapshot {
  product_id: string;
  quantity: number;
}

const GUEST_KEY = 'dd_guest_cart';
const isAuthed = () => Boolean(useAuth.getState().user);

function loadGuest(): GuestItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(GUEST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveGuest(items: GuestItem[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify(items));
  } catch {
    /* ignore quota / private-mode errors */
  }
}

// Build a server-shaped Cart from the local guest items so the UI is identical.
function buildGuestCart(items: GuestItem[]): Cart {
  const cartItems = items.map((g) => ({
    id: g.product_id, // guests key items by product id
    product_id: g.product_id,
    name: g.name,
    slug: g.slug,
    quantity: g.quantity,
    unit_price: g.unit_price,
    line_total: Number((g.unit_price * g.quantity).toFixed(2)),
    image: g.image ?? null,
    stock: g.stock,
  }));
  return {
    id: 'guest',
    items: cartItems,
    summary: {
      itemCount: cartItems.reduce((s, i) => s + i.quantity, 0),
      subtotal: cartItems.reduce((s, i) => s + i.line_total, 0),
      currency: 'INR',
    },
  };
}

interface CartState {
  cart: Cart | null;
  loading: boolean;
  refresh: () => Promise<void>;
  add: (productId: string, quantity?: number, snapshot?: CartSnapshot) => Promise<void>;
  update: (itemId: string, quantity: number) => Promise<void>;
  remove: (itemId: string) => Promise<void>;
  clear: () => Promise<void>;
  mergeGuest: () => Promise<void>;
  reset: () => void;
}

export const useCart = create<CartState>((set, get) => ({
  cart: null,
  loading: false,

  refresh: async () => {
    if (!isAuthed()) {
      // Guest: render from localStorage, no server call (would 401).
      set({ cart: buildGuestCart(loadGuest()), loading: false });
      return;
    }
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

  add: async (productId, quantity = 1, snapshot) => {
    if (isAuthed()) {
      const data = await api.post<{ cart: Cart }>('/cart/items', { product_id: productId, quantity });
      set({ cart: data.cart });
      return;
    }
    // Guest cart (localStorage).
    const items = loadGuest();
    const existing = items.find((i) => i.product_id === productId);
    if (existing) {
      const cap = existing.stock || 99;
      existing.quantity = Math.min(cap, existing.quantity + quantity);
    } else if (snapshot) {
      items.push({
        product_id: productId,
        quantity: Math.min(snapshot.stock || 99, quantity),
        ...snapshot,
      });
    } else {
      return; // nothing to store without product info
    }
    saveGuest(items);
    set({ cart: buildGuestCart(items) });
  },

  update: async (itemId, quantity) => {
    if (isAuthed()) {
      const data = await api.patch<{ cart: Cart }>(`/cart/items/${itemId}`, { quantity });
      set({ cart: data.cart });
      return;
    }
    const items = loadGuest()
      .map((i) => (i.product_id === itemId ? { ...i, quantity } : i))
      .filter((i) => i.quantity > 0);
    saveGuest(items);
    set({ cart: buildGuestCart(items) });
  },

  remove: async (itemId) => {
    if (isAuthed()) {
      const data = await api.del<{ cart: Cart }>(`/cart/items/${itemId}`);
      set({ cart: data.cart });
      return;
    }
    const items = loadGuest().filter((i) => i.product_id !== itemId);
    saveGuest(items);
    set({ cart: buildGuestCart(items) });
  },

  clear: async () => {
    if (isAuthed()) {
      const data = await api.del<{ cart: Cart }>('/cart');
      set({ cart: data.cart });
      return;
    }
    saveGuest([]);
    set({ cart: buildGuestCart([]) });
  },

  // Called after login: push any guest items into the server cart, then clear
  // the local copy so nothing is lost or duplicated.
  mergeGuest: async () => {
    if (!isAuthed()) return;
    const items = loadGuest();
    if (items.length) {
      for (const it of items) {
        try {
          await api.post('/cart/items', { product_id: it.product_id, quantity: it.quantity });
        } catch {
          /* skip items that can't be added (e.g. out of stock) */
        }
      }
      saveGuest([]);
    }
    await get().refresh();
  },

  reset: () => set({ cart: null }),
}));
