'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { ContactMessage, ContactStatus } from '@/lib/types';
import { formatDate } from '@/lib/format';

const STATUS_TABS: { key: '' | ContactStatus; label: string }[] = [
  { key: '', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'read', label: 'Read' },
  { key: 'archived', label: 'Archived' },
];

const STATUS_BADGE: Record<ContactStatus, string> = {
  new: 'bg-brand-100 text-brand-700',
  read: 'bg-gray-100 text-gray-600',
  archived: 'bg-amber-100 text-amber-700',
};

interface Meta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export default function AdminMessages() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [status, setStatus] = useState<'' | ContactStatus>('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<ContactMessage | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (q) params.set('q', q);
    params.set('page', String(page));
    try {
      const res = await api.getWithMeta<{ messages: ContactMessage[] }>(`/contact?${params.toString()}`);
      setMessages(res.data.messages);
      if (res.meta) setMeta(res.meta as Meta);
    } finally {
      setLoading(false);
    }
  }, [status, q, page]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const setStatusFilter = (s: '' | ContactStatus) => {
    setStatus(s);
    setPage(1);
  };

  const changeStatus = async (id: string, next: ContactStatus) => {
    const { message } = await api.patch<{ message: ContactMessage }>(`/contact/${id}/status`, { status: next });
    setMessages((list) => list.map((m) => (m.id === id ? message : m)));
    setActive((a) => (a && a.id === id ? message : a));
  };

  const open = async (m: ContactMessage) => {
    setActive(m);
    if (m.status === 'new') await changeStatus(m.id, 'read');
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this message?')) return;
    await api.del(`/contact/${id}`);
    setActive((a) => (a && a.id === id ? null : a));
    await load();
  };

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1">
          {STATUS_TABS.map((t) => (
            <button
              key={t.key || 'all'}
              onClick={() => setStatusFilter(t.key)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                status === t.key ? 'bg-brand-600 text-white' : 'bg-white text-ink hover:bg-gray-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            load();
          }}
          className="flex gap-2"
        >
          <input
            className="input w-56"
            placeholder="Search name, email, subject"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button type="submit" className="btn-outline">Search</button>
        </form>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-100 text-ink-soft">
            <tr>
              <th className="p-3">From</th>
              <th className="p-3">Subject</th>
              <th className="p-3">Received</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {messages.map((m) => (
              <tr
                key={m.id}
                className={`cursor-pointer hover:bg-gray-50 ${m.status === 'new' ? 'font-medium' : ''}`}
                onClick={() => open(m)}
              >
                <td className="p-3">
                  <div>{m.name}</div>
                  <div className="text-xs text-ink-soft">{m.email}</div>
                </td>
                <td className="max-w-xs truncate p-3">{m.subject || <span className="text-ink-soft">—</span>}</td>
                <td className="p-3 text-ink-soft">{formatDate(m.created_at)}</td>
                <td className="p-3">
                  <span className={`badge ${STATUS_BADGE[m.status]}`}>{m.status}</span>
                </td>
                <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
                  <button onClick={() => open(m)} className="text-brand-700 hover:underline">View</button>
                  <button onClick={() => remove(m.id)} className="ml-3 text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
            {!loading && messages.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-ink-soft">No messages found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {meta.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-4">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="btn-outline disabled:opacity-50">
            ← Previous
          </button>
          <span className="text-sm text-ink-soft">Page {meta.page} of {meta.totalPages} · {meta.total} total</span>
          <button onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))} disabled={page >= meta.totalPages} className="btn-outline disabled:opacity-50">
            Next →
          </button>
        </div>
      )}

      {/* Detail modal */}
      {active && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" onClick={() => setActive(null)}>
          <div className="card my-8 w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">{active.subject || 'No subject'}</h2>
                <p className="mt-0.5 text-sm text-ink-soft">
                  {active.name} · <a href={`mailto:${active.email}`} className="text-brand-700 hover:underline">{active.email}</a>
                </p>
                <p className="text-xs text-ink-soft">{formatDate(active.created_at)}</p>
              </div>
              <span className={`badge ${STATUS_BADGE[active.status]}`}>{active.status}</span>
            </div>

            <div className="mt-4 whitespace-pre-wrap rounded-lg bg-gray-50 p-4 text-sm leading-relaxed">
              {active.message}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                {active.status !== 'read' && (
                  <button onClick={() => changeStatus(active.id, 'read')} className="btn-outline">Mark read</button>
                )}
                {active.status !== 'archived' && (
                  <button onClick={() => changeStatus(active.id, 'archived')} className="btn-outline">Archive</button>
                )}
                {active.status !== 'new' && (
                  <button onClick={() => changeStatus(active.id, 'new')} className="btn-ghost">Mark unread</button>
                )}
              </div>
              <div className="flex gap-2">
                <button onClick={() => remove(active.id)} className="text-sm text-red-600 hover:underline">Delete</button>
                <button onClick={() => setActive(null)} className="btn-primary">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
