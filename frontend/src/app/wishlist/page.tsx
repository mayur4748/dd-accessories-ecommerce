'use client';

import { SmartImage } from '@/components/SmartImage';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/store/auth';
import { useWishlist } from '@/store/wishlist';
import { useCart } from '@/store/cart';
import { formatCurrency, num } from '@/lib/format';
import { PageHeader } from '@/components/PageHeader';

export default function WishlistPage() {
  const router = useRouter();
  const { user, initialized } = useAuth();
  const { items, refresh, remove } = useWishlist();
  const addToCart = useCart((s) => s.add);
  const [busy, setBusy] = useState<string | null>(null);
  const [movingAll, setMovingAll] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (initialized && !user) router.push('/login?redirect=/wishlist');
  }, [initialized, user, router]);

  useEffect(() => {
    if (user) Promise.resolve(refresh()).finally(() => setLoaded(true));
  }, [user, refresh]);

  if (!user) return null;

  const inStock = items.filter((i) => i.stock > 0);

  const moveAllToCart = async () => {
    setMovingAll(true);
    try {
      for (const item of inStock) {
        await addToCart(item.product_id, 1);
      }
    } finally {
      setMovingAll(false);
    }
  };

  // Still loading the first time.
  if (!loaded && items.length === 0) {
    return (
      <div className="container-page py-10">
        <PageHeader title="My wishlist" />
        <p className="text-center text-ink-soft">Loading…</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-page py-20 text-center">
        <p className="text-5xl">♡</p>
        <h1 className="mt-4 text-2xl font-bold">Your wishlist is empty</h1>
        <p className="mt-2 text-ink-soft">Save items you love and find them here later.</p>
        <Link href="/products" className="btn-primary mt-6 inline-flex">
          Discover products
        </Link>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      <PageHeader title="My wishlist" subtitle={`${items.length} ${items.length === 1 ? 'item' : 'items'} saved`} />

      {/* Toolbar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/products" className="text-sm font-medium text-brand-700 hover:underline">
          ← Continue shopping
        </Link>
        <button
          onClick={moveAllToCart}
          disabled={movingAll || inStock.length === 0}
          className="btn-primary"
        >
          {movingAll ? 'Adding…' : `Move all to cart${inStock.length ? ` (${inStock.length})` : ''}`}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {items.map((item) => (
          <div key={item.id} className="card flex flex-col overflow-hidden">
            <div className="relative aspect-square overflow-hidden bg-gray-100">
              <Link href={`/product/${item.slug}`} className="block h-full w-full">
                <SmartImage
                  src={item.image || 'https://picsum.photos/seed/dd/400/400'}
                  alt={item.name}
                  fill
                  sizes="(max-width:768px) 50vw, 25vw"
                  className="object-cover transition duration-300 hover:scale-105"
                />
              </Link>
              {/* Remove (overlay) */}
              <button
                onClick={() => remove(item.product_id)}
                className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm transition hover:bg-white hover:text-red-600"
                aria-label="Remove from wishlist"
                title="Remove"
              >
                ✕
              </button>
              {item.stock <= 0 && (
                <span className="absolute left-2 top-2 rounded-md bg-red-600 px-2 py-0.5 text-xs font-semibold text-white">
                  Sold out
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col p-3.5">
              <Link href={`/product/${item.slug}`} className="line-clamp-2 font-medium hover:text-brand-700">
                {item.name}
              </Link>
              <span className="mt-1 text-lg font-bold">{formatCurrency(num(item.price))}</span>
              <button
                className="btn-primary mt-3 w-full"
                disabled={busy === item.product_id || item.stock <= 0}
                onClick={async () => {
                  setBusy(item.product_id);
                  try {
                    await addToCart(item.product_id, 1);
                  } finally {
                    setBusy(null);
                  }
                }}
              >
                {item.stock <= 0 ? 'Sold out' : busy === item.product_id ? 'Adding…' : 'Add to cart'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
