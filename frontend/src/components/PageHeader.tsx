import Link from 'next/link';
import type { ReactNode } from 'react';
import { TitleSync } from './TitleSync';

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
 * Unified editorial page header used across the storefront and account pages:
 * a soft gray band with a centered uppercase title, an optional subtitle, and
 * the breadcrumb trail centered below. `actions` and `children` (e.g. a step
 * indicator) render centered under the breadcrumb.
 *
 * By default the gray band is full-bleed - it breaks out of the page container
 * to span the full viewport width. Pass `bleed={false}` (used inside the
 * sidebar dashboard layout) to keep the band contained within its column.
 */
export function PageHeader({
  title,
  subtitle,
  crumbs = [],
  actions,
  children,
  bleed = true,
}: {
  title: string;
  subtitle?: string;
  crumbs?: Crumb[];
  actions?: ReactNode;
  children?: ReactNode;
  bleed?: boolean;
}) {
  const body = (
    <div className="text-center">
      <TitleSync title={title} />
      <h1 className="text-3xl font-extrabold uppercase tracking-tight sm:text-4xl lg:text-5xl">{title}</h1>
      {subtitle && (
        <p className="mt-3 text-sm uppercase tracking-[0.18em] text-ink-soft">{subtitle}</p>
      )}
      <div className="mt-4 flex justify-center">
        <Breadcrumbs crumbs={crumbs} current={title} />
      </div>
      {actions && <div className="mt-4 flex flex-wrap justify-center gap-3">{actions}</div>}
      {children}
    </div>
  );

  if (bleed) {
    return (
      <header className="mb-10 -mt-10 border-b border-gray-200 bg-gray-100 mx-[calc(50%-50vw)]">
        <div className="container-page py-12 sm:py-16">{body}</div>
      </header>
    );
  }

  return (
    <header className="mb-8 rounded-2xl border border-gray-200 bg-gray-100 px-5 py-10 sm:px-8">
      {body}
    </header>
  );
}
