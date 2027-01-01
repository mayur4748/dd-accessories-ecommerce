'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Order } from '@/lib/types';
import { formatCurrency, formatDate, num } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';
import { PageHeader } from '@/components/PageHeader';
import { SmartImage } from '@/components/SmartImage';

// Visual fulfilment steps, in order. The order status maps to one of these.
const STEPS: { key: string; label: string }[] = [
  { key: 'pending', label: 'Placed' },
  { key: 'paid', label: 'Confirmed' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

// Progress tracker. Cancelled/refunded orders show a status note instead.
function OrderProgress({ status }: { status: string }) {
  if (status === 'cancelled' || status === 'refunded') {
    const refunded = status === 'refunded';
    return (
      <div
        className={`card flex items-center gap-3 p-4 text-sm ${
          refunded ? 'bg-amber-50 text-amber-800' : 'bg-red-50 text-red-700'
        }`}
      >
        <span className="text-lg">{refunded ? '↩️' : '✕'}</span>
        <p className="font-medium">
          {refunded ? 'This order was refunded.' : 'This order was cancelled.'}
        </p>
      </div>
    );
  }

  // 'paid' counts as "Confirmed". Unknown statuses default to the first step.
  const currentIndex = Math.max(
    STEPS.findIndex((s) => s.key === status),
    0,
  );

  return (
    <div className="card p-5">
      <div className="flex">
        {STEPS.map((step, i) => {
          const reached = i <= currentIndex;
          const done = i < currentIndex;
          return (
            <div key={step.key} className="relative flex flex-1 flex-col items-center">
              {/* Connector to the previous step */}
              {i > 0 && (
                <span
                  className={`absolute left-[-50%] right-1/2 top-4 h-0.5 ${reached ? 'bg-brand-600' : 'bg-gray-200'}`}
                />
              )}
              <div
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                  reached ? 'bg-brand-600 text-white' : 'bg-gray-200 text-gray-500'
                } ${i === currentIndex ? 'ring-4 ring-brand-100' : ''}`}
              >
                {done ? '✓' : i + 1}
              </div>
              <span className={`mt-2 text-center text-xs ${reached ? 'font-semibold text-ink' : 'text-ink-soft'}`}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const justPlaced = params.get('placed') === '1';
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ order: Order }>(`/orders/${id}`)
      .then((d) => setOrder(d.order))
      .catch((e) => setError(e instanceof Error ? e.message : 'Not found'));
  }, [id]);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!order) return <p className="text-ink-soft">Loading…</p>;

  const addr = order.shipping_address || {};

  return (
    <div>
      {justPlaced && (
        <div className="mb-6 rounded-lg bg-green-50 px-4 py-4 text-green-800">
          <p className="font-semibold">🎉 Thank you! Your order has been placed.</p>
          <p className="text-sm">A confirmation has been recorded for {order.order_number}.</p>
        </div>
      )}

      <PageHeader
        title={order.order_number}
        crumbs={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'My orders', href: '/dashboard/orders' },
        ]}
        actions={<StatusBadge status={order.status} />}
        bleed={false}
      >
        <p className="mt-2 text-sm text-ink-soft">Placed {formatDate(order.created_at)}</p>
      </PageHeader>

      <div className="mt-6">
        <OrderProgress status={order.status} />
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_320px]">
        <div className="card overflow-hidden">
          <div className="border-b border-gray-100 px-4 py-3">
            <h2 className="text-sm font-bold">
              Items{' '}
              <span className="font-normal text-ink-soft">
                ({order.items?.length || 0} {order.items?.length === 1 ? 'item' : 'items'})
              </span>
            </h2>
          </div>
          <div className="divide-y divide-gray-100">
          {order.items?.map((it) => (
            <div key={it.id} className="flex items-center gap-4 p-4">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
                {it.image_url ? (
                  <SmartImage src={it.image_url} alt={it.product_name} fill sizes="56px" className="object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-gray-300">
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16l5-5 4 4 3-3 5 5M4 6h16v12H4z" />
                    </svg>
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{it.product_name}</p>
                <p className="text-sm text-ink-soft">
                  {formatCurrency(num(it.unit_price))} × {it.quantity}
                </p>
              </div>
              <span className="font-semibold">{formatCurrency(num(it.line_total))}</span>
            </div>
          ))}
          </div>
        </div>

        <aside className="space-y-6">
          <div className="card space-y-2 p-5">
            <h2 className="font-bold">Payment summary</h2>
            <Row label="Order amount (subtotal)" value={formatCurrency(num(order.subtotal))} />
            {num(order.discount) > 0 && (
              <Row label="Offer / discount" value={`− ${formatCurrency(num(order.discount))}`} accent="green" />
            )}
            <Row label="Shipping" value={num(order.shipping_fee) === 0 ? 'Free' : formatCurrency(num(order.shipping_fee))} />
            <Row label="GST / Tax" value={formatCurrency(num(order.tax))} />
            <div className="my-1 h-px bg-gray-100" />
            <Row label="Total" value={formatCurrency(num(order.total))} bold />
            <div className="mt-2 space-y-1 rounded-lg bg-gray-50 p-3 text-xs text-ink-soft">
              <div className="flex justify-between"><span>Payment method</span><span className="font-medium text-ink">{order.payment_method === 'cod' ? 'Cash on Delivery' : 'Online (Razorpay)'}</span></div>
              <div className="flex justify-between"><span>Payment status</span><span className="font-medium capitalize text-ink">{order.payment?.status || 'pending'}</span></div>
              <div className="flex justify-between"><span>Currency</span><span className="font-medium text-ink">{order.currency}</span></div>
            </div>
          </div>

          <div className="card space-y-1 p-5 text-sm">
            <h2 className="mb-2 font-bold">Shipping to</h2>
            <p>{addr.recipient}</p>
            <p>{addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}</p>
            <p>{addr.city}, {addr.state} {addr.postal_code}</p>
            <p>{addr.country}</p>
            <p className="text-ink-soft">{addr.phone}</p>
          </div>
        </aside>
      </div>

      {/* Helpful actions */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50 px-5 py-4">
        <p className="text-sm text-ink-soft">
          Need help with this order? We usually reply within a business day.
        </p>
        <div className="flex gap-3">
          <Link href="/contact" className="btn-outline">Contact support</Link>
          <Link href="/products" className="btn-primary">Continue shopping</Link>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, bold, accent }: { label: string; value: string; bold?: boolean; accent?: 'green' }) {
  return (
    <div className={`flex justify-between text-sm ${bold ? 'text-base font-bold' : 'text-ink-soft'}`}>
      <span>{label}</span>
      <span className={accent === 'green' ? 'font-medium text-green-600' : bold ? 'text-ink' : ''}>{value}</span>
    </div>
  );
}
