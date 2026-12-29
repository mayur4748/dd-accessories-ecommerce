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
    {
      label: 'YouTube',
      href: 'https://youtube.com',
      path: 'M23.5 6.2a3 3 0 0 0-2.11-2.12C19.5 3.56 12 3.56 12 3.56s-7.5 0-9.39.52A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.11 2.12c1.89.52 9.39.52 9.39.52s7.5 0 9.39-.52a3 3 0 0 0 2.11-2.12A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8ZM9.6 15.57V8.43L15.82 12 9.6 15.57Z',
    },
    {
      label: 'LinkedIn',
      href: 'https://linkedin.com',
      path: 'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.42v1.56h.05a3.75 3.75 0 0 1 3.37-1.85c3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14Zm1.78 13.02H3.55V9h3.57v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z',
    },
    {
      label: 'WhatsApp',
      href: 'https://wa.me/910000000000',
      path: 'M.06 24l1.68-6.15a11.86 11.86 0 0 1-1.59-5.95C.15 5.34 5.5 0 12.08 0a11.82 11.82 0 0 1 8.42 3.5 11.82 11.82 0 0 1 3.48 8.42c-.01 6.57-5.35 11.92-11.92 11.92a11.9 11.9 0 0 1-5.7-1.45L.06 24ZM6.6 20.2c1.67.99 3.27 1.58 5.48 1.58 5.46 0 9.9-4.44 9.91-9.9a9.86 9.86 0 0 0-2.9-7.01 9.82 9.82 0 0 0-7-2.9c-5.47 0-9.91 4.44-9.91 9.9 0 2.09.55 3.65 1.47 5.29l-.99 3.63 3.93-1.03Zm11.4-4.9c-.07-.12-.26-.2-.55-.34-.29-.15-1.7-.84-1.96-.93-.26-.1-.46-.15-.65.14-.19.29-.74.93-.9 1.12-.17.19-.33.21-.62.07-.29-.15-1.22-.45-2.33-1.44-.86-.77-1.44-1.72-1.61-2-.17-.3-.02-.45.13-.6.13-.13.29-.33.43-.5.15-.17.19-.29.29-.48.1-.19.05-.36-.02-.5-.07-.15-.65-1.57-.9-2.15-.24-.56-.48-.48-.65-.49l-.56-.01c-.19 0-.5.07-.77.36-.26.29-1 .98-1 2.4 0 1.41 1.03 2.78 1.17 2.97.14.19 2.02 3.08 4.9 4.32.68.3 1.22.47 1.63.6.69.22 1.31.19 1.8.11.55-.08 1.7-.69 1.94-1.36.24-.67.24-1.24.17-1.36Z',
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
