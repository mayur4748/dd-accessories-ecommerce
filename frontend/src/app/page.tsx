import Link from 'next/link';
import Image from 'next/image';
import type { CSSProperties } from 'react';
import { api } from '@/lib/api';
import type { Product, Category } from '@/lib/types';
import { ProductCard } from '@/components/ProductCard';
import { HeroSlider, type HeroSlide } from '@/components/HeroSlider';

export const revalidate = 60;

interface Hero {
  enabled: boolean;
  autoplay: boolean;
  interval: number;
  slides: HeroSlide[];
}
interface CategoryBlock {
  id: string;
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
}
interface Sections {
  categories: SectionCfg;
  featured: SectionCfg;
  new_arrivals: SectionCfg;
  value_props: SectionCfg;
}
interface Homepage {
  hero?: Hero;
  sections?: Partial<Sections>;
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
  try {
    const settings = await api.get<{ settings: { homepage?: Homepage } }>('/settings/public', {
      auth: false,
      next: { revalidate: 60 },
    });
    homepage = settings.settings.homepage || {};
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

    return { featured: featured.products, newest: newest.products, categories: cats.categories, categoryBlocks, homepage };
  } catch {
    return { featured: [], newest: [], categories: [], categoryBlocks: [], homepage };
  }
}

export default async function HomePage() {
  const { featured, newest, categories, categoryBlocks, homepage } = await getData();
  const hero = homepage.hero;
  const s = homepage.sections || {};
  const cfg = (k: keyof Sections): SectionCfg => ({ ...SECTION_FALLBACK, ...(s[k] as SectionCfg | undefined) });

  const catCfg = cfg('categories');
  const featCfg = cfg('featured');
  const newCfg = cfg('new_arrivals');
  const vpCfg = cfg('value_props');
  const selectedCatIds = catCfg.category_ids ?? [];
  const shownCategories = selectedCatIds.length
    ? (selectedCatIds.map((id) => categories.find((c) => c.id === id)).filter(Boolean) as Category[])
    : categories.slice(0, catCfg.count ?? categories.length);

  return (
    <div>
      {/* Hero slider */}
      {hero?.enabled && (hero.slides?.length ?? 0) > 0 && (
        <HeroSlider slides={hero.slides!} autoplay={hero.autoplay} interval={hero.interval} />
      )}

      {/* Categories — per-category product blocks take priority over the grid */}
      {catCfg.enabled && categoryBlocks.length > 0 &&
        categoryBlocks.map(({ block, category, products }) =>
          products.length ? (
            <ProductRow
              key={category.id}
              title={category.name}
              products={products}
              href={`/products?category=${category.slug}`}
              cfg={{ enabled: true, bg_color: block.bg_color, bg_image: block.bg_image }}
            />
          ) : null,
        )}

      {/* Categories — fallback grid when no per-category blocks are configured */}
      {catCfg.enabled && categoryBlocks.length === 0 && shownCategories.length > 0 && (
        <section style={bgStyle(catCfg)}>
          <div className="container-page py-12">
            <h2 className="mb-6 text-2xl font-bold">Shop by category</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {shownCategories.map((c) => (
                <Link key={c.id} href={`/products?category=${c.slug}`} className="card group overflow-hidden text-center">
                  <div className="relative aspect-square overflow-hidden bg-gray-100">
                    <Image
                      src={c.image_url || `https://picsum.photos/seed/${c.slug}/400/400`}
                      alt={c.name}
                      fill
                      sizes="200px"
                      className="object-cover transition group-hover:scale-105"
                    />
                  </div>
                  <div className="p-2.5 text-sm font-medium">{c.name}</div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured */}
      {featCfg.enabled && (
        <ProductRow title="Featured products" products={featured} href="/products?featured=true" cfg={featCfg} />
      )}
      {/* Newest */}
      {newCfg.enabled && (
        <ProductRow title="New arrivals" products={newest} href="/products?sort=newest" cfg={newCfg} />
      )}

      {/* Value props */}
      {vpCfg.enabled && (
        <section style={bgStyle(vpCfg)}>
          <div className="container-page grid gap-4 py-12 sm:grid-cols-3">
            {[
              ['🚚', 'Free shipping', 'On all orders over ₹999'],
              ['🔒', 'Secure payments', 'Razorpay-protected checkout'],
              ['↩️', 'Easy returns', '7-day hassle-free returns'],
            ].map(([icon, title, sub]) => (
              <div key={title} className="card flex items-center gap-4 p-5">
                <span className="text-3xl">{icon}</span>
                <div>
                  <div className="font-semibold">{title}</div>
                  <div className="text-sm text-ink-soft">{sub}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ProductRow({
  title,
  products,
  href,
  cfg,
}: {
  title: string;
  products: Product[];
  href: string;
  cfg?: SectionCfg;
}) {
  if (!products.length) return null;
  return (
    <section style={bgStyle(cfg)}>
      <div className="container-page py-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold">{title}</h2>
          <Link href={href} className="text-sm font-medium text-brand-700 hover:underline">
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
