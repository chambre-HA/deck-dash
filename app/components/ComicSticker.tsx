'use client';

import { motion } from 'framer-motion';
import { seededRandom } from '@/lib/game';

const RIGHT_WORDS = ['POW!', 'SHIOK!', 'BOOM!', 'ZAP!', 'STEADY!', 'WHAM!', 'POWER LAH!', 'KA-CHING!', 'BINGO!', 'SWEE!'];
const WRONG_WORDS = ['ALAMAK!', 'OOPS!', 'AIYO!', 'SPLAT!', 'WALAO!', 'BONK!', 'EH?!', 'JIALAT!'];
const STREAK_WORDS: Record<number, string> = { 4: 'DOUBLE!', 8: 'TRIPLE!', 12: 'ON FIRE!' };

const RIGHT_COLOURS = [['#ffd93d', '#12265c'], ['#ff5a9d', '#ffffff'], ['#26c6da', '#12265c'], ['#ff8a1f', '#12265c'], ['#8ee04e', '#12265c']];
const WRONG_COLOURS = [['#e5383b', '#ffffff'], ['#7b4bc9', '#ffffff'], ['#5b6b8c', '#ffffff']];

type Shape = 'burst' | 'cloud' | 'splat';

/** Outline in a 200 x 160 box, a little different every time. */
function outline(shape: Shape, random: () => number): string {
  const at = (angle: number, reach: number) =>
    `${(100 + Math.cos(angle) * 96 * reach).toFixed(1)} ${(80 + Math.sin(angle) * 76 * reach).toFixed(1)}`;
  if (shape === 'cloud') {
    const bumps = 10;
    const points = Array.from({ length: bumps }, (_, i) => at((i / bumps) * Math.PI * 2, 0.8 + random() * 0.08));
    return `M${points[0]} ${[...points.slice(1), points[0]].map(p => `A 27 25 0 0 1 ${p}`).join(' ')} Z`;
  }
  const spikes = shape === 'burst' ? 15 : 10;
  const points = Array.from({ length: spikes * 2 }, (_, i) => {
    const tip = i % 2 === 0;
    const wobble = shape === 'burst' ? 0.14 : 0.3;
    return at((i / (spikes * 2)) * Math.PI * 2 + (random() - 0.5) * 0.08, tip ? 1 - random() * wobble : 0.74);
  });
  return `M${points.join('L')}Z`;
}

interface ComicStickerProps {
  /** Picks the look; the same seed always gives the same sticker */
  seed: number;
  /** Position in the round, so words don't repeat back to back */
  turn: number;
  right: boolean;
  streak: number;
  points: number;
  still: boolean;
}

export function ComicSticker({ seed, turn, right, streak, points, still }: ComicStickerProps) {
  const random = seededRandom(seed * 101 + turn);
  const words = right ? RIGHT_WORDS : WRONG_WORDS;
  const colours = right ? RIGHT_COLOURS : WRONG_COLOURS;
  const word = (right && STREAK_WORDS[streak]) || words[(seed + turn) % words.length];
  const [fill, ink] = colours[(seed + turn) % colours.length];
  const shape: Shape = right ? (random() < 0.65 ? 'burst' : 'cloud') : random() < 0.6 ? 'splat' : 'cloud';
  const path = outline(shape, random);
  const tilt = (random() < 0.5 ? -1 : 1) * (5 + random() * 11);
  const onLeft = random() < 0.5;
  const size = word.length > 7 ? 30 : word.length > 5 ? 38 : 50;

  // Right answers get it big across the picture; wrong ones low in a corner, so the picture can still be studied
  const place = right
    ? { left: `${8 + random() * 14}%`, top: `${14 + random() * 30}%`, width: 'min(70%, 21rem)' }
    : { [onLeft ? 'left' : 'right']: '-3%', bottom: '-4%', width: 'min(54%, 16rem)' };

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute z-10"
      style={place}
      initial={still ? false : { scale: 2.1, opacity: 0, rotate: tilt - 20 }}
      animate={{ scale: 1, opacity: 1, rotate: tilt }}
      transition={still ? { duration: 0 } : { type: 'spring', stiffness: 620, damping: 22, opacity: { duration: 0.06 } }}
    >
      <svg viewBox="-12 -12 224 188" className="w-full overflow-visible">
        <path d={path} transform="translate(5 8)" fill="#12265c" opacity="0.35" stroke="#12265c" strokeWidth="16" strokeLinejoin="round" />
        <path d={path} fill="#fff" stroke="#fff" strokeWidth="18" strokeLinejoin="round" />
        <path d={path} fill={fill} stroke="#12265c" strokeWidth="5" strokeLinejoin="round" />
        <g fontFamily="var(--font-comic)" textAnchor="middle" fill={ink}>
          <text x="100" y={right ? 84 : 80 + size * 0.36} fontSize={size}>{word}</text>
          {right && <text x="100" y="117" fontSize="29">+{points}</text>}
        </g>
      </svg>
    </motion.div>
  );
}
