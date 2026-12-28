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
    { url: `${siteUrl}/login`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${siteUrl}/register`, changeFrequency: 'yearly', priority: 0.3 },
  ];

  try {
    const [prod, cat] = await Promise.all([
      api.get<{ products: Product[] }>('/products?limit=60', { auth: false, next: { revalidate: 3600 } }),
      api.get<{ categories: Category[] }>('/categories', { auth: false, next: { revalidate: 3600 } }),
    ]);

    const productRoutes: MetadataRoute.Sitemap = prod.products.map((p) => ({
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
