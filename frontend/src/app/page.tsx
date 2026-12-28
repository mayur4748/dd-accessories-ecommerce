import Link from 'next/link';
import Image from 'next/image';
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
interface Sections {
  categories: boolean;
  featured: boolean;
  new_arrivals: boolean;
  value_props: boolean;
}

async function getData() {
  try {
    const [featured, newest, cats, settings] = await Promise.all([
      api.get<{ products: Product[] }>('/products?featured=true&limit=8', { auth: false, next: { revalidate: 60 } }),
      api.get<{ products: Product[] }>('/products?sort=newest&limit=8', { auth: false, next: { revalidate: 60 } }),
      api.get<{ categories: Category[] }>('/categories', { auth: false, next: { revalidate: 300 } }),
      api.get<{ settings: { homepage?: { hero?: Hero; sections?: Sections } } }>('/settings/public', {
        auth: false,
        next: { revalidate: 60 },
      }),
    ]);
    return {
      featured: featured.products,
      newest: newest.products,
      categories: cats.categories,
      homepage: settings.settings.homepage || {},
    };
  } catch {
    return { featured: [], newest: [], categories: [], homepage: {} as { hero?: Hero; sections?: Sections } };
  }
}

export default async function HomePage() {
  const { featured, newest, categories, homepage } = await getData();
  const hero = homepage.hero;
  const sections: Sections = {
    categories: homepage.sections?.categories !== false,
    featured: homepage.sections?.featured !== false,
    new_arrivals: homepage.sections?.new_arrivals !== false,
    value_props: homepage.sections?.value_props !== false,
  };

  return (
    <div>
      {/* Hero slider */}
      {hero?.enabled && hero.slides?.length > 0 && (
        <HeroSlider slides={hero.slides} autoplay={hero.autoplay} interval={hero.interval} />
      )}

      {/* Categories */}
      {sections.categories && categories.length > 0 && (
        <section className="container-page py-12">
          <h2 className="mb-6 text-2xl font-bold">Shop by category</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/products?category=${c.slug}`}
                className="card group overflow-hidden text-center"
              >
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
        </section>
      )}

      {/* Featured */}
      {sections.featured && (
        <ProductRow title="Featured products" products={featured} href="/products?featured=true" />
      )}
      {/* Newest */}
      {sections.new_arrivals && (
        <ProductRow title="New arrivals" products={newest} href="/products?sort=newest" />
      )}

      {/* Value props */}
      {sections.value_props && (
        <section className="container-page grid gap-4 py-12 sm:grid-cols-3">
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
        </section>
      )}
    </div>
  );
}

function ProductRow({ title, products, href }: { title: string; products: Product[]; href: string }) {
  if (!products.length) return null;
  return (
    <section className="container-page py-8">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-bold">{title}</h2>
        <Link href={href} className="text-sm font-medium text-brand-700 hover:underline">
          View all →
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {products.slice(0, 8).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
