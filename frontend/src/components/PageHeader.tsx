import Link from 'next/link';
import type { ReactNode } from 'react';

export interface Crumb {
  label: string;
  href?: string;
}

/**
 * Breadcrumb trail. "Home" is prepended automatically; pass only the
 * ancestor crumbs. The current page (`current`) renders as plain text.
 */
export function Breadcrumbs({ crumbs = [], current }: { crumbs?: Crumb[]; current?: string }) {
  const links: Crumb[] = [{ label: 'Home', href: '/' }, ...crumbs];
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
      {links.map((c, i) => (
        <span key={`${c.label}-${i}`}>
          {c.href ? (
            <Link href={c.href} className="hover:text-brand-700">
              {c.label}
            </Link>
          ) : (
            <span>{c.label}</span>
          )}
          {(i < links.length - 1 || current) && <span className="mx-2 text-gray-300">/</span>}
        </span>
      ))}
      {current && <span className="text-ink">{current}</span>}
    </nav>
  );
}

/**
 * Unified page header used across storefront and account pages:
 * breadcrumb trail, title, optional subtitle, and an optional actions slot
 * on the right. `children` renders below (e.g. a step indicator).
 */
export function PageHeader({
  title,
  subtitle,
  crumbs = [],
  actions,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  crumbs?: Crumb[];
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-8 border-b border-gray-100 pb-6">
      <Breadcrumbs crumbs={crumbs} current={title} />
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
          {subtitle && <div className="mt-2 text-ink-soft">{subtitle}</div>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  );
}
