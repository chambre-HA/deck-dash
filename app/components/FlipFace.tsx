'use client';

import { motion, useIsPresent, useReducedMotion } from 'framer-motion';

/** The new side counts as visible from here on, so the card's clock starts then. */
export const FLIP_REVEAL_MS = 230;

// Both sides share one curve, so they turn as a single card. It goes slightly past flat, then settles.
const TURN = { duration: 0.58, ease: [0.4, 0, 0.2, 1.14] as const };
const GLINT = { duration: 0.58, times: [0, 0.45, 1], ease: 'linear' as const };

/**
 * One side of the turning card. The leaving side turns away while the arriving side turns in behind it,
 * back to back. Needs an AnimatePresence parent whose `custom` is the direction (1 or -1), inside `perspective`.
 */
export function FlipFace({ direction, children }: { direction: number; children: React.ReactNode }) {
  const still = useReducedMotion() ?? false;
  const present = useIsPresent();

  const variants = still
    ? {
        behind: { opacity: 0 },
        facing: { opacity: 1, transition: { duration: 0.15 } },
        away: { opacity: 0, transition: { duration: 0.15 } },
      }
    : {
        behind: (way: number) => ({ rotateY: -180 * way, scale: 1 }),
        // Pulling back a little keeps the near edge on screen as it swings round
        facing: { rotateY: 0, scale: [1, 0.9, 1], transition: { rotateY: TURN, scale: { duration: 0.58, ease: 'easeInOut' as const } } },
        away: (way: number) => ({
          rotateY: 180 * way,
          scale: [1, 0.9, 1],
          transition: { rotateY: TURN, scale: { duration: 0.58, ease: 'easeInOut' as const } },
        }),
      };

  return (
    <motion.div
      className={`absolute inset-0 [backface-visibility:hidden] ${present ? 'z-10' : 'pointer-events-none z-20'}`}
      custom={direction}
      variants={variants}
      initial="behind"
      animate="facing"
      exit="away"
    >
      {children}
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
