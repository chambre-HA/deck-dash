import { FUSE_MS, Mode } from './game';

const BASE_POINTS = 100;
const STREAK_PER_STEP = 4;
const MAX_MULTIPLIER = 4;

/** x2 from the 4th right answer in a row, x3 from the 8th, x4 from the 12th. */
export function multiplierFor(streak: number): number {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(streak / STREAK_PER_STEP));
}

/** 100 for being right, up to 100 more for speed (200 in Zoom), times the streak multiplier. */
export function pointsFor(ms: number, streak: number, mode: Mode): number {
  const speed = Math.max(0, 1 - ms / FUSE_MS);
  const speedPoints = Math.round(speed * (mode === 'zoom' ? 200 : 100));
  return (BASE_POINTS + speedPoints) * multiplierFor(streak);
}

export function ratingFor(correct: number, total: number): string {
  const share = total ? correct / total : 0;
  if (share === 1) return 'Perfect round';
  if (share >= 0.9) return 'So close to perfect';
  if (share >= 0.75) return 'Strong round';
  if (share >= 0.5) return 'Getting there';
  return 'This deck won. Go again?';
}
