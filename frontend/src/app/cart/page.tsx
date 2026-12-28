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
  const shipping = subtotal >= 999 || subtotal === 0 ? 0 : 49;
  const tax = Number((subtotal * 0.18).toFixed(2));
  const total = subtotal + shipping + tax;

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
    <div className="container-page py-8">
      <h1 className="mb-6 text-2xl font-bold">Shopping cart</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.id} className="card flex gap-4 p-4">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                <Image
                  src={item.image || 'https://picsum.photos/seed/dd/200/200'}
                  alt={item.name}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col">
                <Link href={`/product/${item.slug}`} className="font-medium hover:text-brand-700">
                  {item.name}
                </Link>
                <span className="text-sm text-ink-soft">{formatCurrency(num(item.unit_price))} each</span>
                <div className="mt-auto flex items-center justify-between">
                  <div className="flex items-center rounded-lg border border-gray-300">
                    <button className="px-2.5 py-1" onClick={() => update(item.id, Math.max(1, item.quantity - 1))}>
                      −
                    </button>
                    <span className="w-9 text-center text-sm">{item.quantity}</span>
                    <button
                      className="px-2.5 py-1"
                      onClick={() => update(item.id, Math.min(item.stock, item.quantity + 1))}
                    >
                      +
                    </button>
                  </div>
                  <span className="font-semibold">{formatCurrency(item.line_total)}</span>
                </div>
              </div>
              <button onClick={() => remove(item.id)} className="self-start text-sm text-red-500 hover:underline">
                Remove
              </button>
            </div>
          ))}
        </div>

        <aside className="card h-fit space-y-3 p-5">
          <h2 className="text-lg font-bold">Order summary</h2>
          <Row label="Subtotal" value={formatCurrency(subtotal)} />
          <Row label="Shipping" value={shipping === 0 ? 'Free' : formatCurrency(shipping)} />
          <Row label="Tax (18% GST)" value={formatCurrency(tax)} />
          <div className="my-2 h-px bg-gray-100" />
          <Row label="Total" value={formatCurrency(total)} bold />
          <Link href="/checkout" className="btn-primary mt-3 w-full">
            Proceed to checkout
          </Link>
          <Link href="/products" className="btn-ghost w-full">
            Continue shopping
          </Link>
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
