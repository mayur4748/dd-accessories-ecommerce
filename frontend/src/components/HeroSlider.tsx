'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface HeroSlide {
  badge: string;
  heading: string;
  subheading: string;
  primary_label: string;
  primary_href: string;
  secondary_label: string;
  secondary_href: string;
  image_url: string;
  bg_color: string;
  bg_image: string;
  // Per-slide layout: 'split' (text left / image right, default),
  // 'split-reverse' (image left / text right), or 'centered'
  // (full-bleed background image with centered text, no side image).
  layout?: 'split' | 'split-reverse' | 'centered' | string;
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
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);

  const ms = Math.max(2, interval) * 1000;

  const go = useCallback((n: number) => setI(((n % count) + count) % count), [count]);
  const next = useCallback(() => setI((p) => (p + 1) % count), [count]);
  const prev = useCallback(() => setI((p) => (p - 1 + count) % count), [count]);

  useEffect(() => {
    if (!autoplay || paused || count <= 1) return;
    const t = setInterval(() => setI((p) => (p + 1) % count), ms);
    return () => clearInterval(t);
  }, [autoplay, paused, ms, count]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
    touchX.current = null;
  };

  if (count === 0) return null;

  return (
    <section
      className="relative isolate flex min-h-[32rem] overflow-hidden text-white sm:min-h-[34rem] lg:min-h-[40rem]"
      aria-roledescription="carousel"
      aria-label="Promotional highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {valid.map((s, idx) => {
        const active = idx === i;
        const isCentered = s.layout === 'centered';
        const isReverse = s.layout === 'split-reverse';
        // In the centered layout the chosen image becomes the full-bleed
        // background when no explicit background image is set.
        const effectiveBgImage = isCentered ? s.bg_image || s.image_url : s.bg_image;
        const hasBgImage = Boolean(effectiveBgImage);
        const useGradient = !hasBgImage && !s.bg_color;
        return (
          <div
            key={idx}
            role="group"
            aria-roledescription="slide"
            aria-label={`${idx + 1} of ${count}`}
            aria-hidden={!active}
            className={`absolute inset-0 flex transition-opacity duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              active ? 'z-[1] opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            {/* Background layer — isolated so it can zoom (Ken Burns) without moving the content. */}
            {hasBgImage ? (
              <div
                className={`absolute inset-0 bg-cover bg-center will-change-transform ${
                  active ? 'hero-animate animate-[heroKenBurns_9s_ease-out_both]' : 'scale-[1.08]'
                }`}
                style={{ backgroundImage: `url("${effectiveBgImage}")` }}
              />
            ) : (
              <div
                className={`absolute inset-0 ${
                  useGradient ? 'bg-gradient-to-br from-brand-800 via-brand-600 to-brand-500' : ''
                }`}
                style={s.bg_color ? { backgroundColor: s.bg_color } : undefined}
              />
            )}

            {/* Readability overlays: directional darkening + a soft brand tint + bottom vignette. */}
            {hasBgImage && (
              <>
                <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/10" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              </>
            )}
            {!useGradient && (
              <div className="pointer-events-none absolute inset-0 mix-blend-soft-light bg-gradient-to-br from-brand-400/20 to-transparent" />
            )}

            {/* Content — fades out fast so the outgoing text never ghosts
                over the incoming slide during the background crossfade. */}
            <div
              className={`container-page relative z-[2] w-full py-16 transition-opacity sm:py-20 lg:py-28 ${
                active ? 'opacity-100 duration-300' : 'opacity-0 duration-150'
              } ${isCentered ? '' : 'grid grid-cols-1 items-center gap-10 lg:grid-cols-2'}`}
            >
              <div className={isCentered ? 'mx-auto max-w-2xl text-center' : `max-w-xl ${isReverse ? 'lg:order-2' : ''}`}>
                {s.badge && (
                  <span
                    key={active ? `badge-${i}` : `badge-idle-${idx}`}
                    className={`badge border border-white/25 bg-white/10 text-white backdrop-blur-sm ${
                      active ? 'hero-animate animate-[heroFadeUp_0.7s_ease-out_both]' : ''
                    }`}
                  >
                    {s.badge}
                  </span>
                )}
                <h1
                  key={active ? `h-${i}` : `h-idle-${idx}`}
                  className={`mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight drop-shadow-sm sm:text-5xl lg:text-[3.75rem] ${
                    active ? 'hero-animate animate-[heroFadeUp_0.8s_ease-out_0.1s_both]' : ''
                  }`}
                >
                  {s.heading}
                </h1>
                {s.subheading && (
                  <p
                    key={active ? `p-${i}` : `p-idle-${idx}`}
                    className={`mt-5 max-w-lg text-base leading-relaxed text-white/85 sm:text-lg ${isCentered ? 'mx-auto ' : ''}${
                      active ? 'hero-animate animate-[heroFadeUp_0.8s_ease-out_0.25s_both]' : ''
                    }`}
                  >
                    {s.subheading}
                  </p>
                )}
                <div
                  key={active ? `btns-${i}` : `btns-idle-${idx}`}
                  className={`mt-9 flex flex-wrap items-center gap-4 ${isCentered ? 'justify-center' : ''} ${
                    active ? 'hero-animate animate-[heroFadeUp_0.8s_ease-out_0.4s_both]' : ''
                  }`}
                >
                  {s.primary_label && (
                    <Link
                      href={s.primary_href || '/products'}
                      className="group relative inline-flex items-center justify-center overflow-hidden rounded-xl bg-white px-7 py-3.5 text-sm font-semibold text-brand-800 shadow-lg shadow-black/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      {/* Moving sheen on hover */}
                      <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/60 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                      <span className="relative flex items-center gap-2">
                        {s.primary_label}
                        <svg
                          className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M4 10h11M11 5l5 5-5 5" />
                        </svg>
                      </span>
                    </Link>
                  )}
                  {s.secondary_label && (
                    <Link
                      href={s.secondary_href || '/products'}
                      className="inline-flex items-center justify-center rounded-xl border border-white/40 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-white/70 hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      {s.secondary_label}
                    </Link>
                  )}
                </div>
              </div>

              {!isCentered && (
              <div
                key={active ? `img-${i}` : `img-idle-${idx}`}
                className={`relative hidden h-96 lg:block lg:h-[32rem] ${isReverse ? 'lg:order-1' : ''} ${
                  active ? 'hero-animate animate-[heroImageIn_0.9s_ease-out_0.2s_both]' : ''
                }`}
              >
                {s.image_url && (
                  <>
                    {/* Soft glow behind the product shot */}
                    <div className="absolute -inset-6 rounded-[2rem] bg-white/10 blur-2xl" />
                    <Image
                      src={s.image_url}
                      alt={s.heading || 'Hero'}
                      fill
                      sizes="(min-width: 1024px) 40vw, 0px"
                      className="rounded-3xl object-cover shadow-2xl ring-1 ring-white/10"
                      priority={idx === 0}
                    />
                  </>
                )}
              </div>
              )}
            </div>
          </div>
        );
      })}

      {count > 1 && (
        <>
          {/* Prev / Next arrows */}
          <button
            onClick={prev}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 z-[3] hidden -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-black/25 p-2.5 text-white backdrop-blur-sm transition hover:bg-black/45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:grid lg:left-6"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            onClick={next}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 z-[3] hidden -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-black/25 p-2.5 text-white backdrop-blur-sm transition hover:bg-black/45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:grid lg:right-6"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>

          {/* Indicators with autoplay progress sweep on the active one */}
          <div className="absolute bottom-5 left-1/2 z-[3] flex -translate-x-1/2 items-center gap-2">
            {valid.map((_, idx) => (
              <button
                key={idx}
                onClick={() => go(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                aria-current={idx === i}
                className="group grid place-items-center py-2"
              >
                <span
                  className={`relative block h-1.5 overflow-hidden rounded-full transition-all duration-500 ${
                    idx === i ? 'w-8 bg-white/40' : 'w-2.5 bg-white/40 group-hover:bg-white/70'
                  }`}
                >
                  {idx === i && (
                    <span
                      key={`prog-${i}-${paused}`}
                      className="hero-animate absolute inset-0 origin-left rounded-full bg-white"
                      style={
                        autoplay && !paused
                          ? { animation: `heroProgress ${ms}ms linear both` }
                          : { transform: 'scaleX(1)' }
                      }
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
