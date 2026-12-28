'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useCallback } from 'react';
import type { Category } from '@/lib/types';

/**
 * Polished left-sidebar filters for the shop page.
 * Category list + price range + in-stock toggle, with removable active-filter
 * chips at the top so applied filters are always visible.
 */
export function CatalogFilters({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const setParam = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(params.toString());
      if (value === null || value === '') next.delete(key);
      else next.set(key, value);
      next.delete('page'); // reset pagination on filter change
      router.push(`${pathname}?${next.toString()}`);
    },
    [params, pathname, router]
  );

  const activeCategory = params.get('category') || '';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';
  const inStock = params.get('inStock') === 'true';

  const hasActive = Boolean(activeCategory || minPrice || maxPrice || inStock);
  const activeCategoryName = categories.find((c) => c.slug === activeCategory)?.name;

  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Filters</h2>
          {hasActive && (
            <button
              onClick={() => router.push(pathname)}
              className="text-sm font-medium text-brand-700 hover:text-brand-800 hover:underline"
            >
              Clear all
            </button>
          )}
        </div>

        {/* Active chips */}
        {hasActive && (
          <div className="mt-4 flex flex-wrap gap-2">
            {activeCategory && (
              <Chip onRemove={() => setParam('category', null)}>
                {activeCategoryName || activeCategory}
              </Chip>
            )}
            {minPrice && <Chip onRemove={() => setParam('minPrice', null)}>Min ₹{minPrice}</Chip>}
            {maxPrice && <Chip onRemove={() => setParam('maxPrice', null)}>Max ₹{maxPrice}</Chip>}
            {inStock && <Chip onRemove={() => setParam('inStock', null)}>In stock</Chip>}
          </div>
        )}

        {/* Category */}
        <Section title="Category">
          <ul className="space-y-1">
            <li>
              <CategoryItem active={!activeCategory} onClick={() => setParam('category', null)}>
                All products
              </CategoryItem>
            </li>
            {categories.map((c) => (
              <li key={c.id}>
                <CategoryItem
                  active={activeCategory === c.slug}
                  onClick={() => setParam('category', c.slug)}
                >
                  {c.name}
                </CategoryItem>
              </li>
            ))}
          </ul>
        </Section>

        {/* Price */}
        <Section title="Price range">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-soft">
                ₹
              </span>
              <input
                type="number"
                defaultValue={minPrice}
                placeholder="Min"
                aria-label="Minimum price"
                className="input pl-7"
                onBlur={(e) => setParam('minPrice', e.target.value)}
              />
            </div>
            <span className="text-ink-soft">—</span>
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-soft">
                ₹
              </span>
              <input
                type="number"
                defaultValue={maxPrice}
                placeholder="Max"
                aria-label="Maximum price"
                className="input pl-7"
                onBlur={(e) => setParam('maxPrice', e.target.value)}
              />
            </div>
          </div>
        </Section>

        {/* Availability */}
        <Section title="Availability">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => setParam('inStock', e.target.checked ? 'true' : null)}
              className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-200"
            />
            In stock only
          </label>
        </Section>
      </div>
    </aside>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5 border-t border-gray-100 pt-5">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-soft">{title}</h3>
      {children}
    </div>
  );
}

function CategoryItem({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
        active
          ? 'bg-brand-50 font-semibold text-brand-700'
          : 'text-ink hover:bg-gray-50 hover:text-brand-700'
      }`}
    >
      {children}
    </button>
  );
}

function Chip({ onRemove, children }: { onRemove: () => void; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 py-1 pl-3 pr-2 text-sm text-brand-700">
      {children}
      <button
        onClick={onRemove}
        aria-label="Remove filter"
        className="flex h-4 w-4 items-center justify-center rounded-full text-brand-500 hover:bg-brand-200 hover:text-brand-800"
      >
        ×
      </button>
    </span>
  );
}

export function SortSelect() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get('sort') || 'newest';

  const onChange = (value: string) => {
    const next = new URLSearchParams(params.toString());
    next.set('sort', value);
    next.delete('page');
    router.push(`${pathname}?${next.toString()}`);
  };

  return (
    <select value={current} onChange={(e) => onChange(e.target.value)} className="input w-auto">
      <option value="newest">Newest</option>
      <option value="price_asc">Price: Low to High</option>
      <option value="price_desc">Price: High to Low</option>
      <option value="rating">Top rated</option>
      <option value="name">Name A–Z</option>
    </select>
  );
}
