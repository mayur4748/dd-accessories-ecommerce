import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { api } from '@/lib/api';
import { Providers } from '@/components/Providers';
import { SiteChrome } from '@/components/SiteChrome';
import { SiteScripts } from '@/components/SiteScripts';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

// Build metadata from the admin-managed SEO & Branding settings (with fallbacks).
export async function generateMetadata(): Promise<Metadata> {
  let seo: any = {};
  let general: any = {};
  try {
    const data = await api.get<{ settings: any }>('/settings/public', {
      auth: false,
      next: { revalidate: 60 },
    });
    seo = data.settings.seo || {};
    general = data.settings.general || {};
  } catch {
    /* fall back to defaults below */
  }

  const siteName = general.site_name || 'DD Accessories';
  const title = seo.meta_title || `${siteName} - Premium Lifestyle Accessories`;
  const description =
    seo.meta_description ||
    'Shop premium watches, bags, sunglasses, jewellery and more at DD Accessories.';

  return {
    metadataBase: new URL(siteUrl),
    title: { default: title, template: `%s | ${siteName}` },
    description,
    icons: general.favicon_url ? { icon: general.favicon_url } : undefined,
    openGraph: {
      title,
      description,
      url: siteUrl,
      siteName,
      // When the admin has set an OG image, use it. Otherwise leave this
      // undefined so Next falls back to the generated opengraph-image.tsx,
      // guaranteeing every shared link has a branded preview image.
      images: seo.og_image ? [seo.og_image] : undefined,
      type: 'website',
    },
    twitter: seo.twitter_handle ? { card: 'summary_large_image', site: seo.twitter_handle } : undefined,
    robots: { index: seo.robots_index !== false, follow: seo.robots_index !== false },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col">
        <Providers>
          <SiteScripts />
          <SiteChrome>{children}</SiteChrome>
        </Providers>
      </body>
    </html>
  );
}
