'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Order } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';

const STATUSES = ['', 'pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const qs = status ? `?status=${status}` : '';
    api.get<{ orders: Order[] }>(`/admin/orders${qs}`).then((d) => setOrders(d.orders)).catch(() => setOrders([]));
  }, [status]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Orders</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input w-auto">
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s === '' ? 'All statuses' : s}</option>
          ))}
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-100 text-ink-soft">
            <tr>
              <th className="p-3">Order #</th>
              <th className="p-3">Date</th>
              <th className="p-3">Total</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-gray-50">
                <td className="p-3 font-medium">{o.order_number}</td>
                <td className="p-3">{formatDate(o.created_at)}</td>
                <td className="p-3">{formatCurrency(Number(o.total))}</td>
                <td className="p-3"><StatusBadge status={o.status} /></td>
                <td className="p-3 text-right">
                  <Link href={`/admin/orders/${o.id}`} className="text-brand-700 hover:underline">Manage</Link>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={5} className="p-6 text-center text-ink-soft">No orders found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
