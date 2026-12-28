'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/store/auth';

type IconName = 'overview' | 'orders' | 'profile';

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: '/dashboard', label: 'Overview', icon: 'overview' },
  { href: '/dashboard/orders', label: 'My Orders', icon: 'orders' },
  { href: '/dashboard/profile', label: 'Profile', icon: 'profile' },
];

const ICONS: Record<IconName, JSX.Element> = {
  overview: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 5h7v7H4V5zm0 9h7v5H4v-5zm9-9h7v5h-7V5zm0 7h7v7h-7v-7z" />,
  orders: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />,
  profile: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />,
};

function Icon({ name }: { name: IconName }) {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, initialized, logout } = useAuth();

  useEffect(() => {
    if (initialized && !user) router.push('/login?redirect=/dashboard');
  }, [initialized, user, router]);

  if (!user) return null;

  return (
    <div className="container-page grid gap-8 py-8 md:grid-cols-[220px_1fr] lg:grid-cols-[250px_1fr]">
      <aside className="card h-fit overflow-hidden">
        <div className="flex items-center gap-3 border-b border-gray-100 bg-gray-50 p-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{user.name}</p>
            <p className="truncate text-xs text-ink-soft">{user.email}</p>
          </div>
        </div>

        <nav className="space-y-1 p-3">
          {NAV.map((item) => {
            const active =
              item.href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active ? 'bg-brand-50 text-brand-700' : 'text-ink hover:bg-gray-50'
                }`}
              >
                <Icon name={item.icon} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-gray-100 p-3">
          <button
            onClick={() => {
              logout();
              router.push('/');
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Sign out
          </button>
        </div>
      </aside>

      <section>{children}</section>
    </div>
  );
}
