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
 * Unified page header used across storefront and account pages: a soft gray
 * band with the title on one side and the breadcrumb trail (plus an optional
 * actions slot) on the other. `children` renders below (e.g. a step
 * indicator).
 *
 * By default the gray band is full-bleed — it breaks out of the page container
 * to span the full viewport width. Pass `bleed={false}` (used inside the
 * sidebar dashboard layout) to keep the band contained within its column.
 */
export function PageHeader({
  title,
  crumbs = [],
  actions,
  children,
  bleed = true,
}: {
  title: string;
  crumbs?: Crumb[];
  actions?: ReactNode;
  children?: ReactNode;
  bleed?: boolean;
}) {
  const body = (
    <>
      <TitleSync title={title} />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <div className="flex items-center gap-3">
          {actions}
          <Breadcrumbs crumbs={crumbs} current={title} />
        </div>
      </div>
      {children}
    </>
  );

  if (bleed) {
    return (
      <header className="mb-8 -mt-10 border-b border-gray-300 bg-gray-200 mx-[calc(50%-50vw)]">
        <div className="container-page py-7">{body}</div>
      </header>
    );
  }

  return (
    <header className="mb-8 rounded-2xl border border-gray-300 bg-gray-200 px-5 py-6 sm:px-8">
      {body}
    </header>
  );
}
