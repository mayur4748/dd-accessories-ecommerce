'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { formatCurrency, num } from '@/lib/format';

export default function CartPage() {
  const router = useRouter();
  const { user, initialized } = useAuth();
  const { cart, loading, refresh, update, remove } = useCart();

  useEffect(() => {
    if (initialized && !user) router.push('/login?redirect=/cart');
  }, [initialized, user, router]);

  useEffect(() => {
    if (user) refresh();
  }, [user, refresh]);

  if (!user) return null;

  const items = cart?.items || [];
  const subtotal = cart?.summary.subtotal || 0;
  const FREE_SHIPPING_THRESHOLD = 999;
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : 49;
  const tax = Number((subtotal * 0.18).toFixed(2));
  const total = subtotal + shipping + tax;
  const itemCount = items.reduce((n, i) => n + i.quantity, 0);
  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  if (!loading && items.length === 0) {
    return (
      <div className="container-page py-20 text-center">
        <p className="text-5xl">🛒</p>
        <h1 className="mt-4 text-2xl font-bold">Your cart is empty</h1>
        <p className="mt-2 text-ink-soft">Looks like you haven&apos;t added anything yet.</p>
        <Link href="/products" className="btn-primary mt-6 inline-flex">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      {/* Header */}
      <header className="mb-8 border-b border-gray-100 pb-6">
        <nav className="mb-2 text-sm text-ink-soft">
          <Link href="/" className="hover:text-brand-700">
            Home
          </Link>
          <span className="mx-2 text-gray-300">/</span>
          <span className="text-ink">Cart</span>
        </nav>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Shopping cart</h1>
        <p className="mt-2 text-ink-soft">
          {itemCount} {itemCount === 1 ? 'item' : 'items'} in your cart
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {items.map((item) => {
            const atMin = item.quantity <= 1;
            const atMax = item.quantity >= item.stock;
            return (
              <div
                key={item.id}
                className="card flex gap-4 rounded-2xl p-4 transition hover:shadow-lg"
              >
                <Link
                  href={`/product/${item.slug}`}
                  className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-gray-100"
                >
                  <Image
                    src={item.image || 'https://picsum.photos/seed/dd/200/200'}
                    alt={item.name}
                    fill
                    sizes="112px"
                    className="object-cover"
                  />
                </Link>
                <div className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/product/${item.slug}`}
                      className="font-semibold leading-snug hover:text-brand-700"
                    >
                      {item.name}
                    </Link>
                    <button
                      onClick={() => remove(item.id)}
                      aria-label="Remove item"
                      className="shrink-0 rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                        <line x1="10" y1="11" x2="10" y2="17" />
                        <line x1="14" y1="11" x2="14" y2="17" />
                      </svg>
                    </button>
                  </div>
                  <span className="mt-0.5 text-sm text-ink-soft">
                    {formatCurrency(num(item.unit_price))} each
                  </span>
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="inline-flex items-center rounded-lg border border-gray-300">
                      <button
                        className="px-3 py-1.5 text-ink-soft transition hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
                        onClick={() => update(item.id, Math.max(1, item.quantity - 1))}
                        disabled={atMin}
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="w-10 text-center text-sm font-medium">{item.quantity}</span>
                      <button
                        className="px-3 py-1.5 text-ink-soft transition hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
                        onClick={() => update(item.id, Math.min(item.stock, item.quantity + 1))}
                        disabled={atMax}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-lg font-bold">{formatCurrency(item.line_total)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card space-y-4 p-6">
            <h2 className="text-lg font-bold">Order summary</h2>

            {/* Free shipping progress */}
            {subtotal > 0 && (
              <div className="rounded-xl bg-brand-50 p-3 text-sm">
                {freeShippingRemaining > 0 ? (
                  <p className="text-brand-800">
                    Add <span className="font-semibold">{formatCurrency(freeShippingRemaining)}</span>{' '}
                    more for free shipping
                  </p>
                ) : (
                  <p className="font-medium text-green-700">🎉 You&apos;ve unlocked free shipping!</p>
                )}
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand-100">
                  <div
                    className="h-full rounded-full bg-brand-600 transition-all"
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="space-y-3">
              <Row label="Subtotal" value={formatCurrency(subtotal)} />
              <Row label="Shipping" value={shipping === 0 ? 'Free' : formatCurrency(shipping)} />
              <Row label="Tax (18% GST)" value={formatCurrency(tax)} />
            </div>
            <div className="h-px bg-gray-100" />
            <Row label="Total" value={formatCurrency(total)} bold />
            <Link href="/checkout" className="btn-primary mt-2 w-full">
              Proceed to checkout
            </Link>
            <Link href="/products" className="btn-ghost w-full">
              Continue shopping
            </Link>

            <p className="flex items-center justify-center gap-1.5 pt-1 text-xs text-ink-soft">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              Secure checkout
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between text-sm ${bold ? 'text-base font-bold' : 'text-ink-soft'}`}>
      <span>{label}</span>
      <span className={bold ? 'text-ink' : ''}>{value}</span>
    </div>
  );
}
