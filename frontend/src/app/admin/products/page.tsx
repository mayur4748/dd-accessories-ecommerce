'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import type { Product, Category } from '@/lib/types';
import { formatCurrency, num } from '@/lib/format';
import { MediaPicker } from '@/components/MediaPicker';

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
};

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<FormState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const load = useCallback(async () => {
    const [p, c] = await Promise.all([
      api.get<{ products: Product[] }>('/products/admin/all?limit=60'),
      api.get<{ categories: Category[] }>('/categories?all=true'),
    ]);
    setProducts(p.products);
    setCategories(c.categories);
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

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
    try {
      if (form.id) await api.patch(`/products/${form.id}`, payload);
      else await api.post('/products', payload);
      setForm(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this product?')) return;
    await api.del(`/products/${id}`);
    await load();
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-end">
        <button onClick={openCreate} className="btn-primary">+ New product</button>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-100 text-ink-soft">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Price</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="p-3 font-medium">{p.name}</td>
                <td className="p-3">{formatCurrency(num(p.price))}</td>
                <td className="p-3">{p.stock}</td>
                <td className="p-3">
                  <span className={`badge ${p.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                    {p.is_active ? 'Active' : 'Hidden'}
                  </span>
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
                <option value="">— None —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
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
