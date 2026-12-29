'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface FooterPage {
  id: string;
  slug: string;
  title: string;
}

export function Footer() {
  const [pages, setPages] = useState<FooterPage[]>([]);

  useEffect(() => {
    api
      .get<{ pages: FooterPage[] }>('/pages', { auth: false })
      // "about" is linked separately under Company, so keep it out of this list.
      .then((d) => setPages((d.pages || []).filter((p) => p.slug !== 'about')))
      .catch(() => setPages([]));
  }, []);

  return (
    <footer className="mt-16 border-t border-gray-100 bg-white">
      <div className="container-page grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 text-lg font-extrabold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">DD</span>
            Accessories
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            Premium lifestyle accessories, curated for everyday style.
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Shop</h4>
          <ul className="space-y-2 text-sm text-ink-soft">
            <li><Link href="/products" className="hover:text-brand-700">All Products</Link></li>
            <li><Link href="/products?featured=true" className="hover:text-brand-700">Featured</Link></li>
            <li><Link href="/products?sort=price_asc" className="hover:text-brand-700">Best Value</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Company</h4>
          <ul className="space-y-2 text-sm text-ink-soft">
            <li><Link href="/about" className="hover:text-brand-700">About Us</Link></li>
            <li><Link href="/contact" className="hover:text-brand-700">Contact Us</Link></li>
            <li><Link href="/dashboard/orders" className="hover:text-brand-700">Track orders</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Help &amp; Policies</h4>
          <ul className="space-y-2 text-sm text-ink-soft">
            {pages.length > 0 ? (
              pages.map((p) => (
                <li key={p.id}>
                  <Link href={`/pages/${p.slug}`} className="hover:text-brand-700">
                    {p.title}
                  </Link>
                </li>
              ))
            ) : (
              <li><span>Secure checkout via Razorpay</span></li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-100 py-6 text-center text-xs text-ink-soft">
        © {new Date().getFullYear()} DD Accessories. All rights reserved — auto-deploy OK.
      </div>
    </footer>
  );
}
