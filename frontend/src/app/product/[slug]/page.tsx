import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { api, ApiError } from '@/lib/api';
import type { Product } from '@/lib/types';
import { formatCurrency, num, discountPercent, formatDate } from '@/lib/format';
import { ProductDetailActions } from '@/components/ProductDetailActions';

export const revalidate = 60;

async function getProduct(slug: string): Promise<Product | null> {
  try {
    const data = await api.get<{ product: Product }>(`/products/${slug}`, {
      auth: false,
      next: { revalidate: 60 },
    });
    return data.product;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    return null;
  }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const product = await getProduct(params.slug);
  if (!product) return { title: 'Product not found' };
  const desc = (product.description || '').slice(0, 160);
  const img = product.primary_image || product.images?.[0]?.url;
  return {
    title: product.name,
    description: desc,
    openGraph: {
      title: product.name,
      description: desc,
      images: img ? [img] : [],
      type: 'website',
    },
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await getProduct(params.slug);
  if (!product) notFound();

  const price = num(product.price);
  const compare = num(product.compare_at_price);
  const off = discountPercent(price, compare);
  const images = product.images?.length
    ? product.images
    : [{ id: '0', url: product.primary_image || 'https://picsum.photos/seed/dd/800/800', alt: product.name, is_primary: true, sort_order: 0 }];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    sku: product.sku,
    image: images.map((i) => i.url),
    offers: {
      '@type': 'Offer',
      priceCurrency: product.currency,
      price: price,
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    aggregateRating:
      product.rating_count > 0
        ? {
            '@type': 'AggregateRating',
            ratingValue: num(product.rating_avg),
            reviewCount: product.rating_count,
          }
        : undefined,
  };

  const savings = compare > price ? compare - price : 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  return (
    <div className="container-page py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav className="mb-6 text-sm text-ink-soft">
        <Link href="/" className="hover:text-brand-700">Home</Link>
        <span className="mx-2 text-gray-300">/</span>
        <Link href="/products" className="hover:text-brand-700">Shop</Link>
        {product.category_name && (
          <>
            <span className="mx-2 text-gray-300">/</span>
            <Link href={`/products?category=${product.category_slug}`} className="hover:text-brand-700">
              {product.category_name}
            </Link>
          </>
        )}
        <span className="mx-2 text-gray-300">/</span>
        <span className="text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="relative aspect-square overflow-hidden rounded-2xl border border-gray-100 bg-gray-100">
            <Image src={images[0].url} alt={images[0].alt || product.name} fill sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" priority />
            {off && <span className="badge absolute left-3 top-3 bg-red-500 text-white">-{off}%</span>}
            {product.stock <= 0 && (
              <span className="badge absolute right-3 top-3 bg-gray-800 text-white">Sold out</span>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-4 grid grid-cols-4 gap-3">
              {images.map((img) => (
                <div key={img.id} className="relative aspect-square cursor-pointer overflow-hidden rounded-xl border border-gray-100 bg-gray-100 transition hover:ring-2 hover:ring-brand-400">
                  <Image src={img.url} alt={img.alt || product.name} fill sizes="120px" className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          {product.category_name && (
            <Link href={`/products?category=${product.category_slug}`} className="text-sm font-medium text-brand-700 hover:underline">
              {product.category_name}
            </Link>
          )}
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{product.name}</h1>
          <div className="mt-2 flex items-center gap-2 text-sm">
            <span className="text-amber-500">{'★'.repeat(Math.round(num(product.rating_avg)))}</span>
            <span className="text-ink-soft">
              {num(product.rating_avg).toFixed(1)} ({product.rating_count} reviews)
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-bold">{formatCurrency(price, product.currency)}</span>
            {compare > price && (
              <span className="text-lg text-ink-soft line-through">{formatCurrency(compare, product.currency)}</span>
            )}
            {savings > 0 && (
              <span className="badge bg-green-100 text-green-700">
                Save {formatCurrency(savings, product.currency)}
              </span>
            )}
          </div>

          {/* Stock + SKU */}
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            {product.stock <= 0 ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-red-600">
                <span className="h-2 w-2 rounded-full bg-red-500" /> Out of stock
              </span>
            ) : lowStock ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-amber-600">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> Only {product.stock} left
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-green-600">
                <span className="h-2 w-2 rounded-full bg-green-500" /> In stock
              </span>
            )}
            {product.sku && <span className="text-ink-soft">SKU: {product.sku}</span>}
          </div>

          <p className="mt-4 leading-relaxed text-ink-soft">{product.description}</p>

          {product.attributes && Object.keys(product.attributes).length > 0 && (
            <dl className="mt-5 overflow-hidden rounded-xl border border-gray-100 text-sm">
              {Object.entries(product.attributes).map(([k, v], idx) => (
                <div
                  key={k}
                  className={`flex gap-4 px-4 py-2.5 ${idx % 2 === 0 ? 'bg-gray-50/60' : 'bg-white'}`}
                >
                  <dt className="w-32 shrink-0 font-medium capitalize text-ink-soft">{k}</dt>
                  <dd className="text-ink">{String(v)}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="my-6 h-px bg-gray-100" />
          <ProductDetailActions product={product} />

          {/* Trust features */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Feature title="Free shipping" hint="On orders over ₹999" />
            <Feature title="Easy returns" hint="7-day return policy" />
            <Feature title="Secure checkout" hint="Protected payments" />
          </div>
        </div>
      </div>

      {/* Reviews */}
      {product.reviews && product.reviews.length > 0 && (
        <section className="mt-14 border-t border-gray-100 pt-10">
          <div className="mb-6 flex items-center gap-4">
            <h2 className="text-xl font-bold">Customer reviews</h2>
            <span className="flex items-center gap-1.5 text-sm text-ink-soft">
              <span className="text-amber-500">{'★'.repeat(Math.round(num(product.rating_avg)))}</span>
              {num(product.rating_avg).toFixed(1)} · {product.rating_count} reviews
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {product.reviews.map((r) => (
              <div key={r.id} className="card p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold uppercase text-brand-700">
                    {r.user_name.charAt(0)}
                  </span>
                  <div className="flex-1">
                    <span className="block font-medium leading-tight">{r.user_name}</span>
                    <span className="text-xs text-ink-soft">{formatDate(r.created_at)}</span>
                  </div>
                  <span className="text-amber-500">{'★'.repeat(r.rating)}</span>
                </div>
                {r.title && <p className="mt-3 font-medium">{r.title}</p>}
                {r.body && <p className="mt-1 text-sm leading-relaxed text-ink-soft">{r.body}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Feature({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-gray-100 p-3">
      <svg
        className="mt-0.5 shrink-0 text-brand-600"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <path d="m9 11 3 3L22 4" />
      </svg>
      <div>
        <p className="text-sm font-semibold leading-tight">{title}</p>
        <p className="text-xs text-ink-soft">{hint}</p>
      </div>
    </div>
  );
}
