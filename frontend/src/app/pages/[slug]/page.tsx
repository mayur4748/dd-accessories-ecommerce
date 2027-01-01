import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { Page } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';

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
    alternates: { canonical: `/pages/${params.slug}` },
  };
}

export default async function CmsPage({ params }: { params: { slug: string } }) {
  // "about" has its own canonical route.
  if (params.slug === 'about') redirect('/about');

  const page = await getPage(params.slug);
  if (!page) notFound();

  return (
    <div className="container-page py-10">
      <PageHeader title={page.title} />
      <article
        className="cms-content mx-auto max-w-3xl space-y-4 leading-relaxed text-ink-soft"
        dangerouslySetInnerHTML={{ __html: page.content }}
      />
    </div>
  );
}
