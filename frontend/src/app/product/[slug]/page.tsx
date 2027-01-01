import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { api, ApiError } from '@/lib/api';
import type { Product } from '@/lib/types';
import { formatCurrency, num, discountPercent } from '@/lib/format';
import { ProductDetailActions } from '@/components/ProductDetailActions';
import { ProductGallery } from '@/components/ProductGallery';
import { Breadcrumbs } from '@/components/PageHeader';
import { RelatedProducts } from '@/components/RelatedProducts';

export const revalidate = 60;

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

// Store name, used as the product's `brand` in structured data. Shares the
// same /settings/public fetch as getBadges(), so Next dedupes the request.
async function getBrand(): Promise<string> {
  try {
    const data = await api.get<{ settings: { general?: { site_name?: string } } }>(
      '/settings/public',
      { auth: false, next: { revalidate: 60 } }
    );
    return data.settings?.general?.site_name || 'DD Accessories';
  } catch {
    return 'DD Accessories';
  }
}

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

interface Badge {
  title: string;
  hint: string;
  enabled?: boolean;
}

async function getBadges(): Promise<Badge[]> {
  try {
    const data = await api.get<{ settings: { application?: { product_badges?: Badge[] } } }>(
      '/settings/public',
      { auth: false, next: { revalidate: 60 } }
    );
    const badges = data.settings?.application?.product_badges;
    return Array.isArray(badges) ? badges.filter((b) => b.enabled !== false && b.title) : [];
  } catch {
    return [];
  }
}

// Related products: others from the same category (falls back to newest),
// excluding the current product. Best-effort - returns [] on any failure.
async function getRelated(product: Product): Promise<Product[]> {
  try {
    const query = product.category_slug
      ? `category=${encodeURIComponent(product.category_slug)}&limit=12`
      : 'sort=newest&limit=12';
    const data = await api.get<{ products: Product[] }>(`/products?${query}`, {
      auth: false,
      next: { revalidate: 60 },
    });
    return (data.products || []).filter((p) => p.id !== product.id).slice(0, 10);
  } catch {
    return [];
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
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      title: product.name,
      description: desc,
      images: img ? [img] : [],
      type: 'website',
    },
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const [product, badges, brand] = await Promise.all([
    getProduct(params.slug),
    getBadges(),
    getBrand(),
  ]);
  if (!product) notFound();

  const related = await getRelated(product);

  const price = num(product.price);
  const compare = num(product.compare_at_price);
  const off = discountPercent(price, compare);
  const images = product.images?.length
    ? product.images
    : [{ id: '0', url: product.primary_image || 'https://picsum.photos/seed/dd/800/800', alt: product.name, is_primary: true, sort_order: 0 }];

  const productUrl = `${siteUrl}/product/${product.slug}`;
  // priceValidUntil is a recommended Offer field; default to ~1 year out.
  const priceValidUntil = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const ratingCount = num(product.rating_count);
  const ratingAvg = num(product.rating_avg);

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    sku: product.sku,
    brand: { '@type': 'Brand', name: brand },
    image: images.map((i) => i.url),
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: product.currency,
      price: price,
      priceValidUntil,
      itemCondition: 'https://schema.org/NewCondition',
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  // Only emit aggregateRating when real reviews exist - fabricating it risks a
  // Google structured-data penalty.
  if (ratingCount > 0) {
    jsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: ratingAvg,
      reviewCount: ratingCount,
    };
  }

  // Structured breadcrumbs mirroring the visual trail below, so Google can show
  // a breadcrumb path in search results.
  const breadcrumbItems = [
    { name: 'Home', item: `${siteUrl}/` },
    { name: 'Shop', item: `${siteUrl}/products` },
    ...(product.category_name
      ? [{ name: product.category_name, item: `${siteUrl}/products?category=${product.category_slug}` }]
      : []),
    { name: product.name, item: productUrl },
  ];
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbItems.map((b, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: b.name,
      item: b.item,
    })),
  };

  const savings = compare > price ? compare - price : 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  return (
    <div className="container-page py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <div className="mb-6">
        <Breadcrumbs
          crumbs={[
            { label: 'Shop', href: '/products' },
            ...(product.category_name
              ? [{ label: product.category_name, href: `/products?category=${product.category_slug}` }]
              : []),
          ]}
          current={product.name}
        />
      </div>

      <div className="grid gap-10 md:grid-cols-2">
        {/* Gallery */}
        <ProductGallery images={images} productName={product.name} off={off} soldOut={product.stock <= 0} />

        {/* Info */}
        <div>
          {product.category_name && (
            <Link href={`/products?category=${product.category_slug}`} className="text-sm font-medium text-brand-700 hover:underline">
              {product.category_name}
            </Link>
          )}
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{product.name}</h1>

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
          {badges.length > 0 && (
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {badges.map((b, i) => (
                <Feature key={i} title={b.title} hint={b.hint} />
              ))}
            </div>
          )}
        </div>
      </div>

      <RelatedProducts title="You may also like" products={related} />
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
