'use client';

import Image from 'next/image';
import { useState } from 'react';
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
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-gray-100 bg-gray-100">
        <Image
          key={current.url}
          src={current.url}
          alt={current.alt || productName}
          fill
          sizes="(max-width:1024px) 100vw, 50vw"
          className="object-cover"
          priority
        />
        {off ? <span className="badge absolute left-3 top-3 bg-red-500 text-white">-{off}%</span> : null}
        {soldOut && <span className="badge absolute right-3 top-3 bg-gray-800 text-white">Sold out</span>}
      </div>

      {images.length > 1 && (
        <div className="mt-4 grid grid-cols-4 gap-3">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`View image ${i + 1}`}
              aria-current={i === active}
              className={`relative aspect-square overflow-hidden rounded-xl border bg-gray-100 transition ${
                i === active
                  ? 'border-brand-600 ring-2 ring-brand-500'
                  : 'border-gray-100 hover:ring-2 hover:ring-brand-300'
              }`}
            >
              <Image
                src={img.url}
                alt={img.alt || productName}
                fill
                sizes="120px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
