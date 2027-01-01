'use client';

import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';

/**
 * Drop-in replacement for next/image used across the storefront.
 *
 * - Shows an animated shimmer placeholder while the image loads.
 * - Falls back to a neutral "image unavailable" tile if the source fails
 *   (broken URL, dead CDN, removed media), so a missing image never leaves a
 *   blank or broken-icon box.
 *
 * Designed for `fill` images inside a positioned, sized parent (the pattern
 * used everywhere in the storefront): the shimmer and fallback are absolutely
 * positioned to cover that parent.
 */
export function SmartImage({ className, alt, onLoad, onError, ...props }: ImageProps) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  return (
    <>
      {/* Shimmer while loading */}
      {status === 'loading' && (
        <span aria-hidden className="img-shimmer absolute inset-0 z-10 block" />
      )}

      {/* Fallback tile when the image fails */}
      {status === 'error' ? (
        <span
          aria-label={typeof alt === 'string' && alt ? alt : 'Image unavailable'}
          role="img"
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 bg-gray-100 text-gray-400"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <circle cx="9" cy="9" r="2" />
            <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
          </svg>
          <span className="px-2 text-center text-[11px] font-medium">Image unavailable</span>
        </span>
      ) : (
        <Image
          {...props}
          alt={alt}
          className={className}
          onLoad={(e) => {
            setStatus('loaded');
            onLoad?.(e);
          }}
          onError={(e) => {
            setStatus('error');
            onError?.(e);
          }}
        />
      )}
    </>
  );
}
