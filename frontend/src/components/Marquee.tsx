'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

// Seamless scrolling brand strip shown at the very top of the storefront.
// Two identical halves animated to -50% loop without a seam.
export function Marquee() {
  const [symbol, setSymbol] = useState('₹');
  const [freeShip, setFreeShip] = useState(999);

  useEffect(() => {
    api
      .get<{ settings: any }>('/settings/public', { auth: false })
      .then((d) => {
        const g = d.settings?.general;
        const a = d.settings?.application;
        if (g?.currency_symbol) setSymbol(g.currency_symbol);
        if (typeof a?.free_shipping_threshold === 'number') setFreeShip(a.free_shipping_threshold);
      })
      .catch(() => {});
  }, []);

  const items = [
    `FREE SHIPPING OVER ${symbol}${freeShip}`,
    'NEW ARRIVALS EVERY WEEK',
    'SECURE CHECKOUT',
    'EASY 7-DAY RETURNS',
    'PREMIUM QUALITY, HONEST PRICES',
  ];

  const Half = (
    <ul className="flex shrink-0 items-center" aria-hidden>
      {items.map((t, i) => (
        <li
          key={i}
          className="flex items-center gap-8 whitespace-nowrap px-4 text-xs font-semibold uppercase tracking-[0.22em] text-white/90 sm:text-[0.6rem] sm:leading-[1em]"
        >
          {t}
          <span className="text-white/40">●</span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="overflow-hidden bg-brand-700 py-2.5">
      <div className="flex w-max animate-marquee">
        {Half}
        {Half}
      </div>
    </div>
  );
}
