'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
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

  const cartCount = cart?.summary.itemCount || 0;

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setMobileOpen(false);
    router.push(`/products?q=${encodeURIComponent(q)}`);
  };

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur">
      {/* Top row */}
      <div className="container-page flex h-16 items-center gap-4">
        {/* Mobile menu toggle */}
        <button
          onClick={() => setMobileOpen((o) => !o)}
          className="btn-ghost -ml-2 md:hidden"
          aria-label="Toggle menu"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">DD</span>
          <span className="hidden sm:inline">Accessories</span>
        </Link>

        <form onSubmit={onSearch} className="relative hidden flex-1 lg:block">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search watches, bags, sunglasses…"
            className="input pl-10"
            aria-label="Search products"
          />
          <svg className="absolute left-3 top-3 h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
          </svg>
        </form>

        <nav className="ml-auto flex items-center gap-1 sm:gap-2">
          <Link href="/wishlist" className="relative btn-ghost" aria-label="Wishlist">
            ♥
            {wishlist.length > 0 && (
              <span className="absolute -right-0 -top-0 flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-[10px] text-white">
                {wishlist.length}
              </span>
            )}
          </Link>

          <Link href="/cart" className="relative btn-ghost" aria-label="Cart">
            🛒
            {cartCount > 0 && (
              <span className="absolute -right-0 -top-0 flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-[10px] text-white">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="relative">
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
            <Link href="/login" className="btn-primary">
              Sign in
            </Link>
          )}
        </nav>
      </div>

      {/* Desktop nav row */}
      <nav className="hidden border-t border-gray-100 md:block">
        <div className="container-page flex h-11 items-center gap-6">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-sm font-medium transition-colors hover:text-brand-700 ${
                isActive(item.href) ? 'text-brand-700' : 'text-ink'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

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
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-gray-50 ${
                    isActive(item.href) ? 'text-brand-700' : 'text-ink'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
