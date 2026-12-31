'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import type { MediaItem } from '@/lib/types';
import { formatDate } from '@/lib/format';

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function AdminMedia() {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch every page so the whole library is shown, not just the first page.
      const PAGE_SIZE = 100;
      const first = await api.getWithMeta<{ media: MediaItem[] }>(`/media?limit=${PAGE_SIZE}&page=1`);
      let all = first.data.media || [];
      const total = Number(first.meta?.total) || all.length;
      for (let page = 2; all.length < total && page <= 100; page += 1) {
        const next = await api.getWithMeta<{ media: MediaItem[] }>(`/media?limit=${PAGE_SIZE}&page=${page}`);
        const batch = next.data.media || [];
        if (!batch.length) break;
        all = all.concat(batch);
      }
      setMedia(all);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load media');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('files', f));
      await api.upload('/media/upload', fd);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const download = async (m: MediaItem) => {
    try {
      const res = await fetch(m.url);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = m.original_name || m.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      // Fallback: open in a new tab.
      window.open(m.url, '_blank');
    }
  };

  const remove = async (m: MediaItem) => {
    if (!confirm(`Delete "${m.original_name || m.filename}"? This cannot be undone.`)) return;
    try {
      await api.del(`/media/${m.id}`);
      setMedia((cur) => cur.filter((x) => x.id !== m.id));
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  const copyUrl = (url: string) => {
    navigator.clipboard?.writeText(url).catch(() => {});
  };

  return (
    <div>
      {error && <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {/* Upload dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`mb-6 flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
          dragOver ? 'border-brand-500 bg-brand-50' : 'border-gray-300 bg-white'
        }`}
      >
        <p className="text-3xl">🖼️</p>
        <p className="mt-2 font-medium">Drag &amp; drop images, or</p>
        <button onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-primary mt-3">
          {uploading ? 'Uploading…' : '+ Upload images'}
        </button>
        <p className="mt-2 text-xs text-ink-soft">PNG, JPG, WEBP, GIF, SVG · up to 5MB each</p>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {/* Gallery */}
      {loading ? (
        <p className="text-ink-soft">Loading…</p>
      ) : media.length === 0 ? (
        <div className="card p-12 text-center text-ink-soft">No media uploaded yet.</div>
      ) : (
        <>
          <p className="mb-3 text-sm text-ink-soft">{media.length} items</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {media.map((m) => (
              <div key={m.id} className="card group overflow-hidden">
                <div className="relative aspect-square bg-gray-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt={m.original_name || ''} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                      onClick={() => download(m)}
                      title="Download"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink hover:bg-gray-100"
                    >
                      ⬇
                    </button>
                    <button
                      onClick={() => copyUrl(m.url)}
                      title="Copy URL"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink hover:bg-gray-100"
                    >
                      🔗
                    </button>
                    <button
                      onClick={() => remove(m)}
                      title="Delete"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-red-600 hover:bg-red-50"
                    >
                      🗑
                    </button>
                  </div>
                </div>
                <div className="p-2.5">
                  <p className="truncate text-xs font-medium" title={m.original_name || m.filename}>
                    {m.original_name || m.filename}
                  </p>
                  <p className="text-[11px] text-ink-soft">
                    {formatSize(m.size)} · {formatDate(m.created_at)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
