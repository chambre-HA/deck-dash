'use client';

import { motion } from 'framer-motion';
import { seededRandom } from '@/lib/game';

/** Comic smoke that swells over a leaving card and shrinks away. Runs on the parent's "gone" variant. */
export function Poof({ seed }: { seed: number }) {
  const random = seededRandom(seed);
  const puffs = Array.from({ length: 15 }, (_, i) => {
    const angle = (i / 14) * Math.PI * 2 + random() * 0.4;
    const reach = i === 14 ? 0 : 1; // the last puff fills the middle
    return {
      left: 50 + Math.cos(angle) * 27 * reach,
      top: 50 + Math.sin(angle) * 34 * reach,
      dx: Math.cos(angle) * 70 * reach,
      dy: Math.sin(angle) * 90 * reach,
      size: (i === 14 ? 72 : 42) + random() * 14,
      delay: random() * 0.05,
    };
  });

  // All outlines first, then all fills, so the puffs join into one cloud
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {['bg-ink', 'bg-white'].map((colour, layer) =>
        puffs.map((puff, i) => (
          <div
            key={`${layer}-${i}`}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${puff.left}%`, top: `${puff.top}%`, width: `${puff.size}%`, padding: layer ? 5 : 0 }}
          >
            <motion.div
              className={`aspect-square rounded-full ${colour}`}
              variants={{
                from: { scale: 0 },
                here: { scale: 0 },
                gone: {
                  scale: [0, 1, 0],
                  x: [0, puff.dx * 0.4, puff.dx],
                  y: [0, puff.dy * 0.4, puff.dy],
                  transition: { duration: 0.46, times: [0, 0.3, 1], delay: puff.delay, ease: 'easeOut' },
                },
              }}
            />
          </div>
        )),
      )}
    </div>
  );
}
