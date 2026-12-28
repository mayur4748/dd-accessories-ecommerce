'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { MediaPicker } from '@/components/MediaPicker';

interface Announcement {
  enabled: boolean;
  text: string;
  link_label: string;
  link_href: string;
  dismissible: boolean;
}

interface Hero {
  enabled: boolean;
  badge: string;
  heading: string;
  subheading: string;
  primary_label: string;
  primary_href: string;
  secondary_label: string;
  secondary_href: string;
  image_url: string;
}

interface Sections {
  categories: boolean;
  featured: boolean;
  new_arrivals: boolean;
  value_props: boolean;
}

interface Homepage {
  announcement: Announcement;
  hero: Hero;
  sections: Sections;
}

type TabKey = 'announcement' | 'hero' | 'sections';

const TABS: { key: TabKey; label: string; hint: string }[] = [
  { key: 'announcement', label: 'Announcement bar', hint: 'Thin bar at the very top' },
  { key: 'hero', label: 'Hero banner', hint: 'Top banner of the home page' },
  { key: 'sections', label: 'Sections', hint: 'Show or hide home-page blocks' },
];

export default function AdminHomePage() {
  const [tab, setTab] = useState<TabKey>('hero');
  const [data, setData] = useState<Homepage | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    api
      .get<{ settings: { homepage: Homepage } }>('/settings')
      .then((d) => setData(d.settings.homepage))
      .catch(() => setMessage({ kind: 'err', text: 'Could not load home-page settings.' }));
  }, []);

  if (!data) {
    return <p className="text-ink-soft">Loading…</p>;
  }

  const setAnnouncement = (patch: Partial<Announcement>) =>
    setData({ ...data, announcement: { ...data.announcement, ...patch } });
  const setHero = (patch: Partial<Hero>) => setData({ ...data, hero: { ...data.hero, ...patch } });
  const setSections = (patch: Partial<Sections>) =>
    setData({ ...data, sections: { ...data.sections, ...patch } });

  const save = async (payload: Partial<Homepage>) => {
    setSaving(true);
    setMessage(null);
    try {
      const d = await api.put<{ settings: { homepage: Homepage } }>('/settings/homepage', payload);
      if (d.settings?.homepage) setData(d.settings.homepage);
      setMessage({ kind: 'ok', text: 'Saved. The home page updates within a minute.' });
    } catch (e) {
      setMessage({ kind: 'err', text: e instanceof Error ? e.message : 'Save failed' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      {/* Sub-sidebar menu */}
      <aside className="card h-fit overflow-hidden">
        <nav className="p-2">
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => {
                  setTab(t.key);
                  setMessage(null);
                }}
                className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors ${
                  active ? 'bg-brand-600 text-white' : 'hover:bg-gray-50'
                }`}
              >
                <span className="block text-sm font-medium">{t.label}</span>
                <span className={`block text-xs ${active ? 'text-white/80' : 'text-ink-soft'}`}>{t.hint}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Active tab */}
      <div>
        {message && (
          <p
            className={`mb-4 rounded-lg px-3 py-2 text-sm ${
              message.kind === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
            }`}
          >
            {message.text}
          </p>
        )}

        {tab === 'announcement' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save({ announcement: data.announcement });
            }}
            className="card space-y-4 p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Announcement bar</h2>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={data.announcement.enabled}
                  onChange={(e) => setAnnouncement({ enabled: e.target.checked })}
                />
                Show bar
              </label>
            </div>
            <p className="text-sm text-ink-soft">A thin strip shown at the very top of every storefront page.</p>

            <div>
              <label className="label">Message</label>
              <input
                className="input"
                value={data.announcement.text}
                onChange={(e) => setAnnouncement({ text: e.target.value })}
                placeholder="e.g. Free shipping on orders over ₹999 🎉"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Link text (optional)</label>
                <input
                  className="input"
                  value={data.announcement.link_label}
                  onChange={(e) => setAnnouncement({ link_label: e.target.value })}
                  placeholder="Shop now"
                />
              </div>
              <div>
                <label className="label">Link URL (optional)</label>
                <input
                  className="input"
                  value={data.announcement.link_href}
                  onChange={(e) => setAnnouncement({ link_href: e.target.value })}
                  placeholder="/products"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={data.announcement.dismissible}
                onChange={(e) => setAnnouncement({ dismissible: e.target.checked })}
              />
              Let visitors dismiss it (✕)
            </label>

            {/* Preview */}
            {data.announcement.enabled && data.announcement.text && (
              <div className="relative rounded-lg bg-brand-700 px-10 py-2 text-center text-sm font-medium text-white">
                <span>{data.announcement.text}</span>
                {data.announcement.link_label && data.announcement.link_href && (
                  <span className="ml-2 underline underline-offset-2">{data.announcement.link_label}</span>
                )}
                {data.announcement.dismissible && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-white/80">✕</span>
                )}
              </div>
            )}

            <div className="flex justify-end">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save announcement'}
              </button>
            </div>
          </form>
        )}

        {tab === 'hero' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save({ hero: data.hero });
            }}
            className="card space-y-4 p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Hero banner</h2>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={data.hero.enabled}
                  onChange={(e) => setHero({ enabled: e.target.checked })}
                />
                Show banner
              </label>
            </div>

            <div>
              <label className="label">Badge</label>
              <input className="input" value={data.hero.badge} onChange={(e) => setHero({ badge: e.target.value })} placeholder="e.g. New season · 2026" />
            </div>
            <div>
              <label className="label">Heading</label>
              <input className="input" value={data.hero.heading} onChange={(e) => setHero({ heading: e.target.value })} required />
            </div>
            <div>
              <label className="label">Subheading</label>
              <textarea className="input" rows={3} value={data.hero.subheading} onChange={(e) => setHero({ subheading: e.target.value })} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Primary button text</label>
                <input className="input" value={data.hero.primary_label} onChange={(e) => setHero({ primary_label: e.target.value })} placeholder="Shop now" />
              </div>
              <div>
                <label className="label">Primary button link</label>
                <input className="input" value={data.hero.primary_href} onChange={(e) => setHero({ primary_href: e.target.value })} placeholder="/products" />
              </div>
              <div>
                <label className="label">Secondary button text</label>
                <input className="input" value={data.hero.secondary_label} onChange={(e) => setHero({ secondary_label: e.target.value })} placeholder="View featured" />
              </div>
              <div>
                <label className="label">Secondary button link</label>
                <input className="input" value={data.hero.secondary_href} onChange={(e) => setHero({ secondary_href: e.target.value })} placeholder="/products?featured=true" />
              </div>
            </div>

            <div>
              <label className="label">Hero image</label>
              <div className="flex items-center gap-3">
                {data.hero.image_url ? (
                  <div className="relative h-20 w-28 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={data.hero.image_url} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setHero({ image_url: '' })}
                      className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-black/60 text-xs text-white"
                      aria-label="Remove image"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <div className="flex h-20 w-28 items-center justify-center rounded-lg border border-dashed border-gray-300 text-xs text-ink-soft">
                    No image
                  </div>
                )}
                <button type="button" onClick={() => setPickerOpen(true)} className="btn-outline">
                  {data.hero.image_url ? 'Change image' : 'Select image'}
                </button>
              </div>
              <p className="mt-1 text-xs text-ink-soft">Pick from the Media library or upload a new image. Leave button text blank to hide a button.</p>
            </div>

            {/* Preview */}
            {data.hero.enabled && (
              <div className="overflow-hidden rounded-xl bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 p-6 text-white">
                {data.hero.badge && <span className="badge bg-white/20 text-white">{data.hero.badge}</span>}
                <p className="mt-3 text-2xl font-extrabold leading-tight">{data.hero.heading || 'Heading'}</p>
                <p className="mt-2 max-w-md text-sm text-brand-100">{data.hero.subheading}</p>
                <div className="mt-4 flex gap-2">
                  {data.hero.primary_label && <span className="btn bg-white text-brand-700">{data.hero.primary_label}</span>}
                  {data.hero.secondary_label && <span className="btn border border-white/40 text-white">{data.hero.secondary_label}</span>}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save hero'}
              </button>
            </div>
          </form>
        )}

        {tab === 'sections' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save({ sections: data.sections });
            }}
            className="card space-y-4 p-6"
          >
            <h2 className="text-lg font-bold">Home-page sections</h2>
            <p className="text-sm text-ink-soft">Toggle which blocks appear on the storefront home page.</p>

            {(
              [
                ['categories', 'Shop by category', 'Grid of product categories'],
                ['featured', 'Featured products', 'Row of featured products'],
                ['new_arrivals', 'New arrivals', 'Row of the newest products'],
                ['value_props', 'Value props', 'Free shipping / secure payments / returns strip'],
              ] as [keyof Sections, string, string][]
            ).map(([key, label, hint]) => (
              <label key={key} className="flex items-start gap-3 rounded-lg border border-gray-100 p-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={data.sections[key]}
                  onChange={(e) => setSections({ [key]: e.target.checked } as Partial<Sections>)}
                />
                <span>
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="block text-xs text-ink-soft">{hint}</span>
                </span>
              </label>
            ))}

            <div className="flex justify-end">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save sections'}
              </button>
            </div>
          </form>
        )}
      </div>

      {pickerOpen && (
        <MediaPicker
          onClose={() => setPickerOpen(false)}
          onSelect={(urls) => {
            if (urls[0]) setHero({ image_url: urls[0] });
          }}
        />
      )}
    </div>
  );
}
