'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import type { Category } from '@/lib/types';
import { MediaPicker } from '@/components/MediaPicker';

export default function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<{
    id?: string;
    name: string;
    description: string;
    image_url: string;
    sort_order: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const load = useCallback(async () => {
    const c = await api.get<{ categories: Category[] }>('/categories?all=true');
    setCategories(c.categories);
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setError(null);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        image_url: form.image_url || null,
        sort_order: Number.isFinite(form.sort_order) ? form.sort_order : 0,
      };
      if (form.id) await api.patch(`/categories/${form.id}`, payload);
      else await api.post('/categories', payload);
      setForm(null);
      await load();
      revalidateStorefront();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  // Refresh ISR-cached storefront pages (home shows category tiles, shop shows
  // category filters) so a category image/name change shows up immediately.
  const revalidateStorefront = () => {
    fetch('/api/revalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paths: ['/', '/products'] }),
    }).catch(() => {});
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this category?')) return;
    await api.del(`/categories/${id}`);
    await load();
    revalidateStorefront();
  };

  // Move a category up/down in the display order and persist the new order.
  const move = async (index: number, dir: -1 | 1) => {
    const j = index + dir;
    if (j < 0 || j >= categories.length) return;
    const next = [...categories];
    [next[index], next[j]] = [next[j], next[index]];
    // Optimistic reorder with refreshed #numbers, then persist.
    setCategories(next.map((c, i) => ({ ...c, sort_order: i })));
    try {
      await api.put('/categories/reorder', { ids: next.map((c) => c.id) });
      revalidateStorefront();
    } catch {
      await load(); // revert to server order on failure
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-end">
        <button
          onClick={() => {
            setError(null);
            // Default the new category's order to the end of the list.
            const nextOrder = categories.reduce((m, c) => Math.max(m, c.sort_order ?? 0), 0) + 1;
            setForm({ name: '', description: '', image_url: '', sort_order: nextOrder });
          }}
          className="btn-primary"
        >
          + New category
        </button>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-100 text-ink-soft">
            <tr>
              <th className="p-3">Image</th>
              <th className="p-3">Name</th>
              <th className="p-3">Slug</th>
              <th className="p-3">Description</th>
              <th className="p-3">Order</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {categories.map((c, i) => (
              <tr key={c.id} className="hover:bg-gray-50">
                <td className="p-3">
                  <div className="h-12 w-12 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                    {c.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.image_url} alt={c.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-gray-300">—</div>
                    )}
                  </div>
                </td>
                <td className="p-3 font-medium">{c.name}</td>
                <td className="p-3 text-ink-soft">/{c.slug}</td>
                <td className="p-3 text-ink-soft">
                  <span className="line-clamp-1 max-w-xs">{c.description || '—'}</span>
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg bg-brand-50 px-2 text-xs font-bold text-brand-700">
                      #{c.sort_order ?? 0}
                    </span>
                    <div className="flex flex-col">
                      <button
                        onClick={() => move(i, -1)}
                        disabled={i === 0}
                        className="flex h-4 w-5 items-center justify-center text-ink-soft hover:text-brand-700 disabled:opacity-25"
                        aria-label="Move up"
                        title="Move up"
                      >
                        ▲
                      </button>
                      <button
                        onClick={() => move(i, 1)}
                        disabled={i === categories.length - 1}
                        className="flex h-4 w-5 items-center justify-center text-ink-soft hover:text-brand-700 disabled:opacity-25"
                        aria-label="Move down"
                        title="Move down"
                      >
                        ▼
                      </button>
                    </div>
                  </div>
                </td>
                <td className="p-3">
                  <span className={`badge ${c.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                    {c.is_active ? 'Active' : 'Hidden'}
                  </span>
                </td>
                <td className="p-3 text-right">
                  <button
                    onClick={() => {
                      setError(null);
                      setForm({
                        id: c.id,
                        name: c.name,
                        description: c.description || '',
                        image_url: c.image_url || '',
                        sort_order: c.sort_order ?? 0,
                      });
                    }}
                    className="text-brand-700 hover:underline"
                  >
                    Edit
                  </button>
                  <button onClick={() => remove(c.id)} className="ml-3 text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4">
          <form onSubmit={save} className="card my-8 w-full max-w-md space-y-4 p-6">
            <h2 className="text-lg font-bold">{form.id ? 'Edit category' : 'New category'}</h2>
            {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <div>
              <label className="label">Name</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className="label">Image</label>
              <div className="flex items-center gap-3">
                {form.image_url ? (
                  <div className="relative h-20 w-20 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={form.image_url} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, image_url: '' })}
                      className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-black/60 text-xs text-white"
                      aria-label="Remove image"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="flex h-20 w-20 flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 text-xs text-ink-soft hover:border-brand-400 hover:text-brand-600"
                  >
                    <span className="text-xl leading-none">+</span>
                    Media
                  </button>
                )}
                {form.image_url && (
                  <button type="button" onClick={() => setPickerOpen(true)} className="btn-outline">
                    Change
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div>
              <label className="label">Display order</label>
              <input
                type="number"
                className="input"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
              />
              <p className="mt-1 text-xs text-ink-soft">
                Lower numbers appear first on the storefront. Categories with the same number are ordered by name.
              </p>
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
          onClose={() => setPickerOpen(false)}
          onSelect={(urls) => setForm((f) => (f ? { ...f, image_url: urls[0] } : f))}
        />
      )}
    </div>
  );
}
