import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { Page } from '@/lib/types';
import { Breadcrumbs } from '@/components/PageHeader';
import { TitleSync } from '@/components/TitleSync';

export const revalidate = 60;

interface PublicSettings {
  general: {
    site_name: string;
    tagline: string;
    support_email: string;
    support_phone: string;
    address: string;
    business_hours: string;
  };
  seo?: { og_image?: string };
}

// The About page body is managed from the CMS (admin → Pages, slug "about").
async function getAbout(): Promise<Page | null> {
  try {
    const data = await api.get<{ page: Page }>('/pages/about', {
      auth: false,
      next: { revalidate: 60 },
    });
    return data.page;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    return null;
  }
}

// Brand name + contact details for the hero and CTA.
async function getSettings(): Promise<PublicSettings | null> {
  try {
    const data = await api.get<{ settings: PublicSettings }>('/settings/public', {
      auth: false,
      next: { revalidate: 60 },
    });
    return data.settings;
  } catch {
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const page = await getAbout();
  if (!page) return { title: 'About Us' };
  return {
    title: page.meta_title || page.title,
    description: page.meta_description || undefined,
  };
}

// Headline figures. These are presentational — tweak the numbers to match the
// business (there is no live source for them yet).
const STATS: { value: string; label: string }[] = [
  { value: '10+', label: 'Years in business' },
  { value: '50k+', label: 'Happy customers' },
  { value: '1,200+', label: 'Products shipped' },
  { value: '4.8★', label: 'Average rating' },
];

const VALUES: { icon: string; title: string; body: string }[] = [
  {
    icon: '✨',
    title: 'Quality first',
    body: 'Every piece is hand-picked and quality-checked so it looks and lasts the way it should.',
  },
  {
    icon: '🏷️',
    title: 'Honest pricing',
    body: 'Premium accessories at fair prices — no inflated tags, no gimmicks, just real value.',
  },
  {
    icon: '💬',
    title: 'Customer-first',
    body: 'Friendly support, easy 7-day returns, and help whenever you need it, before and after you buy.',
  },
  {
    icon: '🔒',
    title: 'Secure & reliable',
    body: 'Protected checkout and dependable, tracked delivery on every single order.',
  },
];

export default async function AboutPage() {
  const [page, settings] = await Promise.all([getAbout(), getSettings()]);
  if (!page) notFound();

  const g = settings?.general;
  const brand = g?.site_name || 'DD Accessories';
  const tagline = g?.tagline || 'Premium lifestyle accessories';
  const storyImage = settings?.seo?.og_image || 'https://picsum.photos/seed/dd-about/1000/800';

  return (
    <div>
      <TitleSync title={page.title} />

      {/* Hero band */}
      <header className="mx-[calc(50%-50vw)] border-b border-brand-800/20 bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 text-white">
        <div className="container-page py-14 sm:py-20">
          <div className="[&_a]:text-white/70 [&_a:hover]:text-white [&_span]:text-white/90">
            <Breadcrumbs current={page.title} />
          </div>
          <p className="mt-6 inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
            About us
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            We’re {brand}.
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/85">{tagline}</p>
        </div>
      </header>

      {/* Our story — CMS content beside an image */}
      <section className="container-page py-14 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-700">Our story</h2>
            <article
              className="cms-content mt-4 space-y-4 leading-relaxed text-ink-soft"
              dangerouslySetInnerHTML={{ __html: page.content }}
            />
          </div>
          <div className="order-1 lg:order-2">
            <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={storyImage} alt={`${brand} — about`} className="aspect-[5/4] h-full w-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="mx-[calc(50%-50vw)] border-y border-gray-200 bg-gray-50">
        <div className="container-page grid grid-cols-2 gap-6 py-10 sm:py-12 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <div className="text-3xl font-bold tracking-tight text-brand-700 sm:text-4xl">{s.value}</div>
              <div className="mt-1 text-sm text-ink-soft">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="container-page py-14 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight">What we stand for</h2>
          <p className="mt-3 text-ink-soft">
            The principles behind everything we design, stock and ship.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v) => (
            <div key={v.title} className="card h-full p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-2xl">
                {v.icon}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{v.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{v.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Contact CTA */}
      <section className="container-page pb-16 sm:pb-24">
        <div className="mx-[calc(50%-50vw)] bg-gradient-to-br from-brand-700 to-brand-800 sm:mx-0 sm:rounded-3xl">
          <div className="container-page flex flex-col items-center gap-6 py-12 text-center text-white sm:px-10 sm:py-14">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Have a question?</h2>
              <p className="mt-3 max-w-xl text-white/85">
                We’d love to hear from you. Reach out and our team will get back to you shortly.
              </p>
            </div>

            {(g?.support_email || g?.support_phone || g?.business_hours) && (
              <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm text-white/85">
                {g?.support_email && (
                  <a href={`mailto:${g.support_email}`} className="hover:text-white">
                    ✉️ {g.support_email}
                  </a>
                )}
                {g?.support_phone && (
                  <a href={`tel:${g.support_phone}`} className="hover:text-white">
                    📞 {g.support_phone}
                  </a>
                )}
                {g?.business_hours && <span>🕑 {g.business_hours}</span>}
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/contact" className="rounded-lg bg-white px-5 py-2.5 font-semibold text-brand-700 transition hover:bg-brand-50">
                Contact us
              </Link>
              <Link href="/products" className="rounded-lg border border-white/40 px-5 py-2.5 font-semibold text-white transition hover:bg-white/10">
                Shop products
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
