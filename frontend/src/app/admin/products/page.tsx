'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import type { Product, Category } from '@/lib/types';
import { formatCurrency, num } from '@/lib/format';
import { MediaPicker } from '@/components/MediaPicker';

interface AttributeRow {
  key: string;
  value: string;
}

interface FormState {
  id?: string;
  name: string;
  category_id: string;
  price: string;
  compare_at_price: string;
  stock: string;
  sku: string;
  description: string;
  is_featured: boolean;
  is_active: boolean;
  images: string[];
  attributes: AttributeRow[];
}

const EMPTY: FormState = {
  name: '',
  category_id: '',
  price: '',
  compare_at_price: '',
  stock: '0',
  sku: '',
  description: '',
  is_featured: false,
  is_active: true,
  images: [],
  attributes: [],
};

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryFilter, setCategoryFilter] = useState(''); // category slug; '' = all
  const [statusFilter, setStatusFilter] = useState(''); // '' = all | 'active' | 'inactive'
  const [search, setSearch] = useState(''); // name / SKU search
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [form, setForm] = useState<FormState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  // Any active filter disables manual reorder (reindexing a subset would
  // corrupt the global display order).
  const filtersActive = !!(categoryFilter || statusFilter || search.trim() || minPrice || maxPrice);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ limit: '60' });
    if (categoryFilter) params.set('category', categoryFilter);
    if (statusFilter) params.set('is_active', statusFilter === 'active' ? 'true' : 'false');
    if (search.trim()) params.set('q', search.trim());
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    const [p, c] = await Promise.all([
      api.get<{ products: Product[] }>(`/products/admin/all?${params.toString()}`),
      api.get<{ categories: Category[] }>('/categories?all=true'),
    ]);
    setProducts(p.products);
    setCategories(c.categories);
  }, [categoryFilter, statusFilter, search, minPrice, maxPrice]);

  // Debounced so typing in search / price inputs doesn't fire a request per key.
  useEffect(() => {
    const t = setTimeout(() => {
      load().catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [load]);

  const clearFilters = () => {
    setCategoryFilter('');
    setStatusFilter('');
    setSearch('');
    setMinPrice('');
    setMaxPrice('');
  };

  const openCreate = () => {
    setError(null);
    setForm({ ...EMPTY });
  };

  const openEdit = (p: Product) => {
    setError(null);
    setForm({
      id: p.id,
      name: p.name,
      category_id: p.category_id || '',
      price: String(num(p.price)),
      compare_at_price: p.compare_at_price ? String(num(p.compare_at_price)) : '',
      stock: String(p.stock),
      sku: p.sku || '',
      description: p.description || '',
      is_featured: p.is_featured,
      is_active: p.is_active,
      images: (p.images && p.images.length ? p.images.map((i) => i.url) : p.primary_image ? [p.primary_image] : []),
      attributes: p.attributes
        ? Object.entries(p.attributes).map(([key, value]) => ({ key, value: String(value) }))
        : [],
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setError(null);
    const payload: Record<string, unknown> = {
      name: form.name,
      category_id: form.category_id || null,
      price: parseFloat(form.price),
      compare_at_price: form.compare_at_price ? parseFloat(form.compare_at_price) : null,
      stock: parseInt(form.stock, 10),
      sku: form.sku || null,
      description: form.description,
      is_featured: form.is_featured,
      is_active: form.is_active,
    };
    // Always send images so removals persist; first image is the primary.
    payload.images = form.images.map((url, i) => ({
      url,
      alt: form.name,
      is_primary: i === 0,
      sort_order: i,
    }));
    // Build attributes object from the editor rows (skip blank keys).
    payload.attributes = form.attributes.reduce<Record<string, string>>((acc, { key, value }) => {
      const k = key.trim();
      if (k) acc[k] = value.trim();
      return acc;
    }, {});
    try {
      let slug: string | undefined;
      if (form.id) {
        await api.patch(`/products/${form.id}`, payload);
        slug = products.find((p) => p.id === form.id)?.slug;
      } else {
        const res = await api.post<{ product: Product }>('/products', payload);
        slug = res?.product?.slug;
      }
      setForm(null);
      await load();
      revalidateStorefront(slug);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  // Ask Next.js to refresh the ISR-cached storefront pages immediately so
  // product edits (images, price, etc.) show up on the home + shop pages.
  const revalidateStorefront = (slug?: string) => {
    fetch('/api/revalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paths: ['/', '/products'], slug }),
    }).catch(() => {});
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this product?')) return;
    const slug = products.find((p) => p.id === id)?.slug;
    await api.del(`/products/${id}`);
    await load();
    revalidateStorefront(slug);
  };

  // Move a product up/down in the display order and persist the new order.
  const move = async (index: number, dir: -1 | 1) => {
    const j = index + dir;
    if (j < 0 || j >= products.length) return;
    const next = [...products];
    [next[index], next[j]] = [next[j], next[index]];
    // Optimistic reorder with refreshed #numbers, then persist.
    setProducts(next.map((p, i) => ({ ...p, sort_order: i })));
    try {
      await api.put('/products/reorder', { ids: next.map((p) => p.id) });
    } catch {
      await load(); // revert to server order on failure
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          {/* Search by name or SKU */}
          <div>
            <label htmlFor="prod-search" className="mb-1 block text-xs font-medium text-ink-soft">Search</label>
            <input
              id="prod-search"
              className="input w-56"
              placeholder="Name or SKU…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {/* Category */}
          <div>
            <label htmlFor="cat-filter" className="mb-1 block text-xs font-medium text-ink-soft">Category</label>
            <select
              id="cat-filter"
              className="input w-auto"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
          {/* Status */}
          <div>
            <label htmlFor="status-filter" className="mb-1 block text-xs font-medium text-ink-soft">Status</label>
            <select
              id="status-filter"
              className="input w-auto"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All status</option>
              <option value="active">Active</option>
              <option value="inactive">Hidden</option>
            </select>
          </div>
          {/* Price range */}
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-soft">Price range</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                className="input w-24"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
              />
              <span className="text-ink-soft">–</span>
              <input
                type="number"
                min="0"
                className="input w-24"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>
          </div>
          {filtersActive && (
            <button onClick={clearFilters} className="pb-2.5 text-sm text-brand-700 hover:underline">
              Clear filters
            </button>
          )}
        </div>
        <button onClick={openCreate} className="btn-primary">+ New product</button>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-100 text-ink-soft">
            <tr>
              <th className="p-3">Image</th>
              <th className="p-3">Name</th>
              <th className="p-3">Category</th>
              <th className="p-3">SKU</th>
              <th className="p-3">Price / Compare at</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Status</th>
              <th className="p-3">Order</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {products.map((p, i) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="p-3">
                  <div className="h-12 w-12 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                    {p.primary_image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.primary_image} alt={p.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-gray-300">-</div>
                    )}
                  </div>
                </td>
                <td className="p-3 font-medium">{p.name}</td>
                <td className="p-3 text-ink-soft">{p.category_name || '-'}</td>
                <td className="p-3 text-ink-soft">{p.sku || '-'}</td>
                <td className="p-3">
                  <span className="font-medium">{formatCurrency(num(p.price))}</span>
                  {p.compare_at_price ? (
                    <span className="ml-2 text-xs text-ink-soft line-through">
                      {formatCurrency(num(p.compare_at_price))}
                    </span>
                  ) : null}
                </td>
                <td className="p-3">{p.stock}</td>
                <td className="p-3">
                  <span className={`badge ${p.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                    {p.is_active ? 'Active' : 'Hidden'}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg bg-brand-50 px-2 text-xs font-bold text-brand-700">
                      #{i + 1}
                    </span>
                    <div className="flex flex-col">
                      <button
                        onClick={() => move(i, -1)}
                        disabled={i === 0 || filtersActive}
                        className="flex h-4 w-5 items-center justify-center text-ink-soft hover:text-brand-700 disabled:opacity-25"
                        aria-label="Move up"
                        title={filtersActive ? 'Clear filters to reorder' : 'Move up'}
                      >
                        ▲
                      </button>
                      <button
                        onClick={() => move(i, 1)}
                        disabled={i === products.length - 1 || filtersActive}
                        className="flex h-4 w-5 items-center justify-center text-ink-soft hover:text-brand-700 disabled:opacity-25"
                        aria-label="Move down"
                        title={filtersActive ? 'Clear filters to reorder' : 'Move down'}
                      >
                        ▼
                      </button>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-right">
                  <button onClick={() => openEdit(p)} className="text-brand-700 hover:underline">Edit</button>
                  <button onClick={() => remove(p.id)} className="ml-3 text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4">
          <form onSubmit={save} className="card my-8 w-full max-w-lg space-y-4 p-6">
            <h2 className="text-lg font-bold">{form.id ? 'Edit product' : 'New product'}</h2>
            {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <div>
              <label className="label">Name</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className="label">Category</label>
              <select className="input" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                <option value="">- None -</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="label">Price</label>
                <input type="number" step="0.01" className="input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
              </div>
              <div>
                <label className="label">Compare at</label>
                <input type="number" step="0.01" className="input" value={form.compare_at_price} onChange={(e) => setForm({ ...form, compare_at_price: e.target.value })} />
              </div>
              <div>
                <label className="label">Stock</label>
                <input type="number" className="input" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="label">SKU</label>
              <input className="input" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
            </div>
            <div>
              <label className="label">Images</label>
              <div className="flex flex-wrap gap-2">
                {form.images.map((url, i) => (
                  <div key={url} className="relative h-20 w-20 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" className="h-full w-full object-cover" />
                    {i === 0 && (
                      <span className="absolute left-0 top-0 bg-brand-600 px-1 text-[9px] font-semibold text-white">Main</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, images: form.images.filter((u) => u !== url) })}
                      className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-black/60 text-xs text-white"
                      aria-label="Remove image"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="flex h-20 w-20 flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 text-xs text-ink-soft hover:border-brand-400 hover:text-brand-600"
                >
                  <span className="text-xl leading-none">+</span>
                  Media
                </button>
              </div>
              <p className="mt-1 text-xs text-ink-soft">First image is the main thumbnail.</p>
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div>
              <label className="label">Attributes</label>
              <div className="space-y-2">
                {form.attributes.map((attr, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      className="input flex-1"
                      placeholder="Name (e.g. Type)"
                      value={attr.key}
                      onChange={(e) => {
                        const attributes = form.attributes.map((a, idx) =>
                          idx === i ? { ...a, key: e.target.value } : a
                        );
                        setForm({ ...form, attributes });
                      }}
                    />
                    <input
                      className="input flex-1"
                      placeholder="Value (e.g. USB-C)"
                      value={attr.value}
                      onChange={(e) => {
                        const attributes = form.attributes.map((a, idx) =>
                          idx === i ? { ...a, value: e.target.value } : a
                        );
                        setForm({ ...form, attributes });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm({ ...form, attributes: form.attributes.filter((_, idx) => idx !== i) })
                      }
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                      aria-label="Remove attribute"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setForm({ ...form, attributes: [...form.attributes, { key: '', value: '' }] })}
                className="mt-2 text-sm font-medium text-brand-700 hover:underline"
              >
                + Add attribute
              </button>
              <p className="mt-1 text-xs text-ink-soft">Shown as specifications on the product page.</p>
            </div>
            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} /> Featured
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Active
              </label>
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setForm(null)} className="btn-outline">Cancel</button>
              <button type="submit" className="btn-primary">Save</button>
            </div>
          </form>
        </div>
      )}

      {form && pickerOpen && (
        <MediaPicker
          multiple
          onClose={() => setPickerOpen(false)}
          onSelect={(urls) =>
            setForm((f) => (f ? { ...f, images: Array.from(new Set([...f.images, ...urls])) } : f))
          }
        />
      )}
    </div>
  );
}
