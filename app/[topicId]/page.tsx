'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Share2 } from 'lucide-react';
import { DECK_MODES, MODE_NAMES, parseMode } from '@/lib/game';
import { clearCache, getTopic } from '@/lib/googleSheets';
import { bestScore, Progress, readProgress } from '@/lib/progress';
import { shareLink } from '@/lib/share';
import { Topic } from '@/lib/types';
import { CardPicture } from '../components/CardPicture';
import { Notice } from '../components/Notice';
import { useToast } from '../components/useToast';

type Loaded = { topic: Topic; progress: Progress } | 'missing' | 'failed' | null;

export default function DeckPage() {
  const topicId = decodeURIComponent(useParams<{ topicId: string }>().topicId);
  const query = useSearchParams();
  const router = useRouter();
  const [loaded, setLoaded] = useState<Loaded>(null);
  const [tries, setTries] = useState(0);
  const { toast, show } = useToast();

  useEffect(() => {
    if (topicId === 'daily') {
      router.replace('/play/daily');
      return;
    }
    let current = true;
    getTopic(topicId)
      .then(topic => current && setLoaded(topic ? { topic, progress: readProgress() } : 'missing'))
      .catch(() => current && setLoaded('failed'));
    return () => { current = false; };
  }, [topicId, tries, router]);

  const retry = () => {
    clearCache();
    setLoaded(null);
    setTries(n => n + 1);
  };

  if (!loaded) return <Notice><p role="status" className="text-xl">Fetching the deck…</p></Notice>;
  if (typeof loaded === 'string') {
    return (
      <Notice title={loaded === 'missing' ? 'No such deck yet' : "The deck didn't load"}>
        <p className="max-w-md text-lg">
          {loaded === 'missing'
            ? 'A deck you just made can take a few minutes to show up. Otherwise, make it now.'
            : 'Check your connection and try again.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button onClick={retry} className="btn btn-main">Check again</button>
          {loaded === 'missing' && <Link href="/request" className="btn btn-quiet">Make a deck</Link>}
          <Link href="/" className="btn btn-quiet">All decks</Link>
        </div>
      </Notice>
    );
  }

  const { topic, progress } = loaded;
  const playPath = `/play/${encodeURIComponent(topic.id)}`;
  const target = Number(query.get('beat'));
  const seed = Number(query.get('seed'));
  const challenge = target > 0 && seed > 0 ? { mode: parseMode(query.get('mode')), target, seed } : null;

  return (
    <div className="min-h-dvh overflow-x-clip">
      <div className="mx-auto max-w-5xl px-5 pb-12 pt-5">
        <header className="flex justify-between">
          <Link href="/" className="btn btn-quiet"><ArrowLeft size={20} aria-hidden /> All decks</Link>
          <button
            className="btn btn-quiet"
            onClick={async () => show(await shareLink(`How many of these can you name? ${topic.name}`, `${window.location.origin}/${encodeURIComponent(topic.id)}`))}
          >
            <Share2 size={20} aria-hidden /> Share
          </button>
        </header>

        <main className="grid items-center gap-10 pt-8 md:grid-cols-[2fr_3fr] md:gap-16 md:pt-14">
          <div className="pile mx-auto aspect-[4/5] w-44 md:w-full">
            <div className="pile-back frame"><div className="frame-inner !bg-[#c9d8f6]" /></div>
            <div className="pile-front frame h-full">
              <div className="frame-inner"><CardPicture url={topic.cards[0].imageUrl} eager /></div>
            </div>
          </div>

          <div>
            <h1 className="display text-center text-5xl capitalize md:text-left md:text-7xl">{topic.name}</h1>

            {challenge && (
              <div className="mt-6 rounded-2xl bg-table-deep p-5">
                <p className="display text-3xl">Beat {challenge.target.toLocaleString('en')}</p>
                <p className="mt-2">A friend set this score in {MODE_NAMES[challenge.mode]}. You get the same cards in the same order.</p>
                <Link
                  href={`${playPath}?mode=${challenge.mode}&seed=${challenge.seed}&beat=${challenge.target}`}
                  className="btn btn-main mt-4 w-full text-xl"
                >
                  Take the challenge
                </Link>
              </div>
            )}

            <ul className="mt-6 space-y-3">
              {DECK_MODES.map(mode => {
                const best = bestScore(progress, topic.id, mode.id);
                return (
                  <li key={mode.id}>
                    <Link
                      href={`${playPath}?mode=${mode.id}`}
                      className="flex items-center justify-between gap-4 rounded-2xl bg-white px-5 py-4 text-ink transition-transform active:translate-y-0.5"
                    >
                      <span>
                        <span className="display block text-3xl">{MODE_NAMES[mode.id]}</span>
                        <span className="mt-1 block leading-snug">{mode.blurb}</span>
                      </span>
                      {best !== null && (
                        <span className="shrink-0 text-right text-sm">
                          Best<span className="display block text-2xl">{best.toLocaleString('en')}</span>
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </main>
      </div>
      {toast}
    </div>
  );
}
