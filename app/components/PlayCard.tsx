'use client';

import { useEffect, useState } from 'react';
import { animate, motion, MotionValue, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { DealtCard, FUSE_MS, seededRandom } from '@/lib/game';
import { LoadedImage } from '@/lib/images';

export type Outcome = 'right' | 'wrong' | null;

const FLICK_DISTANCE = 70;

/** Answers sit at the card's corners: 0 top left, 1 top right, 2 bottom left, 3 bottom right. */
function cornerAt(dx: number, dy: number): number {
  return (dy < 0 ? 0 : 2) + (dx < 0 ? 0 : 1);
}

interface PlayCardProps {
  card: DealtCard;
  image: LoadedImage;
  zoom: boolean;
  caption: string | null;
  outcome: Outcome;
  picked: number | null;
  /** Milliseconds spent on this card */
  elapsed: MotionValue<number>;
  onAim: (corner: number | null) => void;
  onThrow: (corner: number) => void;
}

export function PlayCard({ card, image, zoom, caption, outcome, picked, elapsed, onAim, onThrow }: PlayCardProps) {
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
      const toY = picked > 1 ? 1 : -1;
      const fly = { duration: still ? 0 : 0.28, ease: [0.4, 0, 1, 1] as const, delay: 0.12 };
      const running = [
        animate(x, toX * 190, fly),
        animate(y, toY * 300, fly),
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

  // Wide pictures (group photos) are shown whole instead of cropped to a slice
  const wide = image.ratio > 1.15 && !zoom;
  const edge = outcome === 'right' ? '#16a765' : outcome === 'wrong' ? '#e5383b' : '#ffd93d';

  return (
    <motion.div
      className="frame relative h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
      style={{ x, y, scale, rotate, opacity }}
      drag={!outcome}
      dragSnapToOrigin
      dragMomentum={false}
      dragElastic={1}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      onDrag={(_, { offset }) =>
        onAim(Math.hypot(offset.x, offset.y) > FLICK_DISTANCE / 2 ? cornerAt(offset.x, offset.y) : null)}
      onDragEnd={(_, { offset, velocity }) => {
        const dx = offset.x + velocity.x * 0.15;
        const dy = offset.y + velocity.y * 0.15;
        onAim(null);
        if (Math.hypot(dx, dy) > FLICK_DISTANCE) onThrow(cornerAt(dx, dy));
      }}
    >
      <svg aria-hidden className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible">
        <motion.rect
          x="4" y="4" rx="21" fill="none" strokeWidth="6" pathLength={1} strokeDasharray="1 1"
          stroke={edge}
          style={{ width: 'calc(100% - 8px)', height: 'calc(100% - 8px)', strokeDashoffset: outcome ? 0 : burned }}
        />
      </svg>
      <div className="frame-inner">
        {wide && (
          // eslint-disable-next-line @next/next/no-img-element -- already loaded, any host
          <img src={image.src} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-50 blur-xl" />
        )}
        <motion.img
          src={image.src}
          alt="Which one is this?"
          draggable={false}
          style={{ scale: zoomScale, transformOrigin: spot }}
          className={`pointer-events-none relative h-full w-full ${wide ? 'object-contain' : 'object-cover object-[50%_20%]'}`}
        />
        {caption && !outcome && (
          <p className="absolute left-3 top-3 max-w-[85%] rounded-lg bg-table-deep px-3 py-1 text-sm font-semibold capitalize">{caption}</p>
        )}
        {outcome === 'wrong' && (
          <div className="absolute inset-x-0 bottom-0 bg-table-deep px-4 py-4 text-center">
            <p className="text-sm">It&apos;s</p>
            <p className="display text-3xl">{card.correctAnswer}</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
