'use client';

import { useState } from 'react';
import { imageSources } from '@/lib/images';

/** A picture that falls back to its other sources, then to plain blue. */
export function CardPicture({ url, alt = '', eager = false }: { url: string; alt?: string; eager?: boolean }) {
  const [attempt, setAttempt] = useState(0);
  const src = imageSources(url, 500)[attempt];
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- decks can use any image host
    <img
      key={src}
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      draggable={false}
      onError={() => setAttempt(n => n + 1)}
      className="h-full w-full object-cover object-[50%_20%]"
    />
  );
}
