'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { formatCurrency } from '@/lib/format';
import type { Order } from '@/lib/types';

interface PaymentInit {
  keyId: string;
  orderId: string;
  orderNumber: string;
  providerOrderId: string;
  amount: number;
  currency: string;
  mock: boolean;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if ((window as any).Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const EMPTY = { recipient: '', phone: '', line1: '', line2: '', city: '', state: '', postal_code: '', country: 'India' };

export default function CheckoutPage() {
  const router = useRouter();
  const { user, initialized } = useAuth();
  const { cart, refresh, reset } = useCart();
  const [address, setAddress] = useState(EMPTY);
  const [notes, setNotes] = useState('');
  const [method, setMethod] = useState<'razorpay' | 'cod'>('razorpay');
  const [pay, setPay] = useState({ razorpay: true, cod: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialized && !user) router.push('/login?redirect=/checkout');
  }, [initialized, user, router]);

  // Which payment methods are enabled (admin-controlled).
  useEffect(() => {
    api
      .get<{ settings: any }>('/settings/public', { auth: false })
      .then((d) => {
        const p = d.settings?.payments || {};
        const razorpay = p.razorpay_enabled !== false;
        const cod = Boolean(p.cod_enabled);
        setPay({ razorpay, cod });
        setMethod(razorpay ? 'razorpay' : cod ? 'cod' : 'razorpay');
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) refresh();
  }, [user, refresh]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setAddress((a) => ({ ...a, [k]: e.target.value }));

  const subtotal = cart?.summary.subtotal || 0;
  const shipping = subtotal >= 999 || subtotal === 0 ? 0 : 49;
  const tax = Number((subtotal * 0.18).toFixed(2));
  const total = subtotal + shipping + tax;

  const finalize = (order: Order) => {
    reset();
    router.push(`/dashboard/orders/${order.id}?placed=1`);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      // 1. Create the order from the cart.
      const { order } = await api.post<{ order: Order }>('/orders', {
        shipping_address: address,
        notes,
        payment_method: method,
      });

      // Cash on Delivery — place directly, no gateway handshake.
      if (method === 'cod') {
        const { order: placed } = await api.post<{ order: Order }>('/payments/cod', {
          order_id: order.id,
        });
        finalize(placed);
        return;
      }

      // 2. Create a payment (Razorpay) order.
      const { payment } = await api.post<{ payment: PaymentInit }>('/payments/create-order', {
        order_id: order.id,
      });

      // 3a. Mock mode (no Razorpay keys configured) — confirm directly.
      if (payment.mock) {
        const { order: paid } = await api.post<{ order: Order }>('/payments/confirm', {
          razorpay_order_id: payment.providerOrderId,
        });
        finalize(paid);
        return;
      }

      // 3b. Real Razorpay checkout.
      const ok = await loadRazorpayScript();
      if (!ok) throw new Error('Failed to load payment gateway');

      const rzp = new (window as any).Razorpay({
        key: payment.keyId,
        amount: payment.amount,
        currency: payment.currency,
        name: 'DD Accessories',
        description: `Order ${payment.orderNumber}`,
        order_id: payment.providerOrderId,
        prefill: { name: address.recipient || user?.name, contact: address.phone, email: user?.email },
        theme: { color: '#7c3aed' },
        handler: async (resp: any) => {
          try {
            const { order: paid } = await api.post<{ order: Order }>('/payments/confirm', {
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            });
            finalize(paid);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Payment confirmation failed');
            setLoading(false);
          }
        },
        modal: { ondismiss: () => setLoading(false) },
      });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
      setLoading(false);
    }
  };

  if (!user) return null;

  if (cart && cart.items.length === 0) {
    return (
      <div className="container-page py-20 text-center">
        <p className="text-5xl">🛒</p>
        <h1 className="mt-4 text-2xl font-bold">Your cart is empty</h1>
        <p className="mt-2 text-ink-soft">Add something before heading to checkout.</p>
        <button onClick={() => router.push('/products')} className="btn-primary mt-6">
          Shop products
        </button>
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
          <Link href="/cart" className="hover:text-brand-700">
            Cart
          </Link>
          <span className="mx-2 text-gray-300">/</span>
          <span className="text-ink">Checkout</span>
        </nav>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Checkout</h1>
        <div className="mt-4 flex items-center gap-2 text-sm">
          <Step done>Cart</Step>
          <StepDivider />
          <Step active>Shipping &amp; payment</Step>
          <StepDivider />
          <Step>Confirmation</Step>
        </div>
      </header>

      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="card space-y-5 p-6">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
              1
            </span>
            <h2 className="text-lg font-bold">Shipping address</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" value={address.recipient} onChange={set('recipient')} required />
            <Field label="Phone" value={address.phone} onChange={set('phone')} required />
          </div>
          <Field label="Address line 1" value={address.line1} onChange={set('line1')} required />
          <Field label="Address line 2" value={address.line2} onChange={set('line2')} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="City" value={address.city} onChange={set('city')} required />
            <Field label="State" value={address.state} onChange={set('state')} required />
            <Field label="Postal code" value={address.postal_code} onChange={set('postal_code')} required />
          </div>
          <div>
            <label className="label">Order notes (optional)</label>
            <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card space-y-4 p-6">
          <h2 className="text-lg font-bold">Order summary</h2>
          <div className="space-y-3">
            {cart?.items.map((i) => (
              <div key={i.id} className="flex items-center gap-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-gray-100">
                  <Image
                    src={i.image || 'https://picsum.photos/seed/dd/120/120'}
                    alt={i.name}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-xs font-semibold text-white">
                    {i.quantity}
                  </span>
                </div>
                <span className="line-clamp-2 flex-1 text-sm">{i.name}</span>
                <span className="text-sm font-medium">{formatCurrency(i.line_total)}</span>
              </div>
            ))}
          </div>
          <div className="h-px bg-gray-100" />
          <div className="space-y-3">
            <Row label="Subtotal" value={formatCurrency(subtotal)} />
            <Row label="Shipping" value={shipping === 0 ? 'Free' : formatCurrency(shipping)} />
            <Row label="Tax (18% GST)" value={formatCurrency(tax)} />
          </div>
          <div className="h-px bg-gray-100" />
          <Row label="Total" value={formatCurrency(total)} bold />

          <div className="h-px bg-gray-100" />
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
              2
            </span>
            <p className="text-sm font-bold">Payment method</p>
          </div>
          <div className="space-y-2">
            {pay.razorpay && (
              <PayOption
                label="Pay online"
                hint="UPI, cards, netbanking via Razorpay"
                value="razorpay"
                checked={method === 'razorpay'}
                onChange={() => setMethod('razorpay')}
              />
            )}
            {pay.cod && (
              <PayOption
                label="Cash on Delivery"
                hint="Pay in cash when your order arrives"
                value="cod"
                checked={method === 'cod'}
                onChange={() => setMethod('cod')}
              />
            )}
            {!pay.razorpay && !pay.cod && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
                No payment methods are currently available. Please try again later.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || (!pay.razorpay && !pay.cod)}
            className="btn-primary mt-2 w-full"
          >
            {loading
              ? 'Processing…'
              : method === 'cod'
              ? `Place order · ${formatCurrency(total)}`
              : `Pay ${formatCurrency(total)}`}
          </button>
          <p className="flex items-center justify-center gap-1.5 text-xs text-ink-soft">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            {method === 'cod' ? 'Pay in cash on delivery' : 'Secured by Razorpay'}
          </p>
          </div>
        </aside>
      </form>
    </div>
  );
}

function Step({ children, active, done }: { children: React.ReactNode; active?: boolean; done?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium ${
        active ? 'text-brand-700' : done ? 'text-ink' : 'text-ink-soft'
      }`}
    >
      {done && (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      )}
      {children}
    </span>
  );
}

function StepDivider() {
  return <span className="h-px w-6 bg-gray-200 sm:w-10" />;
}

function Field({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input" value={value} onChange={onChange} required={required} />
    </div>
  );
}

function PayOption({
  label,
  hint,
  value,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
        checked ? 'border-brand-600 bg-brand-50/50 ring-1 ring-brand-600' : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      <input
        type="radio"
        name="payment_method"
        value={value}
        checked={checked}
        onChange={onChange}
        className="mt-0.5 h-4 w-4 accent-brand-600"
      />
      <span className="flex flex-col">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-ink-soft">{hint}</span>
      </span>
    </label>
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
