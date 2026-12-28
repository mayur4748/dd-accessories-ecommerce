'use client';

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
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <button onClick={() => router.push('/products')} className="btn-primary mt-6">
          Shop products
        </button>
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-2xl font-bold">Checkout</h1>
      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="card space-y-4 p-6">
          <h2 className="text-lg font-bold">Shipping address</h2>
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

        <aside className="card h-fit space-y-3 p-5">
          <h2 className="text-lg font-bold">Order summary</h2>
          {cart?.items.map((i) => (
            <div key={i.id} className="flex justify-between text-sm">
              <span className="text-ink-soft">
                {i.name} × {i.quantity}
              </span>
              <span>{formatCurrency(i.line_total)}</span>
            </div>
          ))}
          <div className="my-2 h-px bg-gray-100" />
          <Row label="Subtotal" value={formatCurrency(subtotal)} />
          <Row label="Shipping" value={shipping === 0 ? 'Free' : formatCurrency(shipping)} />
          <Row label="Tax (18% GST)" value={formatCurrency(tax)} />
          <div className="my-2 h-px bg-gray-100" />
          <Row label="Total" value={formatCurrency(total)} bold />

          <div className="my-2 h-px bg-gray-100" />
          <p className="text-sm font-semibold">Payment method</p>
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
            className="btn-primary mt-3 w-full"
          >
            {loading
              ? 'Processing…'
              : method === 'cod'
              ? `Place order · ${formatCurrency(total)}`
              : `Pay ${formatCurrency(total)}`}
          </button>
          <p className="text-center text-xs text-ink-soft">
            {method === 'cod' ? 'Pay in cash on delivery' : 'Secured by Razorpay'}
          </p>
        </aside>
      </form>
    </div>
  );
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
