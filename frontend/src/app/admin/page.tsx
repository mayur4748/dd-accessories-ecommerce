'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import { StatusBadge } from '@/components/StatusBadge';

interface Dashboard {
  metrics: { customers: number; products: number; orders: number; revenue: number };
  ordersByStatus: { status: string; count: string }[];
  recentOrders: { id: string; order_number: string; status: string; total: string; created_at: string }[];
  lowStock: { id: string; name: string; stock: number }[];
}

export default function AdminDashboard() {
  const [data, setData] = useState<Dashboard | null>(null);

  useEffect(() => {
    api.get<Dashboard>('/admin/dashboard').then(setData).catch(() => setData(null));
  }, []);

  if (!data) return <p className="text-ink-soft">Loading…</p>;

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Revenue" value={formatCurrency(data.metrics.revenue)} />
        <Stat label="Orders" value={String(data.metrics.orders)} />
        <Stat label="Products" value={String(data.metrics.products)} />
        <Stat label="Customers" value={String(data.metrics.customers)} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-3 font-bold">Recent orders</h2>
          <div className="divide-y divide-gray-100">
            {data.recentOrders.map((o) => (
              <Link key={o.id} href={`/admin/orders/${o.id}`} className="flex items-center justify-between py-2.5 text-sm hover:text-brand-700">
                <span>{o.order_number}</span>
                <StatusBadge status={o.status} />
                <span className="font-medium">{formatCurrency(Number(o.total))}</span>
              </Link>
            ))}
            {data.recentOrders.length === 0 && <p className="py-4 text-sm text-ink-soft">No orders yet.</p>}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-3 font-bold">Low stock alerts</h2>
          <div className="divide-y divide-gray-100">
            {data.lowStock.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                <span>{p.name}</span>
                <span className={`badge ${p.stock === 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                  {p.stock} left
                </span>
              </div>
            ))}
            {data.lowStock.length === 0 && <p className="py-4 text-sm text-ink-soft">All products well stocked.</p>}
          </div>
        </div>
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
