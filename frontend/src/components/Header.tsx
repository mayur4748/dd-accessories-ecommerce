'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { useWishlist } from '@/store/wishlist';

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/products', label: 'Shop' },
  { href: '/about', label: 'About Us' },
  { href: '/contact', label: 'Contact Us' },
];

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const cart = useCart((s) => s.cart);
  const wishlist = useWishlist((s) => s.items);
  const [q, setQ] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [brand, setBrand] = useState<{ logo_url: string; site_name: string }>({ logo_url: '', site_name: '' });

  useEffect(() => {
    api
      .get<{ settings: any }>('/settings/public', { auth: false })
      .then((d) => {
        const g = d.settings?.general;
        if (g) setBrand({ logo_url: g.logo_url || '', site_name: g.site_name || '' });
      })
      .catch(() => {});
  }, []);

  const cartCount = cart?.summary.itemCount || 0;

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setMobileOpen(false);
    setSearchOpen(false);
    router.push(`/products?q=${encodeURIComponent(q)}`);
  };

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur">
      {/* Single editorial row: left wordmark · centered uppercase nav · right actions */}
      <div className="container-page grid h-16 grid-cols-[auto_1fr_auto] items-center gap-4">
        {/* Left: mobile menu toggle + brand */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="btn-ghost -ml-2 md:hidden"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <Link href="/" className="flex items-center gap-2" aria-label={brand.site_name || 'DD Accessories'}>
            {brand.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brand.logo_url} alt={brand.site_name || 'DD Accessories'} className="h-9 w-auto object-contain" />
            ) : (
              <>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-extrabold text-white">
                  DD
                </span>
                <span className="text-lg font-extrabold uppercase tracking-tight">
                  {brand.site_name ? brand.site_name.replace(/^DD\s*/i, '') : 'Accessories'}
                </span>
              </>
            )}
          </Link>
        </div>

        {/* Center: desktop nav */}
        <nav className="hidden items-center justify-center gap-9 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-xs font-semibold uppercase tracking-[0.18em] transition-colors hover:text-brand-700 ${
                isActive(item.href) ? 'text-brand-700' : 'text-ink'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right: actions */}
        <div className="flex items-center justify-end gap-0.5 sm:gap-1">
          <button
            onClick={() => setSearchOpen((o) => !o)}
            className="btn-ghost"
            aria-label="Search"
            aria-expanded={searchOpen}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
            </svg>
          </button>

          <Link href="/wishlist" className="relative btn-ghost" aria-label="Wishlist">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 10-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 000-7.78z" />
            </svg>
            {wishlist.length > 0 && (
              <span className="absolute -right-0 -top-0 flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-[10px] text-white">
                {wishlist.length}
              </span>
            )}
          </Link>

          <Link href="/cart" className="relative btn-ghost" aria-label="Cart">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.3 2.3c-.6.6-.2 1.7.7 1.7H17m0 0a2 2 0 100 4 2 2 0 000-4zm-9 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            {cartCount > 0 && (
              <span className="absolute -right-0 -top-0 flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-[10px] text-white">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="relative ml-1">
              <button onClick={() => setMenuOpen((o) => !o)} className="btn-outline">
                {user.name.split(' ')[0]} ▾
              </button>
              {menuOpen && (
                <div
                  className="absolute right-0 mt-2 w-48 overflow-hidden rounded-lg border border-gray-100 bg-white shadow-card"
                  onMouseLeave={() => setMenuOpen(false)}
                >
                  <Link href="/dashboard" className="block px-4 py-2.5 text-sm hover:bg-gray-50" onClick={() => setMenuOpen(false)}>
                    My Account
                  </Link>
                  <Link href="/dashboard/orders" className="block px-4 py-2.5 text-sm hover:bg-gray-50" onClick={() => setMenuOpen(false)}>
                    My Orders
                  </Link>
                  {user.role === 'admin' && (
                    <Link href="/admin" className="block px-4 py-2.5 text-sm font-medium text-brand-700 hover:bg-gray-50" onClick={() => setMenuOpen(false)}>
                      Admin Panel
                    </Link>
                  )}
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                      router.push('/');
                    }}
                    className="block w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-gray-50"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="btn-primary ml-1 hidden sm:inline-flex">
              Sign in
            </Link>
          )}
        </div>
      </div>

      {/* Search row - toggled from the search icon (desktop & mobile) */}
      {searchOpen && (
        <div className="border-t border-gray-100 bg-white">
          <div className="container-page py-3">
            <form onSubmit={onSearch} className="relative mx-auto max-w-2xl">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search products…"
                className="input pl-10"
                aria-label="Search products"
                autoFocus
              />
              <svg className="absolute left-3 top-3 h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
              </svg>
            </form>
          </div>
        </div>
      )}

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-gray-100 bg-white md:hidden">
          <div className="container-page space-y-3 py-4">
            <form onSubmit={onSearch} className="relative">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search products…"
                className="input"
                aria-label="Search products"
              />
            </form>
            <div className="flex flex-col">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2.5 text-sm font-semibold uppercase tracking-wide hover:bg-gray-50 ${
                    isActive(item.href) ? 'text-brand-700' : 'text-ink'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              {!user && (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1 rounded-lg px-3 py-2.5 text-sm font-semibold uppercase tracking-wide text-brand-700 hover:bg-gray-50"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
