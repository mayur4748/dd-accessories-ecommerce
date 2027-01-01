'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { SOCIAL_ICON_MAP } from '@/lib/socialIcons';

interface FooterPage {
  id: string;
  slug: string;
  title: string;
}

interface SocialLink {
  platform: string;
  href: string;
  enabled?: boolean;
}

export function Footer() {
  const [pages, setPages] = useState<FooterPage[]>([]);
  const [social, setSocial] = useState<SocialLink[]>([]);

  useEffect(() => {
    api
      .get<{ pages: FooterPage[] }>('/pages', { auth: false })
      // "about" is linked separately under Company, so keep it out of this list.
      .then((d) => setPages((d.pages || []).filter((p) => p.slug !== 'about')))
      .catch(() => setPages([]));

    api
      .get<{ settings: any }>('/settings/public', { auth: false })
      .then((d) => {
        const links = d.settings?.general?.social_links;
        if (Array.isArray(links)) setSocial(links);
      })
      .catch(() => {});
  }, []);

  // Only render links that are enabled, have a URL, and map to a known icon.
  const visibleSocial = social.filter(
    (s) => s.enabled !== false && s.href && SOCIAL_ICON_MAP[s.platform],
  );

  return (
    <footer className="relative mt-16 overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-ink text-white">
      {/* Soft brand glows for depth */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 right-0 h-72 w-72 rounded-full bg-brand-400/10 blur-3xl" />

      <div className="container-page relative py-12 sm:py-14">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_2fr] lg:gap-16">
          {/* Brand + tagline + socials */}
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
            {visibleSocial.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-3">
                {visibleSocial.map((s) => {
                  const icon = SOCIAL_ICON_MAP[s.platform];
                  return (
                    <a
                      key={s.platform}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={icon.label}
                      className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/5 text-white/80 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/15 hover:text-white"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d={icon.path} />
                      </svg>
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Link groups - compact multi-column block so the footer stays short
              on phones (2 cols) and reads cleanly on wider screens (3 cols). */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
            <FooterColumn title="Shop">
              <li><FooterLink href="/products">All Products</FooterLink></li>
              <li><FooterLink href="/products?featured=true">Featured</FooterLink></li>
              <li><FooterLink href="/products?sort=price_asc">Best Value</FooterLink></li>
            </FooterColumn>

            <FooterColumn title="Company">
              <li><FooterLink href="/about">About Us</FooterLink></li>
              <li><FooterLink href="/contact">Contact Us</FooterLink></li>
              <li><FooterLink href="/dashboard/orders">Track orders</FooterLink></li>
            </FooterColumn>

            <FooterColumn title="Help & Policies">
              {pages.length > 0 ? (
                pages.map((p) => (
                  <li key={p.id}>
                    <FooterLink href={`/pages/${p.slug}`}>{p.title}</FooterLink>
                  </li>
                ))
              ) : (
                <li><span className="text-white/60">Secure checkout via Razorpay</span></li>
              )}
            </FooterColumn>
          </div>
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

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white/90">{title}</h4>
      <ul className="space-y-2.5 text-sm text-white/70">{children}</ul>
    </div>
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
