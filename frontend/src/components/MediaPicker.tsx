'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import type { MediaItem } from '@/lib/types';

interface Props {
  multiple?: boolean;
  onClose: () => void;
  onSelect: (urls: string[]) => void;
}

type Tab = 'library' | 'upload' | 'url';

export function MediaPicker({ multiple = false, onClose, onSelect }: Props) {
  const [tab, setTab] = useState<Tab>('library');
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const loadLibrary = useCallback(async () => {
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
    loadLibrary();
  }, [loadLibrary]);

  const toggle = (url: string) => {
    setSelected((cur) => {
      if (cur.includes(url)) return cur.filter((u) => u !== url);
      return multiple ? [...cur, url] : [url];
    });
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('files', f));
      const data = await api.upload<{ media: MediaItem[] }>('/media/upload', fd);
      const urls = data.media.map((m) => m.url);
      await loadLibrary();
      setSelected((cur) => (multiple ? [...cur, ...urls] : [urls[0]]));
      setTab('library');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  // Save an external image URL into the media library, then show it there.
  const addUrl = async () => {
    const url = urlInput.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      setError('Enter a full image URL starting with http:// or https://');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const data = await api.post<{ media: MediaItem[] }>('/media/from-url', { urls: [url] });
      const urls = data.media.map((m) => m.url);
      await loadLibrary();
      setSelected((cur) => (multiple ? [...cur, ...urls] : [urls[0]]));
      setUrlInput('');
      setTab('library');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add image from URL');
    } finally {
      setUploading(false);
    }
  };

  const confirmSelection = () => {
    if (!selected.length) return;
    onSelect(selected);
    onClose();
  };

  // Single confirm action for the footer button - handles whichever tab is active.
  const confirm = () => (tab === 'url' ? addUrl() : confirmSelection());

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        {/* Header + tabs */}
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3">
          <h2 className="text-lg font-bold">Media</h2>
          <button onClick={onClose} aria-label="Close" className="btn-ghost text-xl leading-none">
            ✕
          </button>
        </div>
        <div className="flex gap-1 border-b border-gray-100 px-5">
          {(['library', 'upload', 'url'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium ${
                tab === t ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-soft hover:text-ink'
              }`}
            >
              {t === 'library' ? 'Media Library' : t === 'upload' ? 'Upload new' : 'From URL'}
            </button>
          ))}
        </div>

        {error && <div className="mx-5 mt-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'library' ? (
            loading ? (
              <p className="py-12 text-center text-ink-soft">Loading…</p>
            ) : media.length === 0 ? (
              <div className="py-12 text-center text-ink-soft">
                No media yet.{' '}
                <button onClick={() => setTab('upload')} className="font-medium text-brand-700 hover:underline">
                  Upload your first image
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
                {media.map((m) => {
                  const isSel = selected.includes(m.url);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggle(m.url)}
                      className={`relative aspect-square overflow-hidden rounded-lg border-2 bg-gray-100 ${
                        isSel ? 'border-brand-600 ring-2 ring-brand-200' : 'border-transparent hover:border-gray-300'
                      }`}
                      title={m.original_name || m.filename}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.url} alt={m.original_name || ''} className="h-full w-full object-cover" />
                      {isSel && (
                        <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-xs text-white">
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )
          ) : tab === 'upload' ? (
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
              className={`flex min-h-[260px] flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center ${
                dragOver ? 'border-brand-500 bg-brand-50' : 'border-gray-300'
              }`}
            >
              <p className="text-4xl">🖼️</p>
              <p className="mt-3 font-medium">Drag &amp; drop images here</p>
              <p className="text-sm text-ink-soft">PNG, JPG, WEBP, GIF or SVG · up to 5MB each</p>
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="btn-primary mt-4"
              >
                {uploading ? 'Uploading…' : 'Select files'}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple={multiple}
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </div>
          ) : (
            <div className="mx-auto max-w-xl py-6">
              <label className="label">Image URL</label>
              <input
                type="url"
                className="input"
                placeholder="https://example.com/image.jpg"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addUrl();
                  }
                }}
                autoFocus
              />
              <p className="mt-1 text-xs text-ink-soft">
                Paste a direct link to an image hosted elsewhere. It is saved into your media library so it shows alongside
                your uploads.
              </p>

              {/^https?:\/\//i.test(urlInput.trim()) && (
                <div className="mt-4">
                  <span className="mb-1 block text-xs font-semibold text-ink-soft">Preview</span>
                  <div className="flex h-40 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={urlInput.trim()} alt="URL preview" className="max-h-full max-w-full object-contain" />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3">
          <span className="text-sm text-ink-soft">
            {tab === 'url'
              ? 'Paste an image URL to add it to your library'
              : selected.length > 0
                ? `${selected.length} selected`
                : multiple
                  ? 'Select one or more images'
                  : 'Select an image'}
          </span>
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-outline">
              Cancel
            </button>
            <button
              onClick={confirm}
              disabled={tab === 'url' ? !urlInput.trim() || uploading : !selected.length}
              className="btn-primary"
            >
              {tab === 'url'
                ? uploading
                  ? 'Adding…'
                  : 'Add to library'
                : `Insert ${!multiple || selected.length <= 1 ? 'image' : `${selected.length} images`}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
