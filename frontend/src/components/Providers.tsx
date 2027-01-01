'use client';

import { useEffect } from 'react';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { useWishlist } from '@/store/wishlist';

// Bootstraps auth on load and hydrates cart/wishlist once a user is present.
export function Providers({ children }: { children: React.ReactNode }) {
  const init = useAuth((s) => s.init);
  const user = useAuth((s) => s.user);
  const refreshCart = useCart((s) => s.refresh);
  const mergeGuestCart = useCart((s) => s.mergeGuest);
  const refreshWishlist = useWishlist((s) => s.refresh);
  const resetWishlist = useWishlist((s) => s.reset);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (user) {
      // Merge any guest cart into the server cart, then load it.
      mergeGuestCart();
      refreshWishlist();
    } else {
      // Guest: load the cart from localStorage (keeps items across navigation).
      refreshCart();
      resetWishlist();
    }
  }, [user, refreshCart, mergeGuestCart, refreshWishlist, resetWishlist]);

  return <>{children}</>;
}
