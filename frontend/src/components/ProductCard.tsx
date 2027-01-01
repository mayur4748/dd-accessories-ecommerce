'use client';

import Link from 'next/link';
import { SmartImage } from '@/components/SmartImage';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Product } from '@/lib/types';
import { formatCurrency, num, discountPercent } from '@/lib/format';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { useWishlist } from '@/store/wishlist';

export function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const addToCart = useCart((s) => s.add);
  const wishlistHas = useWishlist((s) => s.has);
  const wishAdd = useWishlist((s) => s.add);
  const wishRemove = useWishlist((s) => s.remove);
  const [busy, setBusy] = useState(false);

  const price = num(product.price);
  const compare = num(product.compare_at_price);
  const off = discountPercent(price, compare);
  const img = product.primary_image || product.images?.[0]?.url || 'https://picsum.photos/seed/dd/600/600';
  const inWishlist = wishlistHas(product.id);
  const outOfStock = product.stock <= 0;

  const requireAuth = () => {
    if (!user) {
      router.push('/login?redirect=/products');
      return false;
    }
    return true;
  };

  const onAdd = async () => {
    // Cart is open to guests (login is only required at checkout).
    setBusy(true);
    try {
      await addToCart(product.id, 1, {
        name: product.name,
        slug: product.slug,
        unit_price: price,
        image: img,
        stock: product.stock,
      });
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Could not add to cart');
    } finally {
      setBusy(false);
    }
  };

  const onWishlist = async () => {
    if (!requireAuth()) return;
    try {
      if (inWishlist) await wishRemove(product.id);
      else await wishAdd(product.id);
    } catch {
      /* noop */
    }
  };

  return (
    <div className="card group flex flex-col overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-square overflow-hidden bg-gray-100">
        <Link href={`/product/${product.slug}`} className="block h-full w-full">
          <SmartImage
            src={img}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-110"
          />
        </Link>

        {/* Badges (top-left) */}
        <div className="pointer-events-none absolute left-2 top-2 flex flex-col gap-1">
          {off && <span className="badge bg-ink text-white">-{off}%</span>}
          {outOfStock && <span className="badge bg-white/90 text-ink">Sold out</span>}
        </div>

        {/* Wishlist (top-right) */}
        <button
          onClick={onWishlist}
          aria-label="Toggle wishlist"
          className={`absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full border bg-white/90 text-base shadow-sm backdrop-blur transition hover:scale-105 ${
            inWishlist ? 'border-brand-500 text-brand-700' : 'border-gray-200 text-gray-500'
          }`}
        >
          {inWishlist ? '♥' : '♡'}
        </button>

        {/* Quick add - slides up on hover (desktop); always visible on touch. */}
        <div className="absolute inset-x-0 bottom-0 p-2 transition-all duration-300 ease-out md:translate-y-[120%] md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100">
          <button
            onClick={onAdd}
            disabled={busy || outOfStock}
            className="w-full rounded-xl bg-black py-3 text-xs font-semibold uppercase tracking-[0.18em] text-white shadow-lg transition-colors hover:bg-black/85 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {outOfStock ? 'Sold out' : busy ? 'Adding…' : '+ Quick add'}
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        {product.category_name && (
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-soft">{product.category_name}</span>
        )}
        <Link href={`/product/${product.slug}`} className="mt-1 line-clamp-2 font-medium transition-colors group-hover:text-brand-700">
          {product.name}
        </Link>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-lg font-bold">{formatCurrency(price, product.currency)}</span>
          {compare > price && (
            <span className="text-sm text-ink-soft line-through">{formatCurrency(compare, product.currency)}</span>
          )}
        </div>
      </div>
    </div>
  );
}
