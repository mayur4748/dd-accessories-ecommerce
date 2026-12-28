import Link from 'next/link';
import Image from 'next/image';
import { api } from '@/lib/api';
import type { Product, Category } from '@/lib/types';
import { ProductCard } from '@/components/ProductCard';

export const revalidate = 60;

async function getData() {
  try {
    const [featured, newest, cats] = await Promise.all([
      api.get<{ products: Product[] }>('/products?featured=true&limit=8', { auth: false, next: { revalidate: 60 } }),
      api.get<{ products: Product[] }>('/products?sort=newest&limit=8', { auth: false, next: { revalidate: 60 } }),
      api.get<{ categories: Category[] }>('/categories', { auth: false, next: { revalidate: 300 } }),
    ]);
    return { featured: featured.products, newest: newest.products, categories: cats.categories };
  } catch {
    return { featured: [], newest: [], categories: [] };
  }
}

export default async function HomePage() {
  const { featured, newest, categories } = await getData();

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 text-white">
        <div className="container-page grid items-center gap-8 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="badge bg-white/20 text-white">New season · 2026</span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight sm:text-5xl">
              Accessories that complete your style.
            </h1>
            <p className="mt-4 max-w-md text-brand-100">
              Discover curated watches, bags, sunglasses, and jewellery. Premium quality,
              honest prices, secure checkout.
            </p>
            <div className="mt-8 flex gap-3">
              <Link href="/products" className="btn bg-white text-brand-700 hover:bg-brand-50">
                Shop now
              </Link>
              <Link href="/products?featured=true" className="btn border border-white/40 text-white hover:bg-white/10">
                View featured
              </Link>
            </div>
          </div>
          <div className="relative hidden h-80 lg:block">
            <Image
              src="https://picsum.photos/seed/dd-hero/900/700"
              alt="DD Accessories collection"
              fill
              className="rounded-2xl object-cover shadow-2xl"
              priority
            />
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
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
      <ProductRow title="Featured products" products={featured} href="/products?featured=true" />
      {/* Newest */}
      <ProductRow title="New arrivals" products={newest} href="/products?sort=newest" />

      {/* Value props */}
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
