'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';

export interface HeroSlide {
  badge: string;
  heading: string;
  subheading: string;
  primary_label: string;
  primary_href: string;
  secondary_label: string;
  secondary_href: string;
  image_url: string;
}

export function HeroSlider({
  slides,
  autoplay = true,
  interval = 5,
}: {
  slides: HeroSlide[];
  autoplay?: boolean;
  interval?: number;
}) {
  const valid = (slides || []).filter((s) => s.heading || s.image_url || s.subheading);
  const count = valid.length;
  const [i, setI] = useState(0);

  const go = useCallback((n: number) => setI(((n % count) + count) % count), [count]);

  useEffect(() => {
    if (!autoplay || count <= 1) return;
    const ms = Math.max(2, interval) * 1000;
    const t = setInterval(() => setI((p) => (p + 1) % count), ms);
    return () => clearInterval(t);
  }, [autoplay, interval, count]);

  if (count === 0) return null;

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 text-white">
      <div className="container-page relative">
        {valid.map((s, idx) => {
          const active = idx === i;
          return (
            <div
              key={idx}
              aria-hidden={!active}
              className={`grid items-center gap-8 py-16 transition-opacity duration-700 lg:grid-cols-2 lg:py-24 ${
                active ? 'opacity-100' : 'pointer-events-none absolute inset-0 opacity-0'
              }`}
            >
              <div>
                {s.badge && <span className="badge bg-white/20 text-white">{s.badge}</span>}
                <h1 className="mt-4 text-4xl font-extrabold leading-tight sm:text-5xl">{s.heading}</h1>
                {s.subheading && <p className="mt-4 max-w-md text-brand-100">{s.subheading}</p>}
                <div className="mt-8 flex gap-3">
                  {s.primary_label && (
                    <Link href={s.primary_href || '/products'} className="btn bg-white text-brand-700 hover:bg-brand-50">
                      {s.primary_label}
                    </Link>
                  )}
                  {s.secondary_label && (
                    <Link
                      href={s.secondary_href || '/products'}
                      className="btn border border-white/40 text-white hover:bg-white/10"
                    >
                      {s.secondary_label}
                    </Link>
                  )}
                </div>
              </div>
              <div className="relative hidden h-80 lg:block">
                {s.image_url && (
                  <Image
                    src={s.image_url}
                    alt={s.heading || 'Hero'}
                    fill
                    className="rounded-2xl object-cover shadow-2xl"
                    priority={idx === 0}
                  />
                )}
              </div>
            </div>
          );
        })}

        {count > 1 && (
          <>
            {/* Prev / next */}
            <button
              onClick={() => go(i - 1)}
              aria-label="Previous slide"
              className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25"
            >
              ‹
            </button>
            <button
              onClick={() => go(i + 1)}
              aria-label="Next slide"
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25"
            >
              ›
            </button>

            {/* Dots */}
            <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-2">
              {valid.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => go(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${idx === i ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
