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

  return (
    <div className="container-page py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav className="mb-6 text-sm text-ink-soft">
        <Link href="/" className="hover:text-brand-700">Home</Link> /{' '}
        <Link href="/products" className="hover:text-brand-700">Shop</Link>
        {product.category_name && (
          <>
            {' / '}
            <Link href={`/products?category=${product.category_slug}`} className="hover:text-brand-700">
              {product.category_name}
            </Link>
          </>
        )}
        {' / '}
        <span className="text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div>
          <div className="relative aspect-square overflow-hidden rounded-xl bg-gray-100">
            <Image src={images[0].url} alt={images[0].alt || product.name} fill sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" priority />
            {off && <span className="badge absolute left-3 top-3 bg-red-500 text-white">-{off}%</span>}
          </div>
          {images.length > 1 && (
            <div className="mt-4 grid grid-cols-4 gap-3">
              {images.map((img) => (
                <div key={img.id} className="relative aspect-square overflow-hidden rounded-lg bg-gray-100">
                  <Image src={img.url} alt={img.alt || product.name} fill sizes="120px" className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          {product.category_name && (
            <Link href={`/products?category=${product.category_slug}`} className="text-sm text-brand-700">
              {product.category_name}
            </Link>
          )}
          <h1 className="mt-1 text-3xl font-bold">{product.name}</h1>
          <div className="mt-2 flex items-center gap-2 text-sm">
            <span className="text-amber-500">{'★'.repeat(Math.round(num(product.rating_avg)))}</span>
            <span className="text-ink-soft">
              {num(product.rating_avg).toFixed(1)} ({product.rating_count} reviews)
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold">{formatCurrency(price, product.currency)}</span>
            {compare > price && (
              <span className="text-lg text-ink-soft line-through">{formatCurrency(compare, product.currency)}</span>
            )}
          </div>

          <p className="mt-4 text-ink-soft">{product.description}</p>

          {product.attributes && Object.keys(product.attributes).length > 0 && (
            <dl className="mt-5 grid grid-cols-2 gap-2 text-sm">
              {Object.entries(product.attributes).map(([k, v]) => (
                <div key={k} className="flex gap-2">
                  <dt className="font-medium capitalize text-ink-soft">{k}:</dt>
                  <dd>{String(v)}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="my-6 h-px bg-gray-100" />
          <ProductDetailActions product={product} />
        </div>
      </div>

      {/* Reviews */}
      {product.reviews && product.reviews.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-bold">Customer reviews</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {product.reviews.map((r) => (
              <div key={r.id} className="card p-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{r.user_name}</span>
                  <span className="text-amber-500">{'★'.repeat(r.rating)}</span>
                </div>
                {r.title && <p className="mt-1 font-medium">{r.title}</p>}
                {r.body && <p className="mt-1 text-sm text-ink-soft">{r.body}</p>}
                <p className="mt-2 text-xs text-ink-soft">{formatDate(r.created_at)}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
