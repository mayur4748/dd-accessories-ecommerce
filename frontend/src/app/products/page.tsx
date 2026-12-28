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

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Shop</h1>
          <p className="text-sm text-ink-soft">{meta.total} products</p>
        </div>
        <SortSelect />
      </div>

      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <CatalogFilters categories={categories} />

        <div>
          {products.length === 0 ? (
            <div className="card p-12 text-center text-ink-soft">
              No products match your filters.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav className="mt-8 flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={pageHref(p)}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border text-sm ${
                    p === page
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-gray-200 bg-white hover:bg-gray-50'
                  }`}
                >
                  {p}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
