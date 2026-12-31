'use client';

import Image from 'next/image';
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

  useEffect(() => {
    if (initialized && !user) router.push('/login?redirect=/wishlist');
  }, [initialized, user, router]);

  useEffect(() => {
    if (user) refresh();
  }, [user, refresh]);

  if (!user) return null;

  if (items.length === 0) {
    return (
      <div className="container-page py-20 text-center">
        <p className="text-5xl">♡</p>
        <h1 className="mt-4 text-2xl font-bold">Your wishlist is empty</h1>
        <Link href="/products" className="btn-primary mt-6 inline-flex">
          Discover products
        </Link>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      <PageHeader title="My wishlist" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {items.map((item) => (
          <div key={item.id} className="card flex flex-col overflow-hidden">
            <Link href={`/product/${item.slug}`} className="relative aspect-square overflow-hidden bg-gray-100">
              <Image
                src={item.image || 'https://picsum.photos/seed/dd/400/400'}
                alt={item.name}
                fill
                sizes="(max-width:768px) 50vw, 25vw"
                className="object-cover"
              />
            </Link>
            <div className="flex flex-1 flex-col p-3.5">
              <Link href={`/product/${item.slug}`} className="line-clamp-2 font-medium hover:text-brand-700">
                {item.name}
              </Link>
              <span className="mt-1 text-lg font-bold">{formatCurrency(num(item.price))}</span>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button
                  className="btn-primary flex-1"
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
                  {item.stock <= 0 ? 'Sold out' : 'Add to cart'}
                </button>
                <button
                  onClick={() => remove(item.product_id)}
                  className="btn-outline shrink-0 sm:w-11 sm:px-0"
                  aria-label="Remove"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
