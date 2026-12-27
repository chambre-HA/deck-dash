'use client';

import { useEffect, useState } from 'react';
import { animate, motion, MotionValue, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { DealtCard, FUSE_MS, seededRandom } from '@/lib/game';
import { LoadedImage } from '@/lib/images';

export type Outcome = 'right' | 'wrong' | null;

interface PlayCardProps {
  card: DealtCard;
  image: LoadedImage;
  zoom: boolean;
  caption: string | null;
  outcome: Outcome;
  picked: number | null;
  /** Milliseconds spent on this card */
  elapsed: MotionValue<number>;
}

export function PlayCard({ card, image, zoom, caption, outcome, picked, elapsed }: PlayCardProps) {
  const still = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const opacity = useMotionValue(1);
  const rotate = useTransform(x, [-300, 300], [-14, 14]);

  // The frame is the clock: its yellow edge burns down over the speed-bonus time
  const burned = useTransform(elapsed, ms => Math.min(1, ms / FUSE_MS));
  const [spot] = useState(() => {
    const random = seededRandom([...card.id].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7));
    return `${30 + random() * 40}% ${25 + random() * 35}%`;
  });
  const zoomScale = useTransform(burned, t => (zoom && !outcome ? 1 + 6 * (1 - t) ** 2 : 1));

  useEffect(() => {
    if (!outcome) return;
    if (outcome === 'right' && picked !== null) {
      const toX = picked % 2 ? 1 : -1;
      const fly = { duration: still ? 0 : 0.28, ease: [0.4, 0, 1, 1] as const, delay: 0.12 };
      const running = [
        animate(x, toX * 90, fly),
        animate(y, 320, fly),
        animate(scale, 0.25, fly),
        animate(opacity, 0, { duration: 0.12, delay: still ? 0.2 : 0.28 }),
      ];
      return () => running.forEach(a => a.stop());
    }
    const running = [
      animate(y, 0, { duration: 0.2 }),
      animate(x, still ? 0 : [x.get(), -16, 14, -9, 6, 0], { duration: still ? 0 : 0.4 }),
    ];
    return () => running.forEach(a => a.stop());
  }, [outcome, picked, still, x, y, scale, opacity]);

  const edge = outcome === 'right' ? '#16a765' : outcome === 'wrong' ? '#e5383b' : '#ffd93d';

  return (
    <motion.div
      className="frame relative h-full w-full select-none"
      style={{ x, y, scale, rotate, opacity }}
    >
      <svg aria-hidden className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible">
        <motion.rect
          x="4" y="4" rx="21" fill="none" strokeWidth="6" pathLength={1} strokeDasharray="1 1"
          stroke={edge}
          style={{ width: 'calc(100% - 8px)', height: 'calc(100% - 8px)', strokeDashoffset: outcome ? 0 : burned }}
        />
      </svg>
      <div className="frame-inner">
        <motion.img
          src={image.src}
          alt="Which one is this?"
          draggable={false}
          style={{ scale: zoomScale, transformOrigin: spot }}
          className="pointer-events-none h-full w-full object-cover object-[50%_20%]"
        />
        {caption && !outcome && (
          <p className="absolute left-3 top-3 max-w-[85%] rounded-lg bg-table-deep px-3 py-1 text-sm font-semibold capitalize">{caption}</p>
        )}
        {outcome === 'wrong' && (
          <div className="absolute inset-x-0 bottom-0 bg-table-deep px-4 py-2.5 text-center">
            <p className="display text-2xl sm:text-3xl">It&apos;s {card.correctAnswer}</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
