'use client';

import { useEffect } from 'react';

/**
 * Keeps the browser tab <title> in sync with the page header title, so the
 * header is the single source for both. Mainly fills in client-rendered pages
 * (cart, wishlist, dashboard…) that can't export Next.js metadata; on
 * server-rendered pages it just re-applies the same title after hydration.
 */
export function TitleSync({ title, siteName = 'DD Accessories' }: { title: string; siteName?: string }) {
  useEffect(() => {
    if (title) document.title = `${title} | ${siteName}`;
  }, [title, siteName]);
  return null;
}
