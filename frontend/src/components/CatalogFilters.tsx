'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type { Category } from '@/lib/types';

// Preset price buckets (set minPrice/maxPrice). Single-select.
const PRICE_RANGES = [
  { key: 'u500', label: 'Under ₹500', min: '', max: '500' },
  { key: '500-1500', label: '₹500 – ₹1,500', min: '500', max: '1500' },
  { key: '1500-3000', label: '₹1,500 – ₹3,000', min: '1500', max: '3000' },
  { key: 'o3000', label: 'Over ₹3,000', min: '3000', max: '' },
];

/**
 * Shop filters as a modal drawer: a "Filters" trigger button plus an overlay
 * panel with Category / Price / Availability. Selections are staged locally
 * and committed to the URL on "Apply".
 */
export function FilterModal({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false); // drives the slide/fade transition

  // Staged (pending) selections.
  const [category, setCategory] = useState('');
  const [priceKey, setPriceKey] = useState('');
  const [inStock, setInStock] = useState(false);

  // Seed the staged state from the URL each time the modal opens.
  useEffect(() => {
    if (!open) return;
    const min = params.get('minPrice') || '';
    const max = params.get('maxPrice') || '';
    setCategory(params.get('category') || '');
    setPriceKey(PRICE_RANGES.find((r) => r.min === min && r.max === max)?.key || '');
    setInStock(params.get('inStock') === 'true');
  }, [open, params]);

  // Trigger the slide-in on the frame after the panel mounts.
  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, [open]);

  // Animate out first, then unmount.
  const close = useCallback(() => {
    setVisible(false);
    setTimeout(() => setOpen(false), 300);
  }, []);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  const urlActive =
    (params.get('category') ? 1 : 0) +
    (params.get('minPrice') || params.get('maxPrice') ? 1 : 0) +
    (params.get('inStock') === 'true' ? 1 : 0);

  const pendingCount = (category ? 1 : 0) + (priceKey ? 1 : 0) + (inStock ? 1 : 0);

  const apply = () => {
    const next = new URLSearchParams(params.toString());
    if (category) next.set('category', category);
    else next.delete('category');

    const r = PRICE_RANGES.find((x) => x.key === priceKey);
    if (r?.min) next.set('minPrice', r.min);
    else next.delete('minPrice');
    if (r?.max) next.set('maxPrice', r.max);
    else next.delete('maxPrice');

    if (inStock) next.set('inStock', 'true');
    else next.delete('inStock');

    next.delete('page');
    router.push(`${pathname}?${next.toString()}`);
    close();
  };

  const clear = () => {
    setCategory('');
    setPriceKey('');
    setInStock(false);
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold uppercase tracking-wide text-ink transition hover:border-ink"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 5h18M6 12h12M10 19h4" />
        </svg>
        Filters
        {urlActive > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-xs text-white">
            {urlActive}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] flex" role="dialog" aria-modal="true" aria-label="Filters">
          <div
            className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${visible ? 'opacity-100' : 'opacity-0'}`}
            onClick={close}
          />
          <div
            className={`relative z-10 flex h-full w-[420px] max-w-[90vw] flex-col rounded-r-2xl bg-white shadow-2xl transition-transform duration-300 ease-out ${
              visible ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <h2 className="text-lg font-bold uppercase tracking-wide">Filters</h2>
              <button
                onClick={close}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-ink transition hover:bg-gray-200"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <FilterSection title="Category">
                {categories.map((c) => (
                  <CheckRow
                    key={c.id}
                    checked={category === c.slug}
                    onChange={() => setCategory(category === c.slug ? '' : c.slug)}
                    label={c.name}
                  />
                ))}
              </FilterSection>

              <FilterSection title="Price">
                {PRICE_RANGES.map((r) => (
                  <CheckRow
                    key={r.key}
                    checked={priceKey === r.key}
                    onChange={() => setPriceKey(priceKey === r.key ? '' : r.key)}
                    label={r.label}
                  />
                ))}
              </FilterSection>

              <FilterSection title="Availability">
                <CheckRow checked={inStock} onChange={() => setInStock(!inStock)} label="In stock only" />
              </FilterSection>
            </div>

            {/* Footer */}
            <div className="flex items-center gap-3 border-t border-gray-100 px-6 py-4">
              <button
                onClick={clear}
                className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold uppercase tracking-wide text-ink transition hover:bg-gray-50"
              >
                Clear
              </button>
              <button
                onClick={apply}
                className="flex-1 rounded-xl bg-black px-5 py-3 text-sm font-semibold uppercase tracking-wide text-white transition hover:bg-black/85"
              >
                Apply ({pendingCount})
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-gray-100 py-5 first:border-t-0 first:pt-0">
      <h3 className="mb-3 text-sm font-bold uppercase tracking-wide">{title}</h3>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function CheckRow({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-lg py-1.5 text-sm hover:text-brand-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-200"
      />
      {label}
    </label>
  );
}

export function SortSelect() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get('sort') || 'manual';

  const onChange = useCallback(
    (value: string) => {
      const next = new URLSearchParams(params.toString());
      next.set('sort', value);
      next.delete('page');
      router.push(`${pathname}?${next.toString()}`);
    },
    [params, pathname, router],
  );

  return (
    <select value={current} onChange={(e) => onChange(e.target.value)} className="input w-auto">
      <option value="manual">Recommended</option>
      <option value="newest">Newest</option>
      <option value="price_asc">Price: Low to High</option>
      <option value="price_desc">Price: High to Low</option>
      <option value="name">Name A–Z</option>
    </select>
  );
}
