'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import type { Category } from '@/lib/types';

export default function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<{ id?: string; name: string; description: string; image_url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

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
      const payload = { name: form.name, description: form.description, image_url: form.image_url || null };
      if (form.id) await api.patch(`/categories/${form.id}`, payload);
      else await api.post('/categories', payload);
      setForm(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this category?')) return;
    await api.del(`/categories/${id}`);
    await load();
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Categories</h1>
        <button onClick={() => { setError(null); setForm({ name: '', description: '', image_url: '' }); }} className="btn-primary">
          + New category
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <div key={c.id} className="card p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold">{c.name}</p>
                <p className="text-xs text-ink-soft">/{c.slug}</p>
              </div>
              <span className={`badge ${c.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                {c.is_active ? 'Active' : 'Hidden'}
              </span>
            </div>
            {c.description && <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{c.description}</p>}
            <div className="mt-3 flex gap-3 text-sm">
              <button onClick={() => { setError(null); setForm({ id: c.id, name: c.name, description: c.description || '', image_url: c.image_url || '' }); }} className="text-brand-700 hover:underline">
                Edit
              </button>
              <button onClick={() => remove(c.id)} className="text-red-600 hover:underline">Delete</button>
            </div>
          </div>
        ))}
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
              <label className="label">Image URL</label>
              <input className="input" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setForm(null)} className="btn-outline">Cancel</button>
              <button type="submit" className="btn-primary">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
