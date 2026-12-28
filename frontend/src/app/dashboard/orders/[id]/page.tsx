'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Order } from '@/lib/types';
import { formatCurrency, formatDate, num } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';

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

      <Link href="/dashboard/orders" className="text-sm text-brand-700 hover:underline">
        ← Back to orders
      </Link>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{order.order_number}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="text-sm text-ink-soft">Placed {formatDate(order.created_at)}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="card divide-y divide-gray-100">
          {order.items?.map((it) => (
            <div key={it.id} className="flex justify-between p-4">
              <div>
                <p className="font-medium">{it.product_name}</p>
                <p className="text-sm text-ink-soft">
                  {formatCurrency(num(it.unit_price))} × {it.quantity}
                </p>
              </div>
              <span className="font-semibold">{formatCurrency(num(it.line_total))}</span>
            </div>
          ))}
        </div>

        <aside className="space-y-6">
          <div className="card space-y-2 p-5">
            <h2 className="font-bold">Summary</h2>
            <Row label="Subtotal" value={formatCurrency(num(order.subtotal))} />
            <Row label="Shipping" value={num(order.shipping_fee) === 0 ? 'Free' : formatCurrency(num(order.shipping_fee))} />
            <Row label="Tax" value={formatCurrency(num(order.tax))} />
            <div className="my-1 h-px bg-gray-100" />
            <Row label="Total" value={formatCurrency(num(order.total))} bold />
            <p className="pt-2 text-xs text-ink-soft">
              Method: {order.payment_method === 'cod' ? 'Cash on Delivery' : 'Online (Razorpay)'}
            </p>
            <p className="text-xs text-ink-soft">Payment: {order.payment?.status || 'pending'}</p>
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
