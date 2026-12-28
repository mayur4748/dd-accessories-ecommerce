'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/store/auth';
import type { Order } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';
import { PageHeader } from '@/components/PageHeader';

export default function DashboardOverview() {
  const user = useAuth((s) => s.user);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    api.get<{ orders: Order[] }>('/orders').then((d) => setOrders(d.orders)).catch(() => setOrders([]));
  }, []);

  const spent = orders
    .filter((o) => ['paid', 'processing', 'shipped', 'delivered'].includes(o.status))
    .reduce((sum, o) => sum + Number(o.total), 0);

  return (
    <div>
      <PageHeader title="Dashboard" subtitle={`Welcome back, ${user?.name.split(' ')[0]} 👋`} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Total orders" value={String(orders.length)} />
        <Stat label="Amount spent" value={formatCurrency(spent)} />
        <Stat label="Account" value={user?.role === 'admin' ? 'Admin' : 'Member'} />
      </div>

      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Recent orders</h2>
          <Link href="/dashboard/orders" className="text-sm text-brand-700 hover:underline">
            View all →
          </Link>
        </div>
        {orders.length === 0 ? (
          <div className="card p-8 text-center text-ink-soft">No orders yet.</div>
        ) : (
          <div className="card divide-y divide-gray-100">
            {orders.slice(0, 5).map((o) => (
              <Link key={o.id} href={`/dashboard/orders/${o.id}`} className="flex items-center justify-between p-4 hover:bg-gray-50">
                <div>
                  <p className="font-medium">{o.order_number}</p>
                  <p className="text-sm text-ink-soft">{formatDate(o.created_at)}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatCurrency(Number(o.total))}</p>
                  <StatusBadge status={o.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

