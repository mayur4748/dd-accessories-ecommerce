import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { Page } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';

export const revalidate = 60;

// The About page content is managed from the CMS (admin → Pages, slug "about").
async function getAbout(): Promise<Page | null> {
  try {
    const data = await api.get<{ page: Page }>('/pages/about', {
      auth: false,
      next: { revalidate: 60 },
    });
    return data.page;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const page = await getAbout();
  if (!page) return { title: 'About Us' };
  return {
    title: page.meta_title || page.title,
    description: page.meta_description || undefined,
  };
}

export default async function AboutPage() {
  const page = await getAbout();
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
