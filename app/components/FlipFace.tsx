'use client';

import { motion, useIsPresent, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { Lean } from './Lean';

/** The new side counts as visible from here on, so the card's clock starts then. */
export const FLIP_REVEAL_MS = 180;

// Both sides share one spring, so they turn as a single card. It goes slightly past flat, then settles.
// (motion-lib recipe: flip-card)
const TURN = { type: 'spring' as const, stiffness: 170, damping: 20 };
const PULL_BACK = { duration: 0.5, times: [0, 0.25, 1], ease: 'easeOut' as const };
const GLINT = { duration: 0.5, times: [0, 0.3, 1], ease: 'linear' as const };

/**
 * One side of the turning card. The leaving side turns away while the arriving side turns in behind it,
 * back to back. Needs an AnimatePresence parent whose `custom` is the direction (1 or -1), inside `perspective`.
 */
export function FlipFace({ direction, children }: { direction: number; children: React.ReactNode }) {
  const still = useReducedMotion() ?? false;
  const present = useIsPresent();

  // Safari can show a turned-away side in mirror image despite `backface-visibility`, because of the
  // moving layers inside it. So each side is also switched off outright once it passes edge-on.
  const rotateY = useMotionValue(still ? 0 : -180 * direction);
  const visibility = useTransform(rotateY, angle => (Math.abs(angle) < 90 ? 'visible' : 'hidden'));

  const variants = still
    ? {
        behind: { opacity: 0 },
        facing: { opacity: 1, transition: { duration: 0.15 } },
        away: { opacity: 0, transition: { duration: 0.15 } },
      }
    : {
        behind: (way: number) => ({ rotateY: -180 * way, scale: 1 }),
        // Pulling back a little keeps the near edge on screen as it swings round
        facing: { rotateY: 0, scale: [1, 0.9, 1], transition: { rotateY: TURN, scale: PULL_BACK } },
        away: (way: number) => ({
          rotateY: 180 * way,
          scale: [1, 0.9, 1],
          transition: { rotateY: TURN, scale: PULL_BACK },
        }),
      };

  return (
    <motion.div
      className={`absolute inset-0 [backface-visibility:hidden] ${present ? 'z-10' : 'pointer-events-none z-20'}`}
      style={{ rotateY, visibility }}
      custom={direction}
      variants={variants}
      initial="behind"
      animate="facing"
      exit="away"
    >
      <Lean>{children}</Lean>
      {!still && (
        // Light slides across the card as it turns
        <div aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-3xl">
          <motion.div
            className="absolute inset-y-0 -left-1/2 w-[200%] bg-[linear-gradient(105deg,transparent_35%,rgb(255_255_255/0.85)_50%,transparent_65%)]"
            variants={{
              behind: { opacity: 0, x: '-40%' },
              facing: { opacity: [0, 1, 0], x: ['-40%', '0%', '40%'], transition: GLINT },
              away: { opacity: [0, 1, 0], x: ['-40%', '0%', '40%'], transition: GLINT },
            }}
          />
        </div>
      )}
    </motion.div>
  );
}
