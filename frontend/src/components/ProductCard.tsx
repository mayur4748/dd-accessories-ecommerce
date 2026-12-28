'use client';

import Image from 'next/image';
import Link from 'next/link';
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
    if (!requireAuth()) return;
    setBusy(true);
    try {
      await addToCart(product.id, 1);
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
    <div className="card group flex flex-col overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="relative aspect-square overflow-hidden bg-gray-100">
        <Link href={`/product/${product.slug}`}>
          <Image
            src={img}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>
        {off && (
          <span className="badge absolute left-2 top-2 bg-red-500 text-white">-{off}%</span>
        )}
        {outOfStock && (
          <span className="badge absolute right-2 top-2 bg-gray-800 text-white">Sold out</span>
        )}
        <button
          onClick={onWishlist}
          aria-label="Toggle wishlist"
          className={`absolute bottom-2 right-2 flex h-11 w-11 items-center justify-center rounded-full border bg-white/90 text-base shadow-sm transition sm:h-9 sm:w-9 ${
            inWishlist ? 'border-brand-400 text-brand-600' : 'border-gray-200 text-gray-500'
          }`}
        >
          {inWishlist ? '♥' : '♡'}
        </button>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        {product.category_name && (
          <span className="text-xs text-ink-soft">{product.category_name}</span>
        )}
        <Link href={`/product/${product.slug}`} className="mt-0.5 line-clamp-2 font-medium hover:text-brand-700">
          {product.name}
        </Link>
        <div className="mt-1 flex items-center gap-1 text-xs text-amber-500">
          {'★'.repeat(Math.round(num(product.rating_avg)))}
          <span className="text-ink-soft">({product.rating_count})</span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-lg font-bold">{formatCurrency(price, product.currency)}</span>
          {compare > price && (
            <span className="text-sm text-ink-soft line-through">{formatCurrency(compare, product.currency)}</span>
          )}
        </div>
        <button onClick={onAdd} disabled={busy || outOfStock} className="btn-primary mt-3 w-full">
          {outOfStock ? 'Out of stock' : busy ? 'Adding…' : 'Add to cart'}
        </button>
      </div>
    </div>
  );
}
