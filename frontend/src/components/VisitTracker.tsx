'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { api } from '@/lib/api';

// Pings the backend once per browser session so it can (optionally) send a
// Telegram "new visit" notification with the visitor's IP/country. The IP is
// derived server-side; this only reports the entry page and referrer. No-op if
// Telegram visit alerts are disabled in admin settings.
export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (sessionStorage.getItem('dd_visit_tracked')) return;
    sessionStorage.setItem('dd_visit_tracked', '1');
    api
      .post(
        '/telegram/visit',
        { title: document.title, url: window.location.href, path: pathname },
        { auth: false }
      )
      .catch(() => {});
    // Only the first page view of a session is reported.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
