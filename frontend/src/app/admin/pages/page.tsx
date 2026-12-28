'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Page } from '@/lib/types';
import { formatDate } from '@/lib/format';

interface FormState {
  id?: string;
  title: string;
  slug: string;
  content: string;
  meta_title: string;
  meta_description: string;
  is_published: boolean;
  sort_order: string;
}

const EMPTY: FormState = {
  title: '',
  slug: '',
  content: '',
  meta_title: '',
  meta_description: '',
  is_published: true,
  sort_order: '0',
};

export default function AdminPages() {
  const [pages, setPages] = useState<Page[]>([]);
  const [form, setForm] = useState<FormState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const data = await api.get<{ pages: Page[] }>('/pages/admin/all');
    setPages(data.pages);
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const openCreate = () => {
    setError(null);
    setForm({ ...EMPTY });
  };

  const openEdit = (p: Page) => {
    setError(null);
    setForm({
      id: p.id,
      title: p.title,
      slug: p.slug,
      content: p.content || '',
      meta_title: p.meta_title || '',
      meta_description: p.meta_description || '',
      is_published: p.is_published,
      sort_order: String(p.sort_order ?? 0),
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setError(null);
    const payload: Record<string, unknown> = {
      title: form.title,
      slug: form.slug || undefined,
      content: form.content,
      meta_title: form.meta_title || null,
      meta_description: form.meta_description || null,
      is_published: form.is_published,
      sort_order: parseInt(form.sort_order, 10) || 0,
    };
    try {
      if (form.id) await api.patch(`/pages/${form.id}`, payload);
      else await api.post('/pages', payload);
      setForm(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this page?')) return;
    await api.del(`/pages/${id}`);
    await load();
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <p className="text-sm text-ink-soft">Content pages shown on the storefront (Privacy, Terms, FAQ…).</p>
        <button onClick={openCreate} className="btn-primary">+ New page</button>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-100 text-ink-soft">
            <tr>
              <th className="p-3">Title</th>
              <th className="p-3">Slug</th>
              <th className="p-3">Status</th>
              <th className="p-3">Updated</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {pages.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="p-3 font-medium">{p.title}</td>
                <td className="p-3 text-ink-soft">/pages/{p.slug}</td>
                <td className="p-3">
                  <span className={`badge ${p.is_published ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                    {p.is_published ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td className="p-3 text-ink-soft">{formatDate(p.updated_at)}</td>
                <td className="p-3 text-right">
                  <a href={`/pages/${p.slug}`} target="_blank" rel="noreferrer" className="text-ink-soft hover:underline">
                    View
                  </a>
                  <button onClick={() => openEdit(p)} className="ml-3 text-brand-700 hover:underline">Edit</button>
                  <button onClick={() => remove(p.id)} className="ml-3 text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
            {pages.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-ink-soft">No pages yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4">
          <form onSubmit={save} className="card my-8 w-full max-w-2xl space-y-4 p-6">
            <h2 className="text-lg font-bold">{form.id ? 'Edit page' : 'New page'}</h2>
            {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Title</label>
                <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div>
                <label className="label">Slug</label>
                <input className="input" value={form.slug} placeholder="auto from title" onChange={(e) => setForm({ ...form, slug: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="label">Content (HTML)</label>
              <textarea
                className="input font-mono text-xs"
                rows={12}
                spellCheck={false}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder="<p>Your content…</p>\n<h2>Section</h2>"
              />
              <p className="mt-1 text-xs text-ink-soft">Supports basic HTML: headings, paragraphs, lists, links.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Meta title</label>
                <input className="input" value={form.meta_title} onChange={(e) => setForm({ ...form, meta_title: e.target.value })} />
              </div>
              <div>
                <label className="label">Sort order</label>
                <input type="number" className="input" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="label">Meta description</label>
              <textarea className="input" rows={2} value={form.meta_description} onChange={(e) => setForm({ ...form, meta_description: e.target.value })} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} /> Published
            </label>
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
