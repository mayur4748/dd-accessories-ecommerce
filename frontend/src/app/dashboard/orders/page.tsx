'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Order } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';
import { PageHeader } from '@/components/PageHeader';

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    api.get<{ orders: Order[] }>('/orders').then((d) => setOrders(d.orders)).catch(() => setOrders([]));
  }, []);

  if (orders === null) return <p className="text-ink-soft">Loading…</p>;

  return (
    <div>
      <PageHeader title="My orders" crumbs={[{ label: 'Dashboard', href: '/dashboard' }]} bleed={false} />
      {orders.length === 0 ? (
        <div className="card p-10 text-center text-ink-soft">
          You haven&apos;t placed any orders yet.
          <div className="mt-4">
            <Link href="/products" className="btn-primary inline-flex">Start shopping</Link>
          </div>
        </div>
      ) : (
        <div className="card divide-y divide-gray-100">
          {orders.map((o) => (
            <Link key={o.id} href={`/dashboard/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-gray-50">
              <div>
                <p className="font-medium">{o.order_number}</p>
                <p className="text-sm text-ink-soft">Placed {formatDate(o.created_at)}</p>
              </div>
              <StatusBadge status={o.status} />
              <p className="font-semibold">{formatCurrency(Number(o.total))}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
