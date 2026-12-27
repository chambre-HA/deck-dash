// What this player has done, kept on their own device

import { dayNumber, Mode, RoundResult } from './game';

const KEY = 'deckdash-progress';
const RESULT_KEY = 'deckdash-result';

export interface Progress {
  /** "topicId/mode" -> best score */
  best: Record<string, number>;
  /** topicId -> ids of cards answered right the last time they came up */
  learned: Record<string, string[]>;
  /** day number -> score of the first daily dash that day */
  daily: Record<string, number>;
}

export function readProgress(): Progress {
  const empty: Progress = { best: {}, learned: {}, daily: {} };
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return empty;
  }
}

export function bestScore(progress: Progress, topicId: string, mode: Mode): number | null {
  return progress.best[`${topicId}/${mode}`] ?? null;
}

/** Days in a row up to today, or up to yesterday if today isn't played yet. */
export function dailyStreak(progress: Progress, today = new Date()): number {
  const day = new Date(today);
  if (progress.daily[dayNumber(day)] === undefined) day.setDate(day.getDate() - 1);
  let streak = 0;
  while (progress.daily[dayNumber(day)] !== undefined) {
    streak++;
    day.setDate(day.getDate() - 1);
  }
  return streak;
}

/** Saves a finished round and hands it to the results page. */
export function saveRound(round: Omit<RoundResult, 'previousBest'>): void {
  const progress = readProgress();
  const key = `${round.topicId}/${round.mode}`;
  const previousBest = round.mode === 'daily'
    ? progress.daily[round.seed] ?? null
    : progress.best[key] ?? null;

  if (round.mode === 'daily') {
    progress.daily[round.seed] ??= round.score;
  } else {
    if (round.mode !== 'missed') progress.best[key] = Math.max(previousBest ?? 0, round.score);
    const learned = new Set(progress.learned[round.topicId]);
    for (const { cardId, correct } of round.answers) {
      if (correct) learned.add(cardId);
      else learned.delete(cardId);
    }
    progress.learned[round.topicId] = [...learned];
  }

  try {
    sessionStorage.setItem(RESULT_KEY, JSON.stringify({ ...round, previousBest } satisfies RoundResult));
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Storage blocked: the round still counts for the player, it just isn't kept
  }
}

export function readResult(topicId: string): RoundResult | null {
  try {
    const result: RoundResult | null = JSON.parse(sessionStorage.getItem(RESULT_KEY) ?? 'null');
    return result?.topicId === topicId ? result : null;
  } catch {
    return null;
  }
}
