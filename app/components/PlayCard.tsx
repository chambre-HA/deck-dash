'use client';

import { useEffect, useState } from 'react';
import { motion, MotionValue, useAnimationControls, useIsPresent, useReducedMotion, useTransform } from 'framer-motion';
import { DealtCard, FUSE_MS, seededRandom } from '@/lib/game';
import { LoadedImage } from '@/lib/images';
import { ComicSticker } from './ComicSticker';
import { Poof } from './Poof';

export type Outcome = 'right' | 'wrong' | null;

const EASE_OUT = [0.2, 0.7, 0.2, 1] as const;

/** One card's layout: picture area on top, the four answers inside the card below it. */
export function CardShell({ picture, answers, sticker }: { picture: React.ReactNode; answers: React.ReactNode; sticker?: React.ReactNode }) {
  return (
    <div className="flex h-full flex-col gap-2.5">
      <div className="relative min-h-0 flex-1">
        <div className="frame-inner">{picture}</div>
        {sticker}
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
  points: number;
  streak: number;
  seed: number;
  turn: number;
  /** Milliseconds spent on this card */
  elapsed: MotionValue<number>;
  answers: React.ReactNode;
}

export function PlayCard({ card, image, zoom, caption, outcome, points, streak, seed, turn, elapsed, answers }: PlayCardProps) {
  const still = useReducedMotion() ?? false;
  const present = useIsPresent();
  const shake = useAnimationControls();

  // The frame is the clock: its yellow edge burns down over the speed-bonus time
  const burned = useTransform(elapsed, ms => Math.min(1, ms / FUSE_MS));
  const [spot] = useState(() => {
    const random = seededRandom([...card.id].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7));
    return `${30 + random() * 40}% ${25 + random() * 35}%`;
  });
  const zoomScale = useTransform(burned, t => (zoom && !outcome ? 1 + 6 * (1 - t) ** 2 : 1));

  useEffect(() => {
    if (still || !outcome) return;
    if (outcome === 'wrong') shake.start({ x: [0, -14, 12, -8, 5, 0], transition: { duration: 0.4 } });
    else shake.start({ scale: [1, 1.025, 1], transition: { duration: 0.25, ease: EASE_OUT } });
  }, [outcome, still, shake]);

  const edge = outcome === 'right' ? '#16a765' : outcome === 'wrong' ? '#e5383b' : '#ffd93d';

  return (
    <motion.div
      className={`absolute inset-0 ${present ? 'z-10' : 'pointer-events-none z-20'}`}
      initial="from"
      animate="here"
      exit="gone"
    >
      <motion.div
        className="h-full"
        variants={{
          from: still ? {} : { scale: 0.94, y: 18 },
          here: { scale: 1, y: 0, opacity: 1, transition: { type: 'spring', stiffness: 420, damping: 26 } },
          gone: still
            ? { opacity: 0, transition: { duration: 0.12 } }
            : { scale: 0.7, opacity: 0, transition: { duration: 0.14, delay: 0.07, ease: 'easeIn' } },
        }}
      >
      <motion.div animate={shake} className="frame relative h-full select-none">
        <svg aria-hidden className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible">
          <motion.rect
            x="4" y="4" rx="21" fill="none" strokeWidth="6" pathLength={1} strokeDasharray="1 1"
            stroke={edge}
            style={{ width: 'calc(100% - 8px)', height: 'calc(100% - 8px)', strokeDashoffset: outcome ? 0 : burned }}
          />
        </svg>
        <CardShell
          answers={answers}
          sticker={outcome && (
            <ComicSticker seed={seed} turn={turn} right={outcome === 'right'} streak={streak} points={points} still={still} />
          )}
          picture={
            <>
              <motion.img
                src={image.src}
                alt="Which one is this?"
                draggable={false}
                style={{ scale: zoomScale, transformOrigin: spot }}
                className="pointer-events-none h-full w-full object-cover object-top"
              />
              {caption && (
                <p className="absolute left-3 top-3 max-w-[85%] rounded-lg bg-table-deep px-3 py-1 text-sm font-semibold capitalize">{caption}</p>
              )}
            </>
          }
        />
      </motion.div>
      </motion.div>
      {!still && <Poof seed={seed + turn} />}
    </motion.div>
  );
}
