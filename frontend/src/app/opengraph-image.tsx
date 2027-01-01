import { ImageResponse } from 'next/og';
import { api } from '@/lib/api';

// Default social-share (Open Graph) image, generated at request time. Applies
// to every route that does not set its own openGraph.images, so links shared on
// WhatsApp / X / Facebook / Slack always get a branded preview instead of a
// blank box. Individual pages (e.g. products) override this with their own art.

export const runtime = 'nodejs';
export const alt = 'DD Accessories - Premium Lifestyle Accessories';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpengraphImage() {
  let brand = 'DD Accessories';
  let tagline = 'Premium Lifestyle Accessories';
  try {
    const data = await api.get<{ settings: any }>('/settings/public', {
      auth: false,
      next: { revalidate: 300 },
    });
    brand = data.settings?.general?.site_name || brand;
    tagline =
      data.settings?.seo?.meta_description ||
      data.settings?.general?.tagline ||
      tagline;
  } catch {
    /* fall back to defaults */
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #111827 0%, #1f2937 55%, #0f172a 100%)',
          color: '#ffffff',
          padding: '80px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontSize: 84,
            fontWeight: 800,
            letterSpacing: '-0.03em',
            lineHeight: 1.05,
          }}
        >
          {brand}
        </div>
        <div
          style={{
            marginTop: 28,
            fontSize: 34,
            fontWeight: 400,
            color: '#cbd5e1',
            maxWidth: 900,
          }}
        >
          {tagline}
        </div>
        <div
          style={{
            marginTop: 56,
            height: 6,
            width: 140,
            borderRadius: 999,
            background: '#f59e0b',
          }}
        />
      </div>
    ),
    { ...size }
  );
}
