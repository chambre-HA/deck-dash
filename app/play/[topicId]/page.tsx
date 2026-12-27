'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { parseMode } from '@/lib/game';
import { Game } from './Game';

export default function PlayPage() {
  const topicId = decodeURIComponent(useParams<{ topicId: string }>().topicId);
  const query = useSearchParams();
  const seed = Number(query.get('seed'));
  const target = Number(query.get('beat'));
  return (
    <Game
      key={`${topicId}?${query}`}
      topicId={topicId}
      mode={topicId === 'daily' ? 'daily' : parseMode(query.get('mode'))}
      fixedSeed={seed > 0 ? seed : null}
      target={target > 0 ? target : null}
    />
  );
}
