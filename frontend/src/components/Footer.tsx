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

  const social = [
    {
      label: 'Instagram',
      href: 'https://instagram.com',
      path: 'M12 2.2c3.2 0 3.6 0 4.8.07 1.2.06 1.8.25 2.2.42.56.22.96.48 1.38.9.42.42.68.82.9 1.38.17.4.36 1 .42 2.2.07 1.2.07 1.6.07 4.8s0 3.6-.07 4.8c-.06 1.2-.25 1.8-.42 2.2a3.7 3.7 0 0 1-.9 1.38 3.7 3.7 0 0 1-1.38.9c-.4.17-1 .36-2.2.42-1.2.07-1.6.07-4.8.07s-3.6 0-4.8-.07c-1.2-.06-1.8-.25-2.2-.42a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.17-.4-.36-1-.42-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.07-4.8c.06-1.2.25-1.8.42-2.2.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.4-.17 1-.36 2.2-.42C8.4 2.2 8.8 2.2 12 2.2Zm0 3.2a6.6 6.6 0 1 0 0 13.2 6.6 6.6 0 0 0 0-13.2Zm0 10.9a4.3 4.3 0 1 1 0-8.6 4.3 4.3 0 0 1 0 8.6Zm6.8-11.1a1.54 1.54 0 1 1-3.08 0 1.54 1.54 0 0 1 3.08 0Z',
    },
    {
      label: 'Facebook',
      href: 'https://facebook.com',
      path: 'M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.1 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z',
    },
    {
      label: 'X',
      href: 'https://x.com',
      path: 'M18.24 2.25h3.3l-7.22 8.26 8.5 11.24h-6.66l-5.22-6.82-5.96 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.01 4.13H5.04l12.04 15.64Z',
    },
  ];

  return (
    <footer className="relative mt-16 overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-ink text-white">
      {/* Soft brand glows for depth */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 right-0 h-72 w-72 rounded-full bg-brand-400/10 blur-3xl" />

      <div className="container-page relative grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 text-lg font-extrabold">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-brand-800 shadow-lg shadow-black/20">
              DD
            </span>
            Accessories
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">
            Premium lifestyle accessories, curated for everyday style.
          </p>
          <div className="mt-5 flex gap-3">
            {social.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/5 text-white/80 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/15 hover:text-white"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d={s.path} />
                </svg>
              </a>
            ))}
          </div>
        </div>

        <div>
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white/90">Shop</h4>
          <ul className="space-y-2.5 text-sm text-white/70">
            <li><FooterLink href="/products">All Products</FooterLink></li>
            <li><FooterLink href="/products?featured=true">Featured</FooterLink></li>
            <li><FooterLink href="/products?sort=price_asc">Best Value</FooterLink></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white/90">Company</h4>
          <ul className="space-y-2.5 text-sm text-white/70">
            <li><FooterLink href="/about">About Us</FooterLink></li>
            <li><FooterLink href="/contact">Contact Us</FooterLink></li>
            <li><FooterLink href="/dashboard/orders">Track orders</FooterLink></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white/90">Help &amp; Policies</h4>
          <ul className="space-y-2.5 text-sm text-white/70">
            {pages.length > 0 ? (
              pages.map((p) => (
                <li key={p.id}>
                  <FooterLink href={`/pages/${p.slug}`}>{p.title}</FooterLink>
                </li>
              ))
            ) : (
              <li><span className="text-white/60">Secure checkout via Razorpay</span></li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-6 text-xs text-white/60 sm:flex-row">
          <span>© {new Date().getFullYear()} DD Accessories. All rights reserved.</span>
          <span className="flex items-center gap-2">
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Secure checkout via Razorpay
          </span>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-1.5 transition-colors duration-200 hover:text-white"
    >
      <span className="h-px w-0 bg-white transition-all duration-300 group-hover:w-3" />
      {children}
    </Link>
  );
}
