'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useCallback } from 'react';
import type { Category } from '@/lib/types';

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

  return (
    <aside className="space-y-6">
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-soft">Category</h3>
        <ul className="space-y-1.5 text-sm">
          <li>
            <button
              onClick={() => setParam('category', null)}
              className={`hover:text-brand-700 ${!activeCategory ? 'font-semibold text-brand-700' : ''}`}
            >
              All products
            </button>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => setParam('category', c.slug)}
                className={`hover:text-brand-700 ${activeCategory === c.slug ? 'font-semibold text-brand-700' : ''}`}
              >
                {c.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-soft">Price (₹)</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            defaultValue={minPrice}
            placeholder="Min"
            className="input"
            onBlur={(e) => setParam('minPrice', e.target.value)}
          />
          <span className="text-ink-soft">—</span>
          <input
            type="number"
            defaultValue={maxPrice}
            placeholder="Max"
            className="input"
            onBlur={(e) => setParam('maxPrice', e.target.value)}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={inStock}
          onChange={(e) => setParam('inStock', e.target.checked ? 'true' : null)}
          className="h-4 w-4 rounded border-gray-300"
        />
        In stock only
      </label>

      <button onClick={() => router.push(pathname)} className="btn-outline w-full">
        Clear filters
      </button>
    </aside>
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
