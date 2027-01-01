'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Product } from '@/lib/types';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { useWishlist } from '@/store/wishlist';

export function ProductDetailActions({ product }: { product: Product }) {
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const addToCart = useCart((s) => s.add);
  const wishlistHas = useWishlist((s) => s.has);
  const wishAdd = useWishlist((s) => s.add);
  const wishRemove = useWishlist((s) => s.remove);

  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const outOfStock = product.stock <= 0;
  const inWishlist = wishlistHas(product.id);

  const guard = () => {
    if (!user) {
      router.push(`/login?redirect=/product/${product.slug}`);
      return false;
    }
    return true;
  };

  const add = async (goToCart: boolean) => {
    // Cart is open to guests - login is only required at checkout.
    setBusy(true);
    setMsg(null);
    try {
      await addToCart(product.id, qty, {
        name: product.name,
        slug: product.slug,
        unit_price: Number(product.price),
        image: product.primary_image || product.images?.[0]?.url || null,
        stock: product.stock,
      });
      if (goToCart) router.push('/cart');
      else setMsg('Added to cart');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Could not add to cart');
    } finally {
      setBusy(false);
    }
  };

  const toggleWishlist = async () => {
    if (!guard()) return;
    if (inWishlist) await wishRemove(product.id);
    else await wishAdd(product.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium">Quantity</span>
        <div className="flex items-center rounded-lg border border-gray-300">
          <button
            className="px-3 py-1.5 text-lg text-ink-soft transition hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1 || outOfStock}
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="w-10 text-center text-sm font-medium">{qty}</span>
          <button
            className="px-3 py-1.5 text-lg text-ink-soft transition hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => setQty((q) => Math.min(product.stock || 99, q + 1))}
            disabled={outOfStock || qty >= (product.stock || 99)}
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
        <span className="text-sm text-ink-soft">
          {outOfStock ? 'Out of stock' : `${product.stock} available`}
        </span>
      </div>

      <div className="flex flex-wrap gap-3">
        <button onClick={() => add(false)} disabled={busy || outOfStock} className="btn-outline flex-1">
          {busy ? 'Adding…' : 'Add to cart'}
        </button>
        <button onClick={() => add(true)} disabled={busy || outOfStock} className="btn-primary flex-1">
          Buy now
        </button>
        <button
          onClick={toggleWishlist}
          className={`btn-ghost border text-lg ${
            inWishlist ? 'border-brand-400 text-brand-600' : 'border-gray-300 text-gray-500'
          }`}
          aria-label="Wishlist"
        >
          {inWishlist ? '♥' : '♡'}
        </button>
      </div>

      {msg && <p className="text-sm text-brand-700">{msg}</p>}
    </div>
  );
}
