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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ orders: Order[] }>('/orders')
      .then((d) => setOrders(d.orders))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  const paidStatuses = ['paid', 'processing', 'shipped', 'delivered'];
  const spent = orders
    .filter((o) => paidStatuses.includes(o.status))
    .reduce((sum, o) => sum + Number(o.total), 0);
  const active = orders.filter((o) => ['paid', 'processing', 'shipped'].includes(o.status)).length;
  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={`Welcome back, ${firstName}`}
        bleed={false}
      />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total orders" value={String(orders.length)} icon="📦" />
        <Stat label="Active orders" value={String(active)} hint="In progress" icon="🚚" />
        <Stat label="Amount spent" value={formatCurrency(spent)} icon="💳" />
        <Stat label="Account" value={user?.role === 'admin' ? 'Admin' : 'Member'} icon="👤" />
      </div>

      {/* Quick actions */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <QuickAction href="/products" icon="🛍" label="Browse products" sub="Shop the catalog" />
        <QuickAction href="/dashboard/orders" icon="🧾" label="My orders" sub="Track & review" />
        <QuickAction href="/wishlist" icon="❤️" label="Wishlist" sub="Saved items" />
        <QuickAction href="/dashboard/profile" icon="⚙️" label="Profile" sub="Details & password" />
      </div>

      {/* Recent orders */}
      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Recent orders</h2>
          <Link href="/dashboard/orders" className="text-sm text-brand-700 hover:underline">
            View all →
          </Link>
        </div>
        {loading ? (
          <div className="card p-8 text-center text-ink-soft">Loading…</div>
        ) : orders.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 p-10 text-center">
            <span className="text-4xl">🛍</span>
            <p className="font-semibold">No orders yet</p>
            <p className="text-sm text-ink-soft">When you place an order, it’ll show up here.</p>
            <Link href="/products" className="btn-primary mt-1">Start shopping</Link>
          </div>
        ) : (
          <div className="card divide-y divide-gray-100">
            {orders.slice(0, 5).map((o) => (
              <Link key={o.id} href={`/dashboard/orders/${o.id}`} className="flex items-center justify-between gap-4 p-4 transition hover:bg-gray-50">
                <div className="min-w-0">
                  <p className="truncate font-medium">{o.order_number}</p>
                  <p className="text-sm text-ink-soft">{formatDate(o.created_at)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-4 text-right">
                  <div>
                    <p className="font-semibold">{formatCurrency(Number(o.total))}</p>
                    <StatusBadge status={o.status} />
                  </div>
                  <span className="text-ink-soft" aria-hidden>→</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, hint, icon }: { label: string; value: string; hint?: string; icon?: string }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      {icon && (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-xl">
          {icon}
        </span>
      )}
      <div className="min-w-0">
        <p className="text-sm text-ink-soft">{label}</p>
        <p className="mt-0.5 truncate text-2xl font-bold leading-tight">{value}</p>
        {hint && <p className="text-xs text-ink-soft">{hint}</p>}
      </div>
    </div>
  );
}

function QuickAction({ href, icon, label, sub }: { href: string; icon: string; label: string; sub: string }) {
  return (
    <Link
      href={href}
      className="card flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:border-brand-300"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-lg">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="truncate font-semibold leading-tight">{label}</p>
        <p className="truncate text-xs text-ink-soft">{sub}</p>
      </div>
    </Link>
  );
}

