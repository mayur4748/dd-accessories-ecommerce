import Link from 'next/link';
import type { Metadata } from 'next';
import { SmartImage } from '@/components/SmartImage';
import type { CSSProperties, ReactNode } from 'react';
import { api } from '@/lib/api';
import type { Product, Category } from '@/lib/types';
import { ProductCard } from '@/components/ProductCard';
import { HeroSlider, type HeroSlide } from '@/components/HeroSlider';

export const revalidate = 60;

// Canonical for the home page (title/description are inherited from the root layout).
export const metadata: Metadata = { alternates: { canonical: '/' } };

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

interface Hero {
  enabled: boolean;
  autoplay: boolean;
  interval: number;
  slides: HeroSlide[];
}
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
interface BrandBand {
  enabled?: boolean;
  eyebrow?: string;
  title?: string;
  text?: string;
  button_label?: string;
  button_href?: string;
  image?: string;
}
interface Sections {
  brand_band?: BrandBand;
  categories: SectionCfg;
  featured: SectionCfg;
  new_arrivals: SectionCfg;
  value_props: SectionCfg;
}
interface Homepage {
  hero?: Hero;
  sections?: Partial<Sections>;
}
interface PublicGeneral {
  site_name?: string;
  tagline?: string;
  currency_symbol?: string;
  logo_url?: string;
}
interface PublicApp {
  free_shipping_threshold?: number;
}

const SECTION_FALLBACK: SectionCfg = { enabled: true, bg_color: '', bg_image: '' };

// Full-width background style for a section (image overrides colour).
function bgStyle(cfg?: SectionCfg): CSSProperties | undefined {
  if (cfg?.bg_image) {
    return { backgroundImage: `url("${cfg.bg_image}")`, backgroundSize: 'cover', backgroundPosition: 'center' };
  }
  if (cfg?.bg_color) return { backgroundColor: cfg.bg_color };
  return undefined;
}

async function getData() {
  let homepage: Homepage = {};
  let general: PublicGeneral = {};
  let app: PublicApp = {};
  try {
    const settings = await api.get<{
      settings: { homepage?: Homepage; general?: PublicGeneral; application?: PublicApp };
    }>('/settings/public', { auth: false, next: { revalidate: 60 } });
    homepage = settings.settings.homepage || {};
    general = settings.settings.general || {};
    app = settings.settings.application || {};
  } catch {
    /* fall back to defaults */
  }

  const sec = homepage.sections || {};
  const featCount = sec.featured?.count ?? 8;
  const newCount = sec.new_arrivals?.count ?? 8;

  try {
    const [featured, newest, cats] = await Promise.all([
      api.get<{ products: Product[] }>(`/products?featured=true&limit=${featCount}`, { auth: false, next: { revalidate: 60 } }),
      api.get<{ products: Product[] }>(`/products?sort=newest&limit=${newCount}`, { auth: false, next: { revalidate: 60 } }),
      api.get<{ categories: Category[] }>('/categories', { auth: false, next: { revalidate: 300 } }),
    ]);

    // Resolve the per-category product blocks (each becomes its own row).
    const catBlocks = (sec.categories?.blocks ?? []).filter((b) => b && b.id);
    const categoryBlocks = (
      await Promise.all(
        catBlocks.map(async (block) => {
          const category = cats.categories.find((c) => c.id === block.id);
          if (!category) return null;
          try {
            const r = await api.get<{ products: Product[] }>(
              `/products?category=${category.slug}&limit=${block.count || 8}`,
              { auth: false, next: { revalidate: 60 } },
            );
            return { block, category, products: r.products };
          } catch {
            return { block, category, products: [] as Product[] };
          }
        }),
      )
    ).filter(Boolean) as { block: CategoryBlock; category: Category; products: Product[] }[];

    return { featured: featured.products, newest: newest.products, categories: cats.categories, categoryBlocks, homepage, general, app };
  } catch {
    return { featured: [], newest: [], categories: [], categoryBlocks: [], homepage, general, app };
  }
}

export default async function HomePage() {
  const { featured, newest, categories, categoryBlocks, homepage, general, app } = await getData();
  const hero = homepage.hero;
  const s = homepage.sections || {};
  const cfg = (k: keyof Sections): SectionCfg => ({ ...SECTION_FALLBACK, ...(s[k] as SectionCfg | undefined) });

  const catCfg = cfg('categories');
  const featCfg = cfg('featured');
  const newCfg = cfg('new_arrivals');
  const vpCfg = cfg('value_props');
  const band: BrandBand = (s.brand_band as BrandBand) || {};
  const selectedCatIds = catCfg.category_ids ?? [];
  const shownCategories = selectedCatIds.length
    ? (selectedCatIds.map((id) => categories.find((c) => c.id === id)).filter(Boolean) as Category[])
    : categories.slice(0, catCfg.count ?? categories.length);

  const brand = general.site_name || 'DD Accessories';
  const symbol = general.currency_symbol || '₹';
  const freeShip = app.free_shipping_threshold ?? 999;
  const heroShown = Boolean(hero?.enabled && (hero.slides?.length ?? 0) > 0);

  // Organization + WebSite structured data for the home page.
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: brand,
        url: siteUrl,
        ...(general.logo_url ? { logo: general.logo_url } : {}),
      },
      {
        '@type': 'WebSite',
        name: brand,
        url: siteUrl,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${siteUrl}/products?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />

      {/* Fallback H1 when the hero (which carries the H1) is hidden, so the page
          always has exactly one H1 for SEO. Visually hidden, read by crawlers. */}
      {!heroShown && (
        <h1 className="sr-only">{general.tagline ? `${brand} - ${general.tagline}` : brand}</h1>
      )}

      {/* Hero slider */}
      {heroShown && (
        <HeroSlider slides={hero!.slides!} autoplay={hero!.autoplay} interval={hero!.interval} />
      )}

      {/* Shop by category - editorial tiles */}
      {catCfg.enabled && shownCategories.length > 0 && (
        <section style={bgStyle(catCfg)}>
          <div className="container-page py-16 sm:py-20">
            <SectionHead
              eyebrow={catCfg.eyebrow || 'Made for the way you style'}
              title={catCfg.title || 'Built for every look'}
              sub={catCfg.sub || 'Watches, bags, sunglasses, jewellery and more - curated for your everyday.'}
              href="/products"
              cta="Shop all"
            />
            <CategoryTiles categories={shownCategories.slice(0, 6)} />
          </div>
        </section>
      )}

      {/* Bestsellers / Featured */}
      {featCfg.enabled && featured.length > 0 && (
        <section style={bgStyle(featCfg)}>
          <div className="container-page py-16 sm:py-20">
            <SectionHead
              eyebrow={featCfg.eyebrow || 'Customer favourites'}
              title={featCfg.title || 'The bestsellers'}
              sub={featCfg.sub || 'The pieces our customers reach for first.'}
              href="/products?featured=true"
              cta="View all"
            />
            <ProductGrid products={featured} />
          </div>
        </section>
      )}

      {/* Per-category product blocks (admin-configured) */}
      {catCfg.enabled &&
        categoryBlocks.map(({ block, category, products }) =>
          products.length ? (
            <section key={category.id} style={bgStyle({ enabled: true, bg_color: block.bg_color, bg_image: block.bg_image })}>
              <div className="container-page py-16 sm:py-20">
                <SectionHead
                  eyebrow="Collection"
                  title={block.label || category.name}
                  href={`/products?category=${category.slug}`}
                  cta="View all"
                />
                <ProductGrid products={products} />
              </div>
            </section>
          ) : null,
        )}

      {/* Brand statement band (admin-managed) */}
      {band.enabled !== false && (
      <section className="mx-[calc(50%-50vw)] bg-ink text-white">
        <div className="container-page grid items-center gap-10 py-16 lg:grid-cols-2 lg:py-24">
          <div className="max-w-xl">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-brand-300">{band.eyebrow || `${brand} × You`}</p>
            <h2 className="text-3xl font-extrabold uppercase leading-[1.05] tracking-tight sm:text-4xl lg:text-5xl">
              {band.title || 'Crafted for everyday style'}
            </h2>
            <p className="mt-5 max-w-md text-white/70">
              {band.text || `Premium lifestyle accessories, chosen with care and priced honestly. Discover the story behind ${brand}.`}
            </p>
            {(band.button_label ?? 'Our story') && (
              <Link
                href={band.button_href || '/about'}
                className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold uppercase tracking-wide text-ink transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                {band.button_label || 'Our story'} <span aria-hidden>→</span>
              </Link>
            )}
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl ring-1 ring-white/10">
            <SmartImage
              src={band.image || 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=80'}
              alt={`${brand} lifestyle`}
              fill
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>
      )}

      {/* New arrivals */}
      {newCfg.enabled && newest.length > 0 && (
        <section style={bgStyle(newCfg)}>
          <div className="container-page py-16 sm:py-20">
            <SectionHead
              eyebrow={newCfg.eyebrow || 'Just dropped'}
              title={newCfg.title || 'New arrivals'}
              sub={newCfg.sub || 'Fresh picks added to the collection.'}
              href="/products?sort=newest"
              cta="View all"
            />
            <ProductGrid products={newest} />
          </div>
        </section>
      )}

      {/* Benefits / trust */}
      {vpCfg.enabled && (
        <section style={bgStyle(vpCfg)}>
          <div className="container-page py-16 sm:py-20">
            <SectionHead
              eyebrow={vpCfg.eyebrow || 'Why shop with us'}
              title={vpCfg.title || 'Built on trust'}
              sub={vpCfg.sub || undefined}
            />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <BenefitTile icon="🚚" title="Free shipping" sub={`On all orders over ${symbol}${freeShip}`} />
              <BenefitTile icon="🔒" title="Secure payments" sub="Razorpay-protected checkout" />
              <BenefitTile icon="↩️" title="Easy returns" sub="7-day hassle-free returns" />
              <BenefitTile icon="✨" title="Premium quality" sub="Hand-picked, quality-checked" />
            </div>
          </div>
        </section>
      )}

      {/* Closing CTA */}
      <section className="container-page pb-16 sm:pb-24">
        <div className="mx-[calc(50%-50vw)] bg-gradient-to-br from-brand-700 to-brand-800 sm:mx-0 sm:rounded-3xl">
          <div className="container-page flex flex-col items-center gap-6 py-16 text-center text-white sm:py-20">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-white/70">Find your style</p>
              <h2 className="text-3xl font-extrabold uppercase leading-[1.05] tracking-tight sm:text-4xl lg:text-5xl">
                Your everyday essentials
              </h2>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-semibold uppercase tracking-wide text-brand-700 transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              Explore the shop <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ---------- editorial building blocks ---------- */

function SectionHead({
  eyebrow,
  title,
  sub,
  href,
  cta,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
  href?: string;
  cta?: string;
}) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-brand-600">{eyebrow}</p>
        )}
        <h2 className="text-3xl font-extrabold uppercase leading-[1.05] tracking-tight sm:text-4xl lg:text-5xl">
          {title}
        </h2>
        {sub && <p className="mt-3 text-ink-soft">{sub}</p>}
      </div>
      {href && cta && (
        <Link
          href={href}
          className="shrink-0 text-sm font-semibold uppercase tracking-wide text-brand-700 hover:underline"
        >
          {cta} →
        </Link>
      )}
    </div>
  );
}

function CategoryTiles({ categories }: { categories: Category[] }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((c) => (
        <Link
          key={c.id}
          href={`/products?category=${c.slug}`}
          className="group relative aspect-[4/5] overflow-hidden rounded-3xl bg-gray-100"
        >
          <SmartImage
            src={c.image_url || `https://picsum.photos/seed/${c.slug}/800/1000`}
            alt={c.name}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 text-white">
            <h3 className="text-2xl font-bold uppercase tracking-tight">{c.name}</h3>
            <span className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-white/85">
              Shop now <span className="transition group-hover:translate-x-1">→</span>
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}

function ProductGrid({ products }: { products: Product[] }) {
  if (!products.length) return null;
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

function BenefitTile({ icon, title, sub }: { icon: ReactNode; title: string; sub: string }) {
  return (
    <div className="card flex items-start gap-4 rounded-2xl p-6">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-2xl">{icon}</span>
      <div>
        <div className="font-bold uppercase tracking-tight">{title}</div>
        <div className="mt-1 text-sm text-ink-soft">{sub}</div>
      </div>
    </div>
  );
}
