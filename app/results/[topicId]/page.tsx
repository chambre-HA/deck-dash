'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { animate, useReducedMotion } from 'framer-motion';
import { Image as ImageIcon, Share2 } from 'lucide-react';
import { MODE_NAMES, RoundResult } from '@/lib/game';
import { dailyStreak, readProgress, readResult } from '@/lib/progress';
import { ratingFor } from '@/lib/scoring';
import { challengeText, challengeUrl, shareImage, shareLink } from '@/lib/share';
import { drawShareCard } from '@/lib/share-card';
import { useSounds } from '@/lib/use-sounds';
import { CardPicture } from '@/app/components/CardPicture';
import { Notice } from '@/app/components/Notice';
import { useToast } from '@/app/components/useToast';

function headline(result: RoundResult, correct: number): string {
  if (result.target !== null) return result.score > result.target ? 'Challenge beaten' : 'Challenge stands';
  if (result.mode === 'daily' && result.previousBest !== null) return 'Practice round';
  if (result.mode === 'full' || result.mode === 'blitz' || result.mode === 'zoom') {
    if (result.previousBest !== null && result.score > result.previousBest) return 'New best score';
  }
  return ratingFor(correct, result.answers.length);
}

function detail(result: RoundResult, days: number): string | null {
  const { score, target, previousBest, mode } = result;
  if (target !== null) {
    const gap = Math.abs(score - target).toLocaleString('en');
    return score > target ? `${gap} ahead of your friend` : score === target ? 'An exact tie' : `${gap} short of your friend`;
  }
  if (mode === 'daily') {
    if (previousBest !== null) return `Today's score stays at ${previousBest.toLocaleString('en')}`;
    return days > 1 ? `${days} days in a row` : 'Come back tomorrow for ten new cards';
  }
  if (previousBest === null || mode === 'missed') return null;
  return score > previousBest
    ? `Up from ${previousBest.toLocaleString('en')}`
    : `Your best is ${previousBest.toLocaleString('en')}`;
}

export default function ResultsPage() {
  const topicId = decodeURIComponent(useParams<{ topicId: string }>().topicId);
  const router = useRouter();
  const still = useReducedMotion();
  const { play } = useSounds();
  const { toast, show } = useToast();
  const [loaded, setLoaded] = useState<{ result: RoundResult; days: number } | null>(null);
  const [shownScore, setShownScore] = useState(0);
  const [drawing, setDrawing] = useState(false);

  useEffect(() => {
    const result = readResult(topicId);
    if (!result) {
      router.replace(topicId === 'daily' ? '/' : `/${encodeURIComponent(topicId)}`);
      return;
    }
    const start = requestAnimationFrame(() => {
      setLoaded({ result, days: dailyStreak(readProgress()) });
      play('fanfare');
    });
    return () => cancelAnimationFrame(start);
  }, [topicId, router, play]);

  const score = loaded?.result.score;
  useEffect(() => {
    if (score === undefined) return;
    const counting = animate(0, score, {
      duration: still ? 0 : 0.9,
      ease: [0.2, 0.7, 0.2, 1],
      onUpdate: value => setShownScore(Math.round(value)),
    });
    return () => counting.stop();
  }, [score, still]);

  if (!loaded) return <Notice><p role="status" className="text-xl">Adding it up…</p></Notice>;

  const { result, days } = loaded;
  const { answers, missed, mode } = result;
  const correct = answers.filter(a => a.correct).length;
  const averageSeconds = answers.reduce((sum, a) => sum + a.ms, 0) / answers.length / 1000;
  const note = detail(result, days);
  const playPath = `/play/${encodeURIComponent(topicId)}`;
  const again = mode === 'missed' ? playPath : `${playPath}?mode=${mode}`;

  const sharePicture = async () => {
    setDrawing(true);
    try {
      show(await shareImage(await drawShareCard(result), `${challengeText(result)}\n${challengeUrl(result)}`));
    } catch {
      show("The picture couldn't be made. Share the link instead.");
    } finally {
      setDrawing(false);
    }
  };

  return (
    <div className="min-h-dvh">
      <main className="mx-auto max-w-3xl px-5 pb-16 pt-10 text-center">
        <p className="text-lg font-semibold">
          <span className="capitalize">{result.topicName}</span>
          {mode !== 'daily' && `, ${MODE_NAMES[mode]}`}
        </p>
        <h1 className="display mt-2 text-5xl md:text-6xl">{headline(result, correct)}</h1>
        <p className="display mt-6 text-[7rem] tabular-nums text-dash md:text-[10rem]" aria-label={`${result.score} points`}>
          {shownScore.toLocaleString('en')}
        </p>
        {note && <p className="mt-2 text-xl font-semibold">{note}</p>}

        <ol className="mx-auto mt-8 flex max-w-xl flex-wrap justify-center gap-1.5" aria-label="Your answers in order">
          {answers.map((a, i) => (
            <li
              key={i}
              aria-label={a.correct ? 'right' : 'wrong'}
              className={`h-8 w-5 rounded-[5px] ${a.correct ? 'bg-white' : 'border-2 border-white/70'}`}
            />
          ))}
        </ol>
        <p className="mt-4 text-lg">
          {correct} of {answers.length} right, {averageSeconds.toFixed(1)} seconds a card, longest streak {result.bestStreak}
        </p>

        <div className="mx-auto mt-8 grid max-w-md gap-3">
          {mode === 'daily' ? (
            <Link href="/#decks" className="btn btn-main text-xl">Pick a deck</Link>
          ) : (
            <Link href={again} className="btn btn-main text-xl">{mode === 'missed' ? 'Play the full deck' : 'Play again'}</Link>
          )}
          {missed.length > 0 && mode !== 'daily' && (
            <Link href={`${playPath}?mode=missed`} className="btn bg-white text-ink">
              Practise the {missed.length === 1 ? 'one' : missed.length} you missed
            </Link>
          )}
          <div className="grid grid-cols-2 gap-3">
            <button className="btn btn-quiet" onClick={async () => show(await shareLink(challengeText(result), challengeUrl(result)))}>
              <Share2 size={20} aria-hidden /> {mode === 'daily' || mode === 'missed' ? 'Share' : 'Challenge'}
            </button>
            <button className="btn btn-quiet" onClick={sharePicture} disabled={drawing}>
              <ImageIcon size={20} aria-hidden /> {drawing ? 'Drawing…' : 'Picture'}
            </button>
          </div>
          {mode !== 'daily' && <Link href="/" className="btn">All decks</Link>}
        </div>

        {missed.length > 0 && (
          <section className="mt-12 text-left">
            <h2 className="display text-4xl">Ones to remember</h2>
            <ul className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3">
              {missed.map(card => (
                <li key={card.id}>
                  <div className="frame aspect-[4/5]">
                    <div className="frame-inner"><CardPicture url={card.imageUrl} alt={card.correctAnswer} /></div>
                  </div>
                  <p className="mt-3 text-lg font-bold leading-tight">{card.correctAnswer}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      {toast}
    </div>
  );
}
