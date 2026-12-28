import Link from 'next/link';
import type { Metadata } from 'next';
import { api } from '@/lib/api';
import type { Product, Category } from '@/lib/types';
import { ProductCard } from '@/components/ProductCard';
import { CatalogFilters, SortSelect } from '@/components/CatalogFilters';

export const metadata: Metadata = {
  title: 'Shop all accessories',
  description: 'Browse the full DD Accessories catalog with search, filters and sorting.',
};

type SearchParams = Record<string, string | string[] | undefined>;

function buildQuery(sp: SearchParams): string {
  const allowed = ['q', 'category', 'minPrice', 'maxPrice', 'featured', 'inStock', 'sort', 'page', 'limit'];
  const qs = new URLSearchParams();
  for (const key of allowed) {
    const v = sp[key];
    if (typeof v === 'string' && v !== '') qs.set(key, v);
  }
  if (!qs.get('limit')) qs.set('limit', '12');
  return qs.toString();
}

async function getData(sp: SearchParams) {
  const query = buildQuery(sp);
  try {
    const [prodRes, catRes] = await Promise.all([
      api.getWithMeta<{ products: Product[] }>(`/products?${query}`, { auth: false, cache: 'no-store' }),
      api.get<{ categories: Category[] }>('/categories', { auth: false, next: { revalidate: 300 } }),
    ]);
    return { products: prodRes.data.products, meta: prodRes.meta, categories: catRes.categories };
  } catch {
    return { products: [], meta: { total: 0, page: 1, limit: 12, totalPages: 1 }, categories: [] };
  }
}

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const { products, meta, categories } = await getData(searchParams);
  const page = meta.page || 1;
  const totalPages = meta.totalPages || 1;

  const pageHref = (p: number) => {
    const qs = new URLSearchParams();
    Object.entries(searchParams).forEach(([k, v]) => {
      if (typeof v === 'string' && v) qs.set(k, v);
    });
    qs.set('page', String(p));
    return `/products?${qs.toString()}`;
  };

  const start = products.length ? (page - 1) * meta.limit + 1 : 0;
  const end = (page - 1) * meta.limit + products.length;

  return (
    <div className="container-page py-10">
      {/* Hero header */}
      <header className="mb-8 border-b border-gray-100 pb-6">
        <nav className="mb-2 text-sm text-ink-soft">
          <Link href="/" className="hover:text-brand-700">
            Home
          </Link>
          <span className="mx-2 text-gray-300">/</span>
          <span className="text-ink">Shop</span>
        </nav>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Shop all accessories</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Browse the full DD Accessories catalog — find your perfect fit with search, filters and
          sorting.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <CatalogFilters categories={categories} />

        <div>
          {/* Toolbar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">
              {meta.total > 0 ? (
                <>
                  Showing <span className="font-semibold text-ink">{start}–{end}</span> of{' '}
                  <span className="font-semibold text-ink">{meta.total}</span> products
                </>
              ) : (
                'No products found'
              )}
            </p>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-ink-soft">Sort by</span>
              <SortSelect />
            </div>
          </div>

          {products.length === 0 ? (
            <div className="card flex flex-col items-center gap-2 p-16 text-center">
              <span className="text-4xl">🔍</span>
              <p className="font-semibold">No products match your filters</p>
              <p className="text-sm text-ink-soft">Try clearing some filters to see more.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav className="mt-10 flex items-center justify-center gap-4">
              {page > 1 ? (
                <Link href={pageHref(page - 1)} className="btn-outline">
                  ← Previous
                </Link>
              ) : (
                <span className="btn-outline pointer-events-none opacity-50">← Previous</span>
              )}

              <span className="text-sm font-medium text-ink-soft">
                Page {page} of {totalPages}
              </span>

              {page < totalPages ? (
                <Link href={pageHref(page + 1)} className="btn-outline">
                  Next →
                </Link>
              ) : (
                <span className="btn-outline pointer-events-none opacity-50">Next →</span>
              )}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
