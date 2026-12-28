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
              className={`grid items-center gap-10 py-20 transition-opacity duration-[1100ms] ease-in-out lg:grid-cols-2 lg:py-32 ${
                active ? 'opacity-100' : 'pointer-events-none absolute inset-0 opacity-0'
              }`}
            >
              <div>
                {s.badge && <span className="badge bg-white/20 text-white">{s.badge}</span>}
                <h1
                  key={active ? `h-${i}` : `h-idle-${idx}`}
                  className={`mt-4 text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl ${
                    active ? 'animate-[heroFadeUp_0.8s_ease-out_both]' : ''
                  }`}
                >
                  {s.heading}
                </h1>
                {s.subheading && (
                  <p
                    key={active ? `p-${i}` : `p-idle-${idx}`}
                    className={`mt-5 max-w-lg text-lg text-brand-100 ${
                      active ? 'animate-[heroFadeUp_0.8s_ease-out_0.15s_both]' : ''
                    }`}
                  >
                    {s.subheading}
                  </p>
                )}
                <div
                  key={active ? `btns-${i}` : `btns-idle-${idx}`}
                  className={`mt-8 flex gap-3 ${active ? 'animate-[heroFadeUp_0.8s_ease-out_0.3s_both]' : ''}`}
                >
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
              <div
                key={active ? `img-${i}` : `img-idle-${idx}`}
                className={`relative hidden h-96 lg:block lg:h-[30rem] ${
                  active ? 'animate-[heroFadeUp_0.9s_ease-out_0.1s_both]' : ''
                }`}
              >
                {s.image_url && (
                  <Image
                    src={s.image_url}
                    alt={s.heading || 'Hero'}
                    fill
                    className={`rounded-2xl object-cover shadow-2xl transition-transform duration-[2500ms] ease-out ${
                      active ? 'scale-100' : 'scale-110'
                    }`}
                    priority={idx === 0}
                  />
                )}
              </div>
            </div>
          );
        })}

        {count > 1 && (
          /* Dots */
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
        )}
      </div>
    </section>
  );
}
