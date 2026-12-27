import { Card, Topic } from './types';

export type Mode = 'full' | 'blitz' | 'zoom' | 'daily' | 'missed';

export const FUSE_MS = 8000;
export const BLITZ_MS = 60_000;
export const BLITZ_GAIN_MS = 1000;
export const BLITZ_LOSS_MS = 3000;
export const ZOOM_LIVES = 3;
export const DAILY_CARDS = 10;
const ROUND_CARDS = 30;

export const MODE_NAMES: Record<Mode, string> = {
  full: 'Full deck',
  blitz: 'Blitz',
  zoom: 'Zoom',
  daily: 'Daily dash',
  missed: 'Missed cards',
};

export const DECK_MODES = [
  { id: 'full', blurb: 'Every card once. Quick answers score more.' },
  { id: 'blitz', blurb: '60 seconds. Right adds 1 second, wrong takes 3.' },
  { id: 'zoom', blurb: 'Starts very close up and pulls back. Three lives.' },
] as const satisfies readonly { id: Mode; blurb: string }[];

export function parseMode(value: string | null): Mode {
  return value && Object.hasOwn(MODE_NAMES, value) ? (value as Mode) : 'full';
}

/** A card as dealt: its answer order is fixed, so a shared seed gives everyone the same round. */
export interface DealtCard extends Card {
  choices: string[];
  topicName: string;
}

export interface Answer {
  cardId: string;
  correct: boolean;
  ms: number;
  points: number;
}

export interface RoundResult {
  topicId: string;
  topicName: string;
  mode: Mode;
  seed: number;
  score: number;
  answers: Answer[];
  missed: Card[];
  bestStreak: number;
  previousBest: number | null;
  /** Score to beat, from a challenge link */
  target: number | null;
  coverImage?: string;
}

// Seeded random numbers (mulberry32)
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function newSeed(): number {
  return Math.floor(Math.random() * 1_000_000_000);
}

/** Local calendar day, e.g. 20261227. Also the seed of that day's daily dash. */
export function dayNumber(date = new Date()): number {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

function deal(card: Card, deck: Card[], topicName: string, random: () => number): DealtCard {
  const others = [...new Set(deck.map(c => c.correctAnswer))].filter(a => a !== card.correctAnswer);
  const wrong = shuffle(others, random).slice(0, 3);
  return { ...card, topicName, choices: shuffle([card.correctAnswer, ...wrong], random) };
}

export function dealRound(topic: Topic, mode: Mode, seed: number, missedIds: string[] = []): DealtCard[] {
  const random = seededRandom(seed);
  const dealAll = (cards: Card[]) => cards.map(c => deal(c, topic.cards, topic.name, random));
  if (mode === 'missed') {
    return dealAll(shuffle(topic.cards.filter(c => missedIds.includes(c.id)), random));
  }
  if (mode === 'blitz') {
    // Go round the deck again if someone is fast enough to finish it
    return Array.from({ length: 5 }, () => dealAll(shuffle(topic.cards, random))).flat();
  }
  return dealAll(shuffle(topic.cards, random).slice(0, ROUND_CARDS));
}

/** Ten cards spread across all decks, the same for everyone on the same day. */
export function dealDaily(topics: Topic[], day: number): DealtCard[] {
  const random = seededRandom(day);
  const piles = shuffle(topics, random).map(topic => ({ topic, cards: shuffle(topic.cards, random) }));
  const picked: DealtCard[] = [];
  for (let depth = 0; picked.length < DAILY_CARDS && piles.some(p => p.cards[depth]); depth++) {
    for (const { topic, cards } of piles) {
      if (cards[depth] && picked.length < DAILY_CARDS) {
        picked.push(deal(cards[depth], topic.cards, topic.name, random));
      }
    }
  }
  return shuffle(picked, random);
}
