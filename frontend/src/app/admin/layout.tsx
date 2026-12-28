'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/store/auth';

const NAV = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/products', label: 'Products' },
  { href: '/admin/categories', label: 'Categories' },
  { href: '/admin/orders', label: 'Orders' },
  { href: '/admin/users', label: 'Users' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, initialized } = useAuth();

  useEffect(() => {
    if (!initialized) return;
    if (!user) router.push('/login?redirect=/admin');
    else if (user.role !== 'admin') router.push('/');
  }, [initialized, user, router]);

  if (!user || user.role !== 'admin') return null;

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="container-page grid gap-6 py-6 lg:grid-cols-[200px_1fr]">
        <aside className="card h-fit p-3">
          <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Admin</p>
          <nav className="space-y-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`block rounded-lg px-3 py-2 text-sm ${
                  pathname === item.href ? 'bg-brand-600 font-medium text-white' : 'hover:bg-gray-50'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link href="/" className="mt-2 block rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-gray-50">
              ← Back to store
            </Link>
          </nav>
        </aside>
        <section>{children}</section>
      </div>
    </div>
  );
}
