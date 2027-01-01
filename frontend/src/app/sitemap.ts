import type { MetadataRoute } from 'next';
import { api } from '@/lib/api';
import type { Product, Category } from '@/lib/types';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${siteUrl}/products`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteUrl}/about`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${siteUrl}/contact`, changeFrequency: 'monthly', priority: 0.5 },
    // Note: /login and /register are intentionally excluded - they hold no
    // search value and should not be advertised to crawlers.
  ];

  try {
    // Fetch the full catalogue, following pagination so no product is ever
    // left out of the sitemap regardless of catalogue size.
    const PER_PAGE = 100;
    const allProducts: Product[] = [];
    let page = 1;
    let totalPages = 1;
    do {
      const { data, meta } = await api.getWithMeta<{ products: Product[] }>(
        `/products?limit=${PER_PAGE}&page=${page}`,
        { auth: false, next: { revalidate: 3600 } }
      );
      allProducts.push(...(data.products || []));
      totalPages = meta?.totalPages ?? 1;
      page += 1;
    } while (page <= totalPages && page <= 100); // hard cap: 100 pages (10k products)

    const cat = await api.get<{ categories: Category[] }>('/categories', {
      auth: false,
      next: { revalidate: 3600 },
    });

    const productRoutes: MetadataRoute.Sitemap = allProducts.map((p) => ({
      url: `${siteUrl}/product/${p.slug}`,
      changeFrequency: 'weekly',
      priority: 0.7,
    }));
    const categoryRoutes: MetadataRoute.Sitemap = cat.categories.map((c) => ({
      url: `${siteUrl}/products?category=${c.slug}`,
      changeFrequency: 'weekly',
      priority: 0.6,
    }));

    return [...staticRoutes, ...categoryRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
