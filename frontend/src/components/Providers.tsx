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
  const resetCart = useCart((s) => s.reset);
  const refreshWishlist = useWishlist((s) => s.refresh);
  const resetWishlist = useWishlist((s) => s.reset);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (user) {
      refreshCart();
      refreshWishlist();
    } else {
      resetCart();
      resetWishlist();
    }
  }, [user, refreshCart, refreshWishlist, resetCart, resetWishlist]);

  return <>{children}</>;
}
