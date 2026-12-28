import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { Page } from '@/lib/types';
import { formatDate } from '@/lib/format';

export const revalidate = 60;

async function getPage(slug: string): Promise<Page | null> {
  try {
    const data = await api.get<{ page: Page }>(`/pages/${slug}`, {
      auth: false,
      next: { revalidate: 60 },
    });
    return data.page;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    return null;
  }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const page = await getPage(params.slug);
  if (!page) return { title: 'Page not found' };
  return {
    title: page.meta_title || page.title,
    description: page.meta_description || undefined,
  };
}

export default async function CmsPage({ params }: { params: { slug: string } }) {
  const page = await getPage(params.slug);
  if (!page) notFound();

  return (
    <div className="container-page py-12">
      <article className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{page.title}</h1>
        <p className="mt-2 text-sm text-ink-soft">Last updated {formatDate(page.updated_at)}</p>
        <div
          className="cms-content mt-8 space-y-4 leading-relaxed text-ink-soft"
          dangerouslySetInnerHTML={{ __html: page.content }}
        />
      </article>
    </div>
  );
}
