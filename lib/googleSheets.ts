// Decks come from a Google Sheet published as CSV (no API key needed)

import { Card, Topic } from './types';

const SHEET_ID = process.env.NEXT_PUBLIC_GOOGLE_SHEETS_ID || '';
const PUBLISHED_URL = process.env.NEXT_PUBLIC_GOOGLE_SHEETS_PUBLISHED_URL || '';
const SHEET_NAME = 'deck_dash_cards';

const CACHE_KEY = 'deck_dash_sheets_cache';
const FRESH_MS = 10 * 60 * 1000;

interface CacheData {
  timestamp: number;
  data: string[][];
}

function readCache(): CacheData | null {
  if (typeof window === 'undefined') return null;
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
  } catch {
    return null;
  }
}

async function downloadSheet(): Promise<string[][]> {
  const url = PUBLISHED_URL || `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${SHEET_NAME}`;
  // `next` only matters on the server, where the deck's share preview is made
  const response = await fetch(url, { next: { revalidate: 600 } });
  if (!response.ok) throw new Error(`Failed to fetch sheet data: ${response.status}`);

  const data = parseCSV(await response.text());
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), data } satisfies CacheData));
    } catch {
      // Storage full or blocked: play without a cache
    }
  }
  return data;
}

/** Saved decks open at once; if they are over 10 minutes old, a newer copy is fetched for next time. */
async function fetchSheetData(): Promise<string[][]> {
  const cached = readCache();
  if (!cached) return downloadSheet();
  if (Date.now() - cached.timestamp > FRESH_MS) downloadSheet().catch(() => {});
  return cached.data;
}

export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  const endField = () => { row.push(field.trim()); field = ''; };
  const endRow = () => {
    endField();
    if (row.some(Boolean)) rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ',') endField();
    else if (char === '\n') endRow();
    else field += char;
  }
  endRow();
  return rows;
}

export async function getTopics(): Promise<Topic[]> {
  const [, ...rows] = await fetchSheetData();
  const topics = new Map<string, Topic>();

  for (const [topicId, topicName, cardId, imageUrl, correctAnswer] of rows) {
    // Cards without a picture can't be played
    if (!topicId || !correctAnswer || !/^https?:\/\//.test(imageUrl ?? '')) continue;
    if (!topics.has(topicId)) topics.set(topicId, { id: topicId, name: topicName, cards: [] });
    const card: Card = { id: cardId, imageUrl, correctAnswer };
    topics.get(topicId)!.cards.push(card);
  }
  return [...topics.values()];
}

export async function getTopic(topicId: string): Promise<Topic | null> {
  return (await getTopics()).find(t => t.id === topicId) ?? null;
}

export function clearCache(): void {
  if (typeof window !== 'undefined') localStorage.removeItem(CACHE_KEY);
}
