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
  bg_color: string;
  text_color: string;
}

interface Slide {
  badge: string;
  heading: string;
  subheading: string;
  primary_label: string;
  primary_href: string;
  secondary_label: string;
  secondary_href: string;
  image_url: string;
  image_url_2: string;
  image_url_mobile: string;
  image_url_tablet: string;
  bg_color: string;
  bg_image: string;
  text_align: 'left' | 'center' | 'right';
  layout: 'split' | 'split-reverse' | 'centered' | 'duo';
}

interface Hero {
  enabled: boolean;
  autoplay: boolean;
  interval: number;
  slides: Slide[];
}

const EMPTY_SLIDE: Slide = {
  badge: '',
  heading: '',
  subheading: '',
  primary_label: '',
  primary_href: '',
  secondary_label: '',
  secondary_href: '',
  image_url: '',
  image_url_2: '',
  image_url_mobile: '',
  image_url_tablet: '',
  bg_color: '',
  bg_image: '',
  text_align: 'center',
  layout: 'split',
};

interface CategoryBlock {
  id: string;
  label: string;
  count: number;
  bg_color: string;
  bg_image: string;
}

interface SectionCfg {
  enabled: boolean;
  count?: number;
  category_ids?: string[];
  blocks?: CategoryBlock[];
  bg_color: string;
  bg_image: string;
  eyebrow?: string;
  title?: string;
  sub?: string;
}

const EMPTY_CATEGORY_BLOCK: Omit<CategoryBlock, 'id'> = { label: '', count: 8, bg_color: '', bg_image: '' };

interface CategoryOption {
  id: string;
  name: string;
}
interface BrandBand {
  enabled: boolean;
  eyebrow: string;
  title: string;
  text: string;
  button_label: string;
  button_href: string;
  image: string;
}
const EMPTY_BRAND_BAND: BrandBand = {
  enabled: true,
  eyebrow: '',
  title: '',
  text: '',
  button_label: '',
  button_href: '',
  image: '',
};
interface Sections {
  categories: SectionCfg;
  featured: SectionCfg;
  new_arrivals: SectionCfg;
  value_props: SectionCfg;
  brand_band?: BrandBand;
}

interface Homepage {
  announcement: Announcement;
  hero: Hero;
  sections: Sections;
}

type TabKey = 'announcement' | 'hero' | 'sections';

const TABS: { key: TabKey; label: string; hint: string }[] = [
  { key: 'announcement', label: 'Announcement bar', hint: 'Thin bar at the very top' },
  { key: 'hero', label: 'Hero slider', hint: 'Rotating banner slides' },
  { key: 'sections', label: 'Sections', hint: 'Show or hide home-page blocks' },
];

export default function AdminHomePage() {
  const [tab, setTab] = useState<TabKey>('hero');
  const [data, setData] = useState<Homepage | null>(null);
  const [picker, setPicker] = useState<{
    idx: number;
    field: 'image_url' | 'image_url_2' | 'image_url_mobile' | 'image_url_tablet' | 'bg_image';
  } | null>(null);
  const [secPicker, setSecPicker] = useState<keyof Sections | null>(null);
  const [blockPicker, setBlockPicker] = useState<number | null>(null);
  const [bandPicker, setBandPicker] = useState(false);
  const [allCategories, setAllCategories] = useState<CategoryOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    api
      .get<{ settings: { homepage: Homepage } }>('/settings')
      .then((d) => setData(d.settings.homepage))
      .catch(() => setMessage({ kind: 'err', text: 'Could not load home-page settings.' }));
    api
      .get<{ categories: CategoryOption[] }>('/categories', { auth: false })
      .then((d) => setAllCategories(d.categories))
      .catch(() => {});
  }, []);

  if (!data) {
    return <p className="text-ink-soft">Loading…</p>;
  }

  const setAnnouncement = (patch: Partial<Announcement>) =>
    setData({ ...data, announcement: { ...data.announcement, ...patch } });
  const setHero = (patch: Partial<Hero>) => setData({ ...data, hero: { ...data.hero, ...patch } });
  const setSlide = (idx: number, patch: Partial<Slide>) =>
    setHero({ slides: data.hero.slides.map((s, i) => (i === idx ? { ...s, ...patch } : s)) });
  const addSlide = () => setHero({ slides: [...data.hero.slides, { ...EMPTY_SLIDE }] });
  const removeSlide = (idx: number) =>
    setHero({ slides: data.hero.slides.filter((_, i) => i !== idx) });
  const moveSlide = (idx: number, dir: -1 | 1) => {
    const slides = [...data.hero.slides];
    const j = idx + dir;
    if (j < 0 || j >= slides.length) return;
    [slides[idx], slides[j]] = [slides[j], slides[idx]];
    setHero({ slides });
  };
  const setSection = (key: keyof Sections, patch: Partial<SectionCfg>) =>
    setData({ ...data, sections: { ...data.sections, [key]: { ...data.sections[key], ...patch } } });

  // Brand-statement band (dark section with text + image).
  const band: BrandBand = { ...EMPTY_BRAND_BAND, ...(data.sections.brand_band || {}) };
  const setBand = (patch: Partial<BrandBand>) =>
    setData({ ...data, sections: { ...data.sections, brand_band: { ...band, ...patch } } });

  // Per-category product blocks (the "Shop by category" section).
  const catBlocks = data.sections.categories.blocks ?? [];
  const setCatBlocks = (blocks: CategoryBlock[]) => setSection('categories', { blocks });
  const addCatBlock = (id: string) => {
    if (!id || catBlocks.some((b) => b.id === id)) return;
    setCatBlocks([...catBlocks, { id, ...EMPTY_CATEGORY_BLOCK }]);
  };
  const setCatBlock = (idx: number, patch: Partial<CategoryBlock>) =>
    setCatBlocks(catBlocks.map((b, i) => (i === idx ? { ...b, ...patch } : b)));
  const removeCatBlock = (idx: number) => setCatBlocks(catBlocks.filter((_, i) => i !== idx));
  const moveCatBlock = (idx: number, dir: -1 | 1) => {
    const blocks = [...catBlocks];
    const j = idx + dir;
    if (j < 0 || j >= blocks.length) return;
    [blocks[idx], blocks[j]] = [blocks[j], blocks[idx]];
    setCatBlocks(blocks);
  };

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

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Background color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    className="h-10 w-12 shrink-0 cursor-pointer rounded border border-gray-300"
                    value={/^#[0-9a-fA-F]{6}$/.test(data.announcement.bg_color) ? data.announcement.bg_color : '#171717'}
                    onChange={(e) => setAnnouncement({ bg_color: e.target.value })}
                  />
                  <input
                    className="input"
                    value={data.announcement.bg_color}
                    onChange={(e) => setAnnouncement({ bg_color: e.target.value })}
                    placeholder="default brand"
                  />
                  {data.announcement.bg_color && (
                    <button type="button" onClick={() => setAnnouncement({ bg_color: '' })} className="shrink-0 text-sm text-ink-soft hover:underline">
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className="label">Text color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    className="h-10 w-12 shrink-0 cursor-pointer rounded border border-gray-300"
                    value={/^#[0-9a-fA-F]{6}$/.test(data.announcement.text_color) ? data.announcement.text_color : '#ffffff'}
                    onChange={(e) => setAnnouncement({ text_color: e.target.value })}
                  />
                  <input
                    className="input"
                    value={data.announcement.text_color}
                    onChange={(e) => setAnnouncement({ text_color: e.target.value })}
                    placeholder="white"
                  />
                  {data.announcement.text_color && (
                    <button type="button" onClick={() => setAnnouncement({ text_color: '' })} className="shrink-0 text-sm text-ink-soft hover:underline">
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Preview */}
            {data.announcement.enabled && data.announcement.text && (
              <div
                style={{
                  backgroundColor: data.announcement.bg_color || undefined,
                  color: data.announcement.text_color || undefined,
                }}
                className={`relative rounded-lg px-10 py-2 text-center text-sm font-medium ${
                  data.announcement.bg_color ? '' : 'bg-brand-700'
                } ${data.announcement.text_color ? '' : 'text-white'}`}
              >
                <span>{data.announcement.text}</span>
                {data.announcement.link_label && data.announcement.link_href && (
                  <span className="ml-2 underline underline-offset-2">{data.announcement.link_label}</span>
                )}
                {data.announcement.dismissible && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 opacity-80">✕</span>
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
            className="space-y-4"
          >
            {/* Slider controls */}
            <div className="card space-y-4 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Hero slider</h2>
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={data.hero.enabled}
                    onChange={(e) => setHero({ enabled: e.target.checked })}
                  />
                  Show slider
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={data.hero.autoplay}
                    onChange={(e) => setHero({ autoplay: e.target.checked })}
                  />
                  Auto-rotate slides
                </label>
                <label className="flex items-center gap-2 text-sm">
                  Every
                  <input
                    type="number"
                    min={2}
                    max={30}
                    className="input w-20"
                    value={data.hero.interval}
                    onChange={(e) => setHero({ interval: parseInt(e.target.value, 10) || 5 })}
                    disabled={!data.hero.autoplay}
                  />
                  seconds
                </label>
              </div>
            </div>

            {/* Slides */}
            {data.hero.slides.map((slide, idx) => (
              <div key={idx} className="card space-y-4 p-6">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <h3 className="font-bold">Slide {idx + 1}</h3>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveSlide(idx, -1)}
                      disabled={idx === 0}
                      className="btn-ghost px-2 disabled:opacity-30"
                      aria-label="Move up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSlide(idx, 1)}
                      disabled={idx === data.hero.slides.length - 1}
                      className="btn-ghost px-2 disabled:opacity-30"
                      aria-label="Move down"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSlide(idx)}
                      disabled={data.hero.slides.length <= 1}
                      className="ml-1 text-sm text-red-600 hover:underline disabled:opacity-30"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-[1fr_auto]">
                  <div className="space-y-4">
                    <div>
                      <label className="label">Badge</label>
                      <input className="input" value={slide.badge} onChange={(e) => setSlide(idx, { badge: e.target.value })} placeholder="e.g. New season · 2026" />
                    </div>
                    <div>
                      <label className="label">Heading</label>
                      <input className="input" value={slide.heading} onChange={(e) => setSlide(idx, { heading: e.target.value })} required />
                    </div>
                    <div>
                      <label className="label">Subheading</label>
                      <textarea className="input" rows={2} value={slide.subheading} onChange={(e) => setSlide(idx, { subheading: e.target.value })} />
                    </div>
                    <div>
                      <label className="label">Layout</label>
                      <select
                        className="input"
                        value={slide.layout || 'split'}
                        onChange={(e) => setSlide(idx, { layout: e.target.value as Slide['layout'] })}
                      >
                        <option value="split">Split - text left, image right</option>
                        <option value="split-reverse">Split reversed - image left, text right</option>
                        <option value="centered">Centered - full background image, centered text</option>
                        <option value="duo">Two images - split, overlaid text</option>
                      </select>
                      <p className="mt-1 text-xs text-ink-soft">
                        {slide.layout === 'centered'
                          ? 'The Image below is used as the full-width background (or set a Slide background image).'
                          : slide.layout === 'duo'
                            ? 'Uses the Image (left) and Second image (right) side by side, full colour, with the text overlaid.'
                            : 'Each slide can use its own layout.'}
                      </p>
                    </div>
                    {(slide.layout === 'duo' || slide.layout === 'centered') && (
                      <div>
                        <label className="label">Text alignment</label>
                        <select
                          className="input"
                          value={slide.text_align || 'center'}
                          onChange={(e) => setSlide(idx, { text_align: e.target.value as Slide['text_align'] })}
                        >
                          <option value="left">Left</option>
                          <option value="center">Center</option>
                          <option value="right">Right</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Images - grouped so the duo layout's two pickers sit side by side */}
                  <div className="flex flex-wrap gap-4">
                  {/* Image */}
                  <div>
                    <label className="label">{slide.layout === 'duo' ? 'Image (left)' : 'Image'}</label>
                    {slide.image_url ? (
                      <div className="relative h-28 w-40 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={slide.image_url} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setSlide(idx, { image_url: '' })}
                          className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-black/60 text-xs text-white"
                          aria-label="Remove image"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div className="flex h-28 w-40 items-center justify-center rounded-lg border border-dashed border-gray-300 text-xs text-ink-soft">
                        No image
                      </div>
                    )}
                    <button type="button" onClick={() => setPicker({ idx, field: 'image_url' })} className="btn-outline mt-2 w-40">
                      {slide.image_url ? 'Change image' : 'Select image'}
                    </button>
                  </div>

                  {/* Second image - only for the two-image (duo) layout */}
                  {slide.layout === 'duo' && (
                    <div>
                      <label className="label">Second image (right)</label>
                      {slide.image_url_2 ? (
                        <div className="relative h-28 w-40 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={slide.image_url_2} alt="" className="h-full w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setSlide(idx, { image_url_2: '' })}
                            className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-black/60 text-xs text-white"
                            aria-label="Remove image"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <div className="flex h-28 w-40 items-center justify-center rounded-lg border border-dashed border-gray-300 text-xs text-ink-soft">
                          No image
                        </div>
                      )}
                      <button type="button" onClick={() => setPicker({ idx, field: 'image_url_2' })} className="btn-outline mt-2 w-40">
                        {slide.image_url_2 ? 'Change image' : 'Select image'}
                      </button>
                    </div>
                  )}

                  {/* Mobile image (optional) - shown on phones (< 640px) */}
                  <div>
                    <label className="label">Mobile image</label>
                    {slide.image_url_mobile ? (
                      <div className="relative h-28 w-40 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={slide.image_url_mobile} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setSlide(idx, { image_url_mobile: '' })}
                          className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-black/60 text-xs text-white"
                          aria-label="Remove image"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div className="flex h-28 w-40 items-center justify-center rounded-lg border border-dashed border-gray-300 px-2 text-center text-xs text-ink-soft">
                        Phones &lt; 640px
                      </div>
                    )}
                    <button type="button" onClick={() => setPicker({ idx, field: 'image_url_mobile' })} className="btn-outline mt-2 w-40">
                      {slide.image_url_mobile ? 'Change image' : 'Select image'}
                    </button>
                  </div>

                  {/* Tablet image (optional) - shown on tablets (640–1024px) */}
                  <div>
                    <label className="label">Tablet image</label>
                    {slide.image_url_tablet ? (
                      <div className="relative h-28 w-40 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={slide.image_url_tablet} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setSlide(idx, { image_url_tablet: '' })}
                          className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-black/60 text-xs text-white"
                          aria-label="Remove image"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div className="flex h-28 w-40 items-center justify-center rounded-lg border border-dashed border-gray-300 px-2 text-center text-xs text-ink-soft">
                        Tablets 640–1024px
                      </div>
                    )}
                    <button type="button" onClick={() => setPicker({ idx, field: 'image_url_tablet' })} className="btn-outline mt-2 w-40">
                      {slide.image_url_tablet ? 'Change image' : 'Select image'}
                    </button>
                  </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label">Primary button text</label>
                    <input className="input" value={slide.primary_label} onChange={(e) => setSlide(idx, { primary_label: e.target.value })} placeholder="Shop now" />
                  </div>
                  <div>
                    <label className="label">Primary button link</label>
                    <input className="input" value={slide.primary_href} onChange={(e) => setSlide(idx, { primary_href: e.target.value })} placeholder="/products" />
                  </div>
                  <div>
                    <label className="label">Secondary button text</label>
                    <input className="input" value={slide.secondary_label} onChange={(e) => setSlide(idx, { secondary_label: e.target.value })} placeholder="View featured" />
                  </div>
                  <div>
                    <label className="label">Secondary button link</label>
                    <input className="input" value={slide.secondary_href} onChange={(e) => setSlide(idx, { secondary_href: e.target.value })} placeholder="/products?featured=true" />
                  </div>
                </div>

                {/* Per-slide background */}
                <div className="border-t border-gray-100 pt-4">
                  <p className="mb-2 text-sm font-semibold">Slide background</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label">Background color</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          className="h-10 w-12 shrink-0 cursor-pointer rounded border border-gray-300"
                          value={/^#[0-9a-fA-F]{6}$/.test(slide.bg_color) ? slide.bg_color : '#171717'}
                          onChange={(e) => setSlide(idx, { bg_color: e.target.value })}
                        />
                        <input
                          className="input"
                          value={slide.bg_color}
                          onChange={(e) => setSlide(idx, { bg_color: e.target.value })}
                          placeholder="default gradient"
                        />
                        {slide.bg_color && (
                          <button type="button" onClick={() => setSlide(idx, { bg_color: '' })} className="shrink-0 text-sm text-ink-soft hover:underline">
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="label">Background image</label>
                      <div className="flex items-center gap-3">
                        {slide.bg_image ? (
                          <div className="relative h-14 w-24 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={slide.bg_image} alt="" className="h-full w-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setSlide(idx, { bg_image: '' })}
                              className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-black/60 text-xs text-white"
                              aria-label="Remove background image"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <div className="flex h-14 w-24 items-center justify-center rounded-lg border border-dashed border-gray-300 text-xs text-ink-soft">
                            None
                          </div>
                        )}
                        <button type="button" onClick={() => setPicker({ idx, field: 'bg_image' })} className="btn-outline">
                          {slide.bg_image ? 'Change' : 'Select image'}
                        </button>
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-ink-soft">
                    A background image overrides the color. Leave both blank for the default brand gradient. Slide text is
                    white, so use a dark colour or image.
                  </p>
                </div>
              </div>
            ))}

            <button type="button" onClick={addSlide} className="btn-outline w-full">
              + Add slide
            </button>

            <div className="sticky bottom-0 flex justify-end bg-gray-100/80 py-3 backdrop-blur">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save slider'}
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
            <p className="text-sm text-ink-soft">
              Show or hide each block, set how many items it shows, and give it a background colour or image. Section text
              is dark, so pick light backgrounds.
            </p>

            {(
              [
                ['categories', 'Shop by category', 'Grid of product categories', 'categories'],
                ['featured', 'Featured products', 'Row of featured products', 'products'],
                ['new_arrivals', 'New arrivals', 'Row of the newest products', 'products'],
                ['value_props', 'Value props', 'Free shipping / secure payments / returns strip', ''],
              ] as ['categories' | 'featured' | 'new_arrivals' | 'value_props', string, string, string][]
            ).map(([key, label, hint, unit]) => {
              const sec = data.sections[key];
              return (
                <div key={key} className="rounded-lg border border-gray-100 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="block text-sm font-medium">{label}</span>
                      <span className="block text-xs text-ink-soft">{hint}</span>
                    </div>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={sec.enabled}
                        onChange={(e) => setSection(key, { enabled: e.target.checked })}
                      />
                      Show
                    </label>
                  </div>

                  {/* Editable heading text for this section */}
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label">Eyebrow (small line above)</label>
                      <input
                        className="input"
                        value={sec.eyebrow ?? ''}
                        onChange={(e) => setSection(key, { eyebrow: e.target.value })}
                        placeholder="e.g. Just dropped"
                      />
                    </div>
                    <div>
                      <label className="label">Title</label>
                      <input
                        className="input"
                        value={sec.title ?? ''}
                        onChange={(e) => setSection(key, { title: e.target.value })}
                        placeholder="e.g. New arrivals"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label">Subtext (optional)</label>
                      <input
                        className="input"
                        value={sec.sub ?? ''}
                        onChange={(e) => setSection(key, { sub: e.target.value })}
                        placeholder="Short line under the title"
                      />
                    </div>
                  </div>

                  <div className="mt-3 grid gap-4 sm:grid-cols-3">
                    {unit && (
                      <div>
                        <label className="label">Items to show</label>
                        <input
                          type="number"
                          min={1}
                          max={24}
                          className="input"
                          value={sec.count ?? 0}
                          onChange={(e) => setSection(key, { count: parseInt(e.target.value, 10) || 1 })}
                        />
                        <span className="mt-1 block text-xs text-ink-soft">Number of {unit}</span>
                      </div>
                    )}
                    <div>
                      <label className="label">Background color</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          className="h-10 w-12 shrink-0 cursor-pointer rounded border border-gray-300"
                          value={/^#[0-9a-fA-F]{6}$/.test(sec.bg_color) ? sec.bg_color : '#ffffff'}
                          onChange={(e) => setSection(key, { bg_color: e.target.value })}
                        />
                        <input
                          className="input"
                          value={sec.bg_color}
                          onChange={(e) => setSection(key, { bg_color: e.target.value })}
                          placeholder="none"
                        />
                        {sec.bg_color && (
                          <button type="button" onClick={() => setSection(key, { bg_color: '' })} className="shrink-0 text-sm text-ink-soft hover:underline">
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="label">Background image</label>
                      <div className="flex items-center gap-3">
                        {sec.bg_image ? (
                          <div className="relative h-10 w-16 overflow-hidden rounded border border-gray-200 bg-gray-100">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={sec.bg_image} alt="" className="h-full w-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setSection(key, { bg_image: '' })}
                              className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center bg-black/60 text-[10px] text-white"
                              aria-label="Remove background image"
                            >
                              ✕
                            </button>
                          </div>
                        ) : null}
                        <button type="button" onClick={() => setSecPicker(key)} className="btn-outline">
                          {sec.bg_image ? 'Change' : 'Select'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {key === 'categories' && (
                    <div className="mt-4 border-t border-gray-100 pt-4">
                      <label className="label">Category blocks</label>
                      <p className="mb-3 text-xs text-ink-soft">
                        Pick categories to feature, in order. Each becomes its own product row on the home page with its
                        own item count and background. Leave empty to show the simple category grid above instead.
                      </p>

                      {catBlocks.length > 0 && (
                        <div className="mb-3 space-y-3">
                          {catBlocks.map((block, bi) => {
                            const cat = allCategories.find((c) => c.id === block.id);
                            return (
                              <div key={block.id} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-semibold">{cat?.name || 'Unknown category'}</span>
                                  <div className="flex items-center gap-1">
                                    <button type="button" onClick={() => moveCatBlock(bi, -1)} disabled={bi === 0} className="btn-ghost px-2 disabled:opacity-30" aria-label="Move up">↑</button>
                                    <button type="button" onClick={() => moveCatBlock(bi, 1)} disabled={bi === catBlocks.length - 1} className="btn-ghost px-2 disabled:opacity-30" aria-label="Move down">↓</button>
                                    <button type="button" onClick={() => removeCatBlock(bi)} className="ml-1 text-sm text-red-600 hover:underline">Remove</button>
                                  </div>
                                </div>
                                <div className="mt-3">
                                  <label className="label">Heading label</label>
                                  <input
                                    className="input"
                                    value={block.label}
                                    onChange={(e) => setCatBlock(bi, { label: e.target.value })}
                                    placeholder={cat?.name || 'Category name'}
                                  />
                                  <span className="mt-1 block text-xs text-ink-soft">
                                    Shown as the row title on the home page. Leave blank to use the category name.
                                  </span>
                                </div>
                                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                                  <div>
                                    <label className="label">Products to show</label>
                                    <input
                                      type="number"
                                      min={1}
                                      max={24}
                                      className="input"
                                      value={block.count}
                                      onChange={(e) => setCatBlock(bi, { count: parseInt(e.target.value, 10) || 1 })}
                                    />
                                  </div>
                                  <div>
                                    <label className="label">Background color</label>
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="color"
                                        className="h-10 w-12 shrink-0 cursor-pointer rounded border border-gray-300"
                                        value={/^#[0-9a-fA-F]{6}$/.test(block.bg_color) ? block.bg_color : '#ffffff'}
                                        onChange={(e) => setCatBlock(bi, { bg_color: e.target.value })}
                                      />
                                      <input
                                        className="input"
                                        value={block.bg_color}
                                        onChange={(e) => setCatBlock(bi, { bg_color: e.target.value })}
                                        placeholder="none"
                                      />
                                      {block.bg_color && (
                                        <button type="button" onClick={() => setCatBlock(bi, { bg_color: '' })} className="shrink-0 text-sm text-ink-soft hover:underline">Clear</button>
                                      )}
                                    </div>
                                  </div>
                                  <div>
                                    <label className="label">Background image</label>
                                    <div className="flex items-center gap-3">
                                      {block.bg_image ? (
                                        <div className="relative h-10 w-16 overflow-hidden rounded border border-gray-200 bg-gray-100">
                                          {/* eslint-disable-next-line @next/next/no-img-element */}
                                          <img src={block.bg_image} alt="" className="h-full w-full object-cover" />
                                          <button
                                            type="button"
                                            onClick={() => setCatBlock(bi, { bg_image: '' })}
                                            className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center bg-black/60 text-[10px] text-white"
                                            aria-label="Remove background image"
                                          >
                                            ✕
                                          </button>
                                        </div>
                                      ) : null}
                                      <button type="button" onClick={() => setBlockPicker(bi)} className="btn-outline">
                                        {block.bg_image ? 'Change' : 'Select'}
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <select
                        className="input"
                        value=""
                        onChange={(e) => {
                          addCatBlock(e.target.value);
                          e.target.value = '';
                        }}
                      >
                        <option value="">+ Add a category…</option>
                        {allCategories
                          .filter((c) => !catBlocks.some((b) => b.id === c.id))
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                      </select>

                      {/* Live preview of how the blocks stack on the home page */}
                      {catBlocks.length > 0 && (
                        <div className="mt-4">
                          <p className="mb-2 text-xs font-semibold text-ink-soft">Preview</p>
                          <div className="space-y-2 overflow-hidden rounded-lg border border-gray-200">
                            {catBlocks.map((block) => {
                              const cat = allCategories.find((c) => c.id === block.id);
                              const dark = /^#[0-9a-fA-F]{6}$/.test(block.bg_color)
                                ? parseInt(block.bg_color.slice(1), 16) < 0x888888
                                : Boolean(block.bg_image);
                              return (
                                <div
                                  key={block.id}
                                  style={{
                                    backgroundColor: block.bg_image ? undefined : block.bg_color || undefined,
                                    backgroundImage: block.bg_image ? `url("${block.bg_image}")` : undefined,
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center',
                                  }}
                                  className="px-4 py-3"
                                >
                                  <div className={`mb-2 flex items-center justify-between text-sm font-bold ${dark ? 'text-white' : 'text-ink'}`}>
                                    <span>{block.label || cat?.name || 'Unknown category'}</span>
                                    <span className={`text-xs font-medium ${dark ? 'text-white/80' : 'text-ink-soft'}`}>View all →</span>
                                  </div>
                                  <div className="flex gap-2">
                                    {Array.from({ length: Math.min(block.count, 6) }).map((_, k) => (
                                      <div
                                        key={k}
                                        className={`h-10 flex-1 rounded ${dark ? 'bg-white/25' : 'bg-black/10'}`}
                                      />
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          <p className="mt-1 text-xs text-ink-soft">
                            Each block shows up to {Math.min(Math.max(...catBlocks.map((b) => b.count)), 6)} product
                            placeholders here; the live page shows the real products.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Brand statement band */}
            <div className="rounded-lg border border-gray-100 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="block text-sm font-medium">Brand statement band</span>
                  <span className="block text-xs text-ink-soft">Dark section with a headline, text, button and image</span>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={band.enabled} onChange={(e) => setBand({ enabled: e.target.checked })} />
                  Show
                </label>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Eyebrow</label>
                  <input className="input" value={band.eyebrow} onChange={(e) => setBand({ eyebrow: e.target.value })} placeholder="DD Accessories × You" />
                </div>
                <div>
                  <label className="label">Title</label>
                  <input className="input" value={band.title} onChange={(e) => setBand({ title: e.target.value })} placeholder="Crafted for everyday style" />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Text</label>
                  <textarea className="input" rows={2} value={band.text} onChange={(e) => setBand({ text: e.target.value })} placeholder="Premium lifestyle accessories…" />
                </div>
                <div>
                  <label className="label">Button text</label>
                  <input className="input" value={band.button_label} onChange={(e) => setBand({ button_label: e.target.value })} placeholder="Our story" />
                </div>
                <div>
                  <label className="label">Button link</label>
                  <input className="input" value={band.button_href} onChange={(e) => setBand({ button_href: e.target.value })} placeholder="/about" />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Image</label>
                  <div className="flex items-center gap-3">
                    {band.image ? (
                      <div className="relative h-20 w-32 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={band.image} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setBand({ image: '' })}
                          className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-black/60 text-xs text-white"
                          aria-label="Remove image"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div className="flex h-20 w-32 items-center justify-center rounded-lg border border-dashed border-gray-300 text-xs text-ink-soft">
                        No image
                      </div>
                    )}
                    <button type="button" onClick={() => setBandPicker(true)} className="btn-outline">
                      {band.image ? 'Change' : 'Select image'}
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">Leave a field blank to use the default. Clear the button text to hide the button.</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save sections'}
              </button>
            </div>
          </form>
        )}
      </div>

      {picker !== null && (
        <MediaPicker
          onClose={() => setPicker(null)}
          onSelect={(urls) => {
            if (urls[0]) setSlide(picker.idx, { [picker.field]: urls[0] });
          }}
        />
      )}

      {secPicker !== null && (
        <MediaPicker
          onClose={() => setSecPicker(null)}
          onSelect={(urls) => {
            if (urls[0]) setSection(secPicker, { bg_image: urls[0] });
          }}
        />
      )}

      {blockPicker !== null && (
        <MediaPicker
          onClose={() => setBlockPicker(null)}
          onSelect={(urls) => {
            if (urls[0]) setCatBlock(blockPicker, { bg_image: urls[0] });
          }}
        />
      )}

      {bandPicker && (
        <MediaPicker
          onClose={() => setBandPicker(false)}
          onSelect={(urls) => {
            if (urls[0]) setBand({ image: urls[0] });
          }}
        />
      )}
    </div>
  );
}
