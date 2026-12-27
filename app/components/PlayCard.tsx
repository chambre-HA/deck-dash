'use client';

import { useEffect, useState } from 'react';
import { motion, MotionValue, useAnimationControls, useReducedMotion, useTransform } from 'framer-motion';
import { DealtCard, FUSE_MS, seededRandom } from '@/lib/game';
import { LoadedImage } from '@/lib/images';

export type Outcome = 'right' | 'wrong' | null;

const EASE_OUT = [0.2, 0.7, 0.2, 1] as const;

/** One card's layout: picture area on top, the four answers inside the card below it. */
export function CardShell({ picture, answers }: { picture: React.ReactNode; answers: React.ReactNode }) {
  return (
    <div className="flex h-full flex-col gap-2.5">
      <div className="relative min-h-0 flex-1">
        <div className="frame-inner">{picture}</div>
      </div>
      <div className="grid shrink-0 gap-2">{answers}</div>
    </div>
  );
}

interface PlayCardProps {
  card: DealtCard;
  image: LoadedImage;
  zoom: boolean;
  caption: string | null;
  outcome: Outcome;
  /** Milliseconds spent on this card */
  elapsed: MotionValue<number>;
  answers: React.ReactNode;
}

export function PlayCard({ card, image, zoom, caption, outcome, elapsed, answers }: PlayCardProps) {
  const still = useReducedMotion() ?? false;
  const shake = useAnimationControls();

  const [spot] = useState(() => {
    const random = seededRandom([...card.id].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7));
    return `${30 + random() * 40}% ${25 + random() * 35}%`;
  });
  // Zoom pulls back over the speed-bonus time
  const zoomScale = useTransform(elapsed, ms => (zoom && !outcome ? 1 + 6 * (1 - Math.min(1, ms / FUSE_MS)) ** 2 : 1));

  useEffect(() => {
    if (still || !outcome) return;
    if (outcome === 'wrong') shake.start({ x: [0, -14, 12, -8, 5, 0], transition: { duration: 0.4 } });
    else shake.start({ scale: [1, 1.025, 1], transition: { duration: 0.25, ease: EASE_OUT } });
  }, [outcome, still, shake]);

  return (
    <motion.div animate={shake} className="frame relative h-full select-none">
      {outcome && (
        <div aria-hidden className={`pointer-events-none absolute inset-0 z-10 rounded-3xl border-[7px] ${outcome === 'right' ? 'border-[#16a765]' : 'border-miss'}`} />
      )}
      <CardShell
        answers={answers}
        picture={
          <>
            <motion.img
              src={image.src}
              alt="Which one is this?"
              draggable={false}
              style={{ scale: zoomScale, transformOrigin: spot }}
              className="pointer-events-none h-full w-full object-cover object-[50%_20%]"
            />
            {caption && (
              <p className="absolute left-3 top-3 max-w-[85%] rounded-lg bg-table-deep px-3 py-1 text-sm font-semibold capitalize">{caption}</p>
            )}
          </>
        }
      />
    </motion.div>
  );
}
