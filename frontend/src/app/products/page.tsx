import Link from 'next/link';
import type { Metadata } from 'next';
import { api } from '@/lib/api';
import type { Product, Category } from '@/lib/types';
import { ProductCard } from '@/components/ProductCard';
import { FilterModal, SortSelect } from '@/components/CatalogFilters';
import { Breadcrumbs } from '@/components/PageHeader';
import { TitleSync } from '@/components/TitleSync';

type SearchParams = Record<string, string | string[] | undefined>;

// Per-category titles/descriptions + a canonical that drops sort/page params
// (so filtered and paginated variants consolidate to the category base URL).
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const categorySlug = typeof searchParams.category === 'string' ? searchParams.category : '';
  let title = 'Shop';
  let description = 'Browse the full DD Accessories catalog with search, filters and sorting.';
  let canonical = '/products';

  if (categorySlug) {
    canonical = `/products?category=${categorySlug}`;
    try {
      const { categories } = await api.get<{ categories: Category[] }>('/categories', {
        auth: false,
        next: { revalidate: 300 },
      });
      const cat = categories.find((c) => c.slug === categorySlug);
      if (cat) {
        title = cat.name;
        description = `Shop ${cat.name} at DD Accessories - premium quality, honest prices, secure checkout.`;
      }
    } catch {
      /* keep defaults */
    }
  }

  return { title, description, alternates: { canonical } };
}

// Default products per page when the admin setting is unavailable.
const DEFAULT_PAGE_SIZE = 15;

function buildQuery(sp: SearchParams, pageSize: number): string {
  const allowed = ['q', 'category', 'minPrice', 'maxPrice', 'featured', 'inStock', 'sort', 'page', 'limit'];
  const qs = new URLSearchParams();
  for (const key of allowed) {
    const v = sp[key];
    if (typeof v === 'string' && v !== '') qs.set(key, v);
  }
  // Page size comes from the admin "Products per page" setting (default 15).
  if (!qs.get('limit')) qs.set('limit', String(pageSize));
  return qs.toString();
}

// Read the admin "Products per page" setting, clamped to a sane range.
async function getPageSize(): Promise<number> {
  try {
    const data = await api.get<{ settings: { application?: { items_per_page?: number } } }>(
      '/settings/public',
      { auth: false, next: { revalidate: 300 } }
    );
    const n = Number(data.settings?.application?.items_per_page);
    if (Number.isFinite(n) && n >= 1 && n <= 60) return n;
  } catch {
    /* fall through */
  }
  return DEFAULT_PAGE_SIZE;
}

async function getData(sp: SearchParams) {
  const pageSize = await getPageSize();
  const query = buildQuery(sp, pageSize);
  try {
    const [prodRes, catRes] = await Promise.all([
      api.getWithMeta<{ products: Product[] }>(`/products?${query}`, { auth: false, cache: 'no-store' }),
      api.get<{ categories: Category[] }>('/categories', { auth: false, next: { revalidate: 300 } }),
    ]);
    return { products: prodRes.data.products, meta: prodRes.meta, categories: catRes.categories };
  } catch {
    return { products: [], meta: { total: 0, page: 1, limit: pageSize, totalPages: 1 }, categories: [] };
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
    <div>
      <TitleSync title="Shop All" />

      {/* Gray header band */}
      <header className="mx-[calc(50%-50vw)] border-b border-gray-200 bg-gray-100">
        <div className="container-page py-12 text-center sm:py-16">
          <h1 className="text-3xl font-extrabold uppercase tracking-tight sm:text-4xl">Shop All</h1>
          <p className="mt-3 text-sm uppercase tracking-[0.18em] text-ink-soft">
            Premium lifestyle accessories · curated for your everyday
          </p>
          <div className="mt-4 flex justify-center">
            <Breadcrumbs current="Shop All" />
          </div>
        </div>
      </header>

      <div className="container-page py-8">
        {/* Toolbar: result count left · filters + sort right */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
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
            <FilterModal categories={categories} />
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
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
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
  );
}
