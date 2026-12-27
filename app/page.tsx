'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { DealtCard, dayNumber, dealDaily } from '@/lib/game';
import { getTopics } from '@/lib/googleSheets';
import { dailyStreak, Progress, readProgress } from '@/lib/progress';
import { Topic } from '@/lib/types';
import { CardPicture } from './components/CardPicture';
import { UncleFooter } from './components/UncleFooter';
import { VibeUncleHeader } from './components/VibeUncleHeader';

interface HomeData {
  topics: Topic[];
  daily: DealtCard[];
  progress: Progress;
}

const FAN = [
  { x: '-58%', y: '7%', r: -15 },
  { x: '58%', y: '7%', r: 15 },
  { x: '0%', y: '0%', r: -2 },
];

export default function Home() {
  const [data, setData] = useState<HomeData | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    getTopics()
      .then(topics => {
        setData({ topics, daily: dealDaily(topics, dayNumber()), progress: readProgress() });
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const todayScore = data?.progress.daily[dayNumber()];
  const days = data ? dailyStreak(data.progress) : 0;

  return (
    <div className="min-h-dvh overflow-x-clip">
      <VibeUncleHeader />
      <div className="mx-auto max-w-6xl px-5">
        <header className="flex items-center justify-between gap-4 pt-5">
          <button
            onClick={() => (window as unknown as { toggleVibeUncleBar?: () => void }).toggleVibeUncleBar?.()}
            aria-label="Deck Dash, more info"
            className="rounded-lg"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- static svg */}
            <img src="/deck_dash_logo.svg" alt="" className="h-12 w-auto md:h-16" />
          </button>
          <Link href="/request" className="btn btn-quiet shrink-0">
            <Plus size={20} aria-hidden /> New deck
          </Link>
        </header>

        <main>
          <section className="grid items-center gap-x-12 gap-y-8 py-10 md:grid-cols-2 md:py-14">
            <div className="relative mx-auto aspect-[3/4] w-40 md:order-2 md:w-60" aria-hidden>
              {data?.daily.slice(0, 3).map((card, i) => (
                <div
                  key={card.id}
                  className="frame absolute inset-0"
                  style={{ transform: `translate(${FAN[i].x}, ${FAN[i].y}) rotate(${FAN[i].r}deg)` }}
                >
                  <div className="frame-inner"><CardPicture url={card.imageUrl} eager /></div>
                </div>
              ))}
            </div>
            <div className="text-center md:text-left">
              <h1 className="display text-6xl md:text-8xl">Ten cards.<br />One go a day.</h1>
              <p className="mx-auto mt-4 max-w-md text-lg md:mx-0">
                {todayScore === undefined
                  ? 'See the picture, flick the card at the answer. Everyone gets the same ten today.'
                  : `You scored ${todayScore.toLocaleString('en')} today. New cards tomorrow.`}
                {days > 1 && ` You're on a ${days}-day run.`}
              </p>
              <Link href="/play/daily" className={`btn mt-6 text-xl ${todayScore === undefined ? 'btn-main' : 'btn-quiet'}`}>
                {todayScore === undefined ? 'Play the daily dash' : 'Replay for practice'}
              </Link>
            </div>
          </section>

          <section aria-labelledby="decks" className="pb-16">
            <h2 id="decks" className="display scroll-mt-6 text-4xl md:text-5xl">Pick a deck</h2>

            {failed && !data && (
              <div className="mt-6">
                <p className="text-lg">The decks didn&apos;t load. Check your connection and try again.</p>
                <button onClick={load} className="btn btn-main mt-4">Try again</button>
              </div>
            )}

            <ul className="mt-8 grid grid-cols-2 gap-x-8 gap-y-10 pr-3 sm:grid-cols-3 md:gap-x-12 lg:grid-cols-4">
              {!data && !failed && Array.from({ length: 4 }, (_, i) => (
                <li key={i} className="aspect-[4/5] rounded-3xl bg-white/15" />
              ))}
              {data?.topics.map(topic => {
                const learned = topic.cards.filter(c => data.progress.learned[topic.id]?.includes(c.id)).length;
                return (
                  <li key={topic.id}>
                    <Link href={`/${encodeURIComponent(topic.id)}`} className="block rounded-3xl">
                      <div className="pile aspect-[4/5]">
                        <div className="pile-back frame"><div className="frame-inner !bg-[#c9d8f6]" /></div>
                        <div className="pile-front frame h-full">
                          <div className="frame-inner"><CardPicture url={topic.cards[0].imageUrl} /></div>
                        </div>
                      </div>
                      <h3 className="display mt-5 text-2xl capitalize md:text-3xl">{topic.name}</h3>
                      <p className="mt-1">
                        {learned ? `${learned} of ${topic.cards.length} known` : `${topic.cards.length} cards`}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </main>
      </div>

      <footer className="bg-table-deep pt-10">
        <p className="mx-auto max-w-3xl px-5 pb-6 text-center text-sm leading-relaxed text-frost">
          Most pictures come from Wikimedia Commons under their own Creative Commons licences. Sounds made with{' '}
          <a href="https://mubert.com/render" target="_blank" rel="noopener noreferrer" className="underline">Mubert</a>.
          Deck Dash isn&apos;t affiliated with the people, films or shows on the cards.
        </p>
        <UncleFooter />
      </footer>
    </div>
  );
}
