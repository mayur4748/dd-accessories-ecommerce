'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import type { ImageUrl } from '@/lib/types';
import { formatDate } from '@/lib/format';

const isHttpUrl = (s: string) => /^https?:\/\//i.test(s.trim());

// --- Minimal CSV helpers (columns: title, url, status) --------------------
function parseCsv(text: string): { title: string; url: string; is_active: boolean }[] {
  const rows: string[][] = [];
  let field = '';
  let row: string[] = [];
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.some((f) => f.trim() !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) {
    row.push(field);
    if (row.some((f) => f.trim() !== '')) rows.push(row);
  }
  if (!rows.length) return [];

  // Detect a header row and map columns; otherwise assume title,url,status.
  let header = rows[0].map((h) => h.trim().toLowerCase());
  const hasHeader = header.includes('url') || header.includes('image url') || header.includes('image_url');
  let body = rows;
  let idx = { title: 0, url: 1, status: 2 };
  if (hasHeader) {
    body = rows.slice(1);
    const find = (...names: string[]) => header.findIndex((h) => names.includes(h));
    idx = {
      title: find('title', 'name'),
      url: find('url', 'image url', 'image_url', 'link'),
      status: find('status', 'active', 'is_active', 'on/off'),
    };
  }

  const truthy = (v: string) => ['on', 'true', '1', 'yes', 'active', 'y'].includes((v || '').trim().toLowerCase());
  return body
    .map((r) => ({
      title: idx.title >= 0 ? (r[idx.title] || '').trim() : '',
      url: idx.url >= 0 ? (r[idx.url] || '').trim() : (r[1] || '').trim(),
      is_active: idx.status >= 0 ? truthy(r[idx.status]) : true,
    }))
    .filter((r) => r.url);
}

function toCsv(items: ImageUrl[]): string {
  const esc = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = [['title', 'url', 'status'].join(',')];
  for (const it of items) {
    lines.push([esc(it.title || ''), esc(it.url), it.is_active ? 'on' : 'off'].join(','));
  }
  return lines.join('\r\n');
}

// Visual-only on/off switch. Uses inline-flex + a translating knob so the
// knob stays inside the track at both ends (no absolute-position overflow).
function Toggle({ on, size = 'md' }: { on: boolean; size?: 'sm' | 'md' }) {
  const s =
    size === 'sm'
      ? { track: 'h-5 w-9', knob: 'h-4 w-4', onX: 'translate-x-[14px]' }
      : { track: 'h-6 w-11', knob: 'h-5 w-5', onX: 'translate-x-[18px]' };
  return (
    <span
      className={`inline-flex ${s.track} shrink-0 items-center rounded-full px-0.5 align-middle transition-colors ${
        on ? 'bg-ink' : 'bg-gray-300'
      }`}
    >
      <span
        className={`${s.knob} rounded-full bg-white shadow transition-transform ${on ? s.onX : 'translate-x-0'}`}
      />
    </span>
  );
}

export default function AdminImageUrls() {
  const [items, setItems] = useState<ImageUrl[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [active, setActive] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const csvRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<{ imageUrls: ImageUrl[] }>('/image-urls');
      setItems(data.imageUrls);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load image URLs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = () => {
    setTitle('');
    setUrl('');
    setActive(true);
    setEditingId(null);
  };

  const openCreate = () => {
    resetForm();
    setError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setError(null);
    resetForm();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHttpUrl(url)) {
      setError('Enter a full image URL starting with http:// or https://');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const body = { title: title.trim(), url: url.trim(), is_active: active };
      if (editingId) await api.patch(`/image-urls/${editingId}`, body);
      else await api.post('/image-urls', body);
      setModalOpen(false);
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (it: ImageUrl) => {
    setEditingId(it.id);
    setTitle(it.title || '');
    setUrl(it.url);
    setActive(it.is_active);
    setError(null);
    setModalOpen(true);
  };

  const toggleStatus = async (it: ImageUrl) => {
    // optimistic
    setItems((cur) => cur.map((x) => (x.id === it.id ? { ...x, is_active: !x.is_active } : x)));
    try {
      await api.patch(`/image-urls/${it.id}`, { is_active: !it.is_active });
    } catch (e) {
      setItems((cur) => cur.map((x) => (x.id === it.id ? { ...x, is_active: it.is_active } : x)));
      setError(e instanceof Error ? e.message : 'Could not update status');
    }
  };

  const remove = async (it: ImageUrl) => {
    if (!confirm(`Delete "${it.title || it.url}"? This also removes it from the media library.`)) return;
    try {
      await api.del(`/image-urls/${it.id}`);
      setItems((cur) => cur.filter((x) => x.id !== it.id));
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  const downloadCsv = (text: string, filename: string) => {
    const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(href);
  };

  const exportCsv = () => downloadCsv(toCsv(items), `image-urls-${new Date().toISOString().slice(0, 10)}.csv`);

  const downloadSample = () =>
    downloadCsv(
      [
        'title,url,status',
        'Summer banner,https://picsum.photos/id/10/800/400,on',
        'Promo tile,https://picsum.photos/id/20/800/400,off',
      ].join('\r\n'),
      'image-urls-sample.csv'
    );

  const importCsv = async (file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    setNotice(null);
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = parseCsv(text);
      if (!parsed.length) {
        setError('No valid rows found in the CSV. Expected columns: title, url, status.');
        return;
      }
      const res = await api.post<{ imported: number; skipped: { url: string; reason: string }[] }>(
        '/image-urls/import',
        { items: parsed }
      );
      setNotice(
        `Imported ${res.imported} image URL${res.imported === 1 ? '' : 's'}` +
          (res.skipped.length ? ` · skipped ${res.skipped.length} (duplicate/invalid)` : '')
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed');
    } finally {
      setImporting(false);
      if (csvRef.current) csvRef.current.value = '';
    }
  };

  const copyUrl = (u: string) => navigator.clipboard?.writeText(u).catch(() => {});

  return (
    <div className="space-y-6">
      {!modalOpen && error && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      {notice && <div className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{notice}</div>}

      {/* Header + add trigger */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold">Image URLs</h2>
        <button onClick={openCreate} className="btn-primary">
          + Add image URL
        </button>
      </div>

      {/* Toolbar: import / export */}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => csvRef.current?.click()} disabled={importing} className="btn-outline">
          {importing ? 'Importing…' : '⬆ Import CSV'}
        </button>
        <button onClick={exportCsv} disabled={!items.length} className="btn-outline">
          ⬇ Export CSV
        </button>
        <button onClick={downloadSample} className="btn-outline">
          ⬇ Sample CSV
        </button>
        <input
          ref={csvRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => importCsv(e.target.files?.[0])}
        />
        <span className="text-xs text-ink-soft">CSV columns: title, url, status (on/off)</span>
      </div>

      {/* Grid / table */}
      {loading ? (
        <p className="text-ink-soft">Loading…</p>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center text-ink-soft">
          No image URLs yet. Click “+ Add image URL” or import a CSV.
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wide text-ink-soft">
                  <th className="px-4 py-3 font-semibold">Preview</th>
                  <th className="px-4 py-3 font-semibold">Image URL</th>
                  <th className="px-4 py-3 font-semibold">Title</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={it.url}
                          alt={it.title || ''}
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            e.currentTarget.parentElement?.insertAdjacentText('beforeend', '🚫');
                          }}
                        />
                      </div>
                    </td>
                    <td className="max-w-[260px] px-4 py-3">
                      <div className="flex items-center gap-2">
                        <a
                          href={it.url}
                          target="_blank"
                          rel="noreferrer"
                          className="truncate text-brand-700 hover:underline"
                          title={it.url}
                        >
                          {it.url}
                        </a>
                        <button
                          onClick={() => copyUrl(it.url)}
                          title="Copy URL"
                          className="shrink-0 text-ink-soft hover:text-ink"
                        >
                          🔗
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{it.title || '—'}</p>
                      <p className="text-[11px] text-ink-soft">{formatDate(it.created_at)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleStatus(it)}
                        role="switch"
                        aria-checked={it.is_active}
                        title="Toggle status"
                        className="inline-flex items-center gap-2"
                      >
                        <Toggle on={it.is_active} size="sm" />
                        <span className={`text-xs font-semibold ${it.is_active ? 'text-ink' : 'text-ink-soft'}`}>
                          {it.is_active ? 'On' : 'Off'}
                        </span>
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => startEdit(it)} className="btn-ghost text-sm">
                          Edit
                        </button>
                        <button onClick={() => remove(it)} className="btn-ghost text-sm text-red-600">
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / edit modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <form onSubmit={submit} className="card my-8 w-full max-w-xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">{editingId ? 'Edit image URL' : 'Add image URL'}</h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="btn-ghost text-xl leading-none"
              >
                ✕
              </button>
            </div>

            {error && <p className="mb-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

            <div className="space-y-4">
              <div>
                <label className="label">Title</label>
                <input
                  className="input"
                  placeholder="e.g. Summer banner"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                />
              </div>
              <div>
                <label className="label">Image URL</label>
                <input
                  className="input"
                  placeholder="https://example.com/image.jpg"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  required
                />
              </div>
              <div className="flex items-center gap-3">
                <span className="label mb-0">Status</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  onClick={() => setActive((a) => !a)}
                  className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium"
                >
                  <Toggle on={active} />
                  <span className={active ? 'text-ink' : 'text-ink-soft'}>{active ? 'On' : 'Off'}</span>
                </button>
              </div>

              {/* Live preview */}
              {isHttpUrl(url) && (
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-ink-soft">Preview</span>
                  <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url.trim()}
                      alt="preview"
                      className="max-h-full max-w-full object-contain"
                      onError={(e) => (e.currentTarget.style.display = 'none')}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={closeModal} className="btn-outline">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Saving…' : editingId ? 'Save changes' : '+ Add image URL'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
