'use client';

import { useState } from 'react';
import { SmartImage } from '@/components/SmartImage';
import type { ProductImage } from '@/lib/types';

export function ProductGallery({
  images,
  productName,
  off,
  soldOut,
}: {
  images: ProductImage[];
  productName: string;
  off?: number | null;
  soldOut?: boolean;
}) {
  const [active, setActive] = useState(0);
  const current = images[active] || images[0];

  return (
    <div className="lg:sticky lg:top-24 lg:self-start">
      {/* Main image on the right, vertical thumbnail rail on the left.
          On mobile the rail drops below as a horizontal scroll row. */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
        {images.length > 1 && (
          <div className="flex gap-3 overflow-x-auto pb-1 sm:w-20 sm:flex-col sm:overflow-visible sm:pb-0 lg:w-24">
            {images.map((img, i) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActive(i)}
                aria-label={`View image ${i + 1}`}
                aria-current={i === active}
                className={`relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl border bg-gray-100 transition sm:w-full ${
                  i === active
                    ? 'border-brand-600 ring-2 ring-brand-500'
                    : 'border-gray-200 hover:ring-2 hover:ring-brand-300'
                }`}
              >
                <SmartImage src={img.url} alt={img.alt || productName} fill sizes="120px" className="object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="relative aspect-square min-w-0 flex-1 overflow-hidden rounded-2xl border border-gray-100 bg-gray-100">
          <SmartImage
            key={current.url}
            src={current.url}
            alt={current.alt || productName}
            fill
            sizes="(max-width:1024px) 100vw, 45vw"
            className="object-cover"
            priority
          />
          {off ? <span className="badge absolute left-3 top-3 bg-red-500 text-white">-{off}%</span> : null}
          {soldOut && <span className="badge absolute right-3 top-3 bg-gray-800 text-white">Sold out</span>}
        </div>
      </div>
    </div>
  );
}
