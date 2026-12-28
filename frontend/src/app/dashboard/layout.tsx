'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/store/auth';

const NAV = [
  { href: '/dashboard', label: 'Overview' },
  { href: '/dashboard/orders', label: 'My Orders' },
  { href: '/dashboard/profile', label: 'Profile' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, initialized } = useAuth();

  useEffect(() => {
    if (initialized && !user) router.push('/login?redirect=/dashboard');
  }, [initialized, user, router]);

  if (!user) return null;

  return (
    <div className="container-page grid gap-8 py-8 lg:grid-cols-[220px_1fr]">
      <aside className="card h-fit p-4">
        <div className="mb-4 px-2">
          <p className="text-sm text-ink-soft">Signed in as</p>
          <p className="font-semibold">{user.name}</p>
        </div>
        <nav className="space-y-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`block rounded-lg px-3 py-2 text-sm ${
                pathname === item.href ? 'bg-brand-50 font-medium text-brand-700' : 'hover:bg-gray-50'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <section>{children}</section>
    </div>
  );
}
