'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Order } from '@/lib/types';
import { formatCurrency, formatDate, num } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';

const STATUSES = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

export default function AdminOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => api.get<{ order: Order }>(`/admin/orders/${id}`).then((d) => setOrder(d.order));

  useEffect(() => {
    load().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const updateStatus = async (status: string) => {
    setSaving(true);
    setMsg(null);
    try {
      await api.patch(`/admin/orders/${id}/status`, { status });
      await load();
      setMsg('Status updated');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  if (!order) return <p className="text-ink-soft">Loading…</p>;
  const addr = order.shipping_address || {};

  return (
    <div>
      <Link href="/admin/orders" className="text-sm text-brand-700 hover:underline">← Back to orders</Link>
      <div className="mt-3 flex items-center justify-between">
        <h1 className="text-2xl font-bold">{order.order_number}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="text-sm text-ink-soft">Placed {formatDate(order.created_at)}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="card divide-y divide-gray-100">
          {order.items?.map((it) => (
            <div key={it.id} className="flex items-center gap-4 p-4">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
                {it.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.image_url} alt={it.product_name} className="h-full w-full object-cover" />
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
                <p className="text-sm text-ink-soft">{formatCurrency(num(it.unit_price))} × {it.quantity}</p>
              </div>
              <span className="font-semibold">{formatCurrency(num(it.line_total))}</span>
            </div>
          ))}
        </div>

        <aside className="space-y-6">
          <div className="card space-y-3 p-5">
            <h2 className="font-bold">Update status</h2>
            {msg && <p className="text-sm text-brand-700">{msg}</p>}
            <select
              className="input"
              value={order.status}
              disabled={saving}
              onChange={(e) => updateStatus(e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="card space-y-2 p-5">
            <h2 className="font-bold">Payment summary</h2>
            <SumRow label="Order amount (subtotal)" value={formatCurrency(num(order.subtotal))} />
            {num(order.discount) > 0 && (
              <SumRow label="Offer / discount" value={`− ${formatCurrency(num(order.discount))}`} accent="green" />
            )}
            <SumRow label="Shipping" value={num(order.shipping_fee) === 0 ? 'Free' : formatCurrency(num(order.shipping_fee))} />
            <SumRow label="GST / Tax" value={formatCurrency(num(order.tax))} />
            <div className="my-1 h-px bg-gray-100" />
            <SumRow label="Total" value={formatCurrency(num(order.total))} bold />
            <div className="mt-2 space-y-1 rounded-lg bg-gray-50 p-3 text-xs text-ink-soft">
              <div className="flex justify-between"><span>Payment method</span><span className="font-medium text-ink">{order.payment_method === 'cod' ? 'Cash on Delivery' : 'Online (Razorpay)'}</span></div>
              <div className="flex justify-between"><span>Payment status</span><span className="font-medium text-ink capitalize">{order.payment?.status || 'pending'}</span></div>
              <div className="flex justify-between"><span>Currency</span><span className="font-medium text-ink">{order.currency}</span></div>
            </div>
          </div>

          <div className="card space-y-1 p-5 text-sm">
            <h2 className="mb-2 font-bold">Ship to</h2>
            <p>{addr.recipient}</p>
            <p>{addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}</p>
            <p>{addr.city}, {addr.state} {addr.postal_code}</p>
            {addr.country && <p>{addr.country}</p>}
            <p className="text-ink-soft">{addr.phone}</p>
          </div>

          {order.notes && (
            <div className="card space-y-1 p-5 text-sm">
              <h2 className="mb-1 font-bold">Order notes</h2>
              <p className="whitespace-pre-wrap text-ink-soft">{order.notes}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function SumRow({ label, value, bold, accent }: { label: string; value: string; bold?: boolean; accent?: 'green' }) {
  return (
    <div className={`flex justify-between ${bold ? 'text-base font-bold' : 'text-sm'}`}>
      <span className={bold ? 'text-ink' : 'text-ink-soft'}>{label}</span>
      <span className={accent === 'green' ? 'font-medium text-green-600' : bold ? 'text-ink' : 'text-ink'}>{value}</span>
    </div>
  );
}
