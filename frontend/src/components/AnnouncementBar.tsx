'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Announcement {
  enabled: boolean;
  text: string;
  link_label: string;
  link_href: string;
  dismissible: boolean;
  bg_color: string;
  text_color: string;
}

// Thin bar at the very top of the storefront, managed from admin → Home page →
// Announcement bar. Dismissals are remembered per message text, so changing the
// text brings the bar back for everyone.
export function AnnouncementBar() {
  const [a, setA] = useState<Announcement | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    api
      .get<{ settings: any }>('/settings/public', { auth: false })
      .then((d) => {
        const ann = d.settings?.homepage?.announcement as Announcement | undefined;
        if (ann?.enabled && ann.text) {
          setA(ann);
          const key = `dd_ann_dismissed`;
          if (ann.dismissible && typeof window !== 'undefined' && window.localStorage.getItem(key) === ann.text) {
            setDismissed(true);
          }
        }
      })
      .catch(() => {});
  }, []);

  if (!a || dismissed) return null;

  const close = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem('dd_ann_dismissed', a.text);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      style={{
        backgroundColor: a.bg_color || undefined,
        color: a.text_color || undefined,
      }}
      className={`relative px-10 py-2 text-center text-sm font-medium ${
        a.bg_color ? '' : 'bg-brand-700'
      } ${a.text_color ? '' : 'text-white'}`}
    >
      <span>{a.text}</span>
      {a.link_label && a.link_href && (
        <Link href={a.link_href} className="ml-2 underline underline-offset-2 hover:opacity-80">
          {a.link_label}
        </Link>
      )}
      {a.dismissible && (
        <button
          onClick={close}
          aria-label="Dismiss announcement"
          className="absolute right-3 top-1/2 -translate-y-1/2 opacity-80 hover:opacity-100"
        >
          ✕
        </button>
      )}
    </div>
  );
}
