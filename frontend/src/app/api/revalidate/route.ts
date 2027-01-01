import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';

// On-demand cache revalidation for the storefront. The admin calls this after
// mutating content (e.g. editing a product) so ISR-cached pages such as the
// home page refresh immediately instead of waiting for their revalidate window.
//
// Body: { paths?: string[]; slug?: string }
//   paths  - storefront paths to revalidate (defaults to home + shop listing)
//   slug   - if given, also revalidates /product/<slug>
export async function POST(req: NextRequest) {
  let body: { paths?: unknown; slug?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    // empty / invalid body → use defaults
  }

  const paths = Array.isArray(body.paths) ? (body.paths as unknown[]) : ['/', '/products'];
  const revalidated: string[] = [];

  for (const p of paths) {
    if (typeof p === 'string' && p.startsWith('/')) {
      revalidatePath(p);
      revalidated.push(p);
    }
  }

  if (typeof body.slug === 'string' && body.slug) {
    const path = `/product/${body.slug}`;
    revalidatePath(path);
    revalidated.push(path);
  }

  return NextResponse.json({ revalidated, now: Date.now() });
}
