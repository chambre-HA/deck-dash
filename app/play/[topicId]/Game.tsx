'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, animate, useAnimationFrame, useMotionValue, useReducedMotion } from 'framer-motion';
import { Heart, Volume2, VolumeX, X } from 'lucide-react';
import {
  Answer, BLITZ_GAIN_MS, BLITZ_LOSS_MS, BLITZ_MS, dayNumber, DealtCard, dealDaily, dealRound, Mode, newSeed, ZOOM_LIVES,
} from '@/lib/game';
import { getTopic, getTopics } from '@/lib/googleSheets';
import { LoadedImage, loadImage } from '@/lib/images';
import { readResult, saveRound } from '@/lib/progress';
import { multiplierFor, pointsFor } from '@/lib/scoring';
import { useSounds } from '@/lib/use-sounds';
import { Notice } from '@/app/components/Notice';
import { FLIP_REVEAL_MS, FlipFace } from '@/app/components/FlipFace';
import { CardShell, PlayCard } from '@/app/components/PlayCard';

const ANSWER = 'relative flex min-h-[max(2.9rem,6.4dvh)] items-center justify-center rounded-xl px-8 py-1.5 text-center text-lg leading-tight';

interface Round {
  cards: DealtCard[];
  topicName: string;
  seed: number;
}

// dealing: waiting for the countdown or the picture. live: clock running. answered: showing right or wrong.
type Phase = 'dealing' | 'live' | 'answered' | 'paused';
type Problem = 'deck' | 'pictures' | 'connection';

const RIGHT_MS = 650;
const WRONG_MS = 1500;
const COUNT_STEP_MS = 550;
const MAX_FAILED_PICTURES = 4;

const PROBLEMS: Record<Problem, [title: string, help: string]> = {
  deck: ['Nothing to play here', "This deck doesn't have cards to deal. Pick another one."],
  pictures: ["The pictures aren't loading", 'The site they come from may be busy. Wait a minute, then try again.'],
  connection: ["The deck didn't load", 'Check your connection and try again.'],
};

async function openRound(topicId: string, mode: Mode, fixedSeed: number | null): Promise<Round | null> {
  if (mode === 'daily') {
    const seed = dayNumber();
    return { cards: dealDaily(await getTopics(), seed), topicName: 'Daily dash', seed };
  }
  const topic = await getTopic(topicId);
  if (!topic) return null;
  const seed = fixedSeed ?? newSeed();
  const missed = mode === 'missed' ? readResult(topicId)?.missed.map(c => c.id) : undefined;
  return { cards: dealRound(topic, mode, seed, missed), topicName: topic.name, seed };
}

/** Counts up to the new value instead of jumping. */
function useRollingNumber(value: number): number {
  const still = useReducedMotion();
  const from = useRef(value);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const rolling = animate(from.current, value, {
      duration: still ? 0 : 0.4,
      ease: [0.2, 0.7, 0.2, 1],
      onUpdate: latest => {
        from.current = latest;
        setShown(Math.round(latest));
      },
    });
    return () => rolling.stop();
  }, [value, still]);
  return shown;
}

interface GameProps {
  topicId: string;
  mode: Mode;
  fixedSeed: number | null;
  target: number | null;
}

export function Game({ topicId, mode, fixedSeed, target }: GameProps) {
  const router = useRouter();
  const { muted, toggleMuted, play, stop, playFlip } = useSounds();

  const [round, setRound] = useState<Round | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [count, setCount] = useState(3);
  const [index, setIndex] = useState(0);
  // The card facing up. It stays there, answered, until the next picture is ready to flip in.
  const [facing, setFacing] = useState<{ index: number; image: LoadedImage } | null>(null);
  const [phase, setPhase] = useState<Phase>('dealing');
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(BLITZ_MS / 1000);

  // Clock: time already banked on this card, plus the stretch running now
  const banked = useRef(0);
  const runningSince = useRef<number | null>(null);
  const blitzLeft = useRef(BLITZ_MS);
  const finished = useRef(false);
  const failedPictures = useRef(0);
  const elapsed = useMotionValue(0);

  const card = round?.cards[index];
  const facingCard = facing && round?.cards[facing.index];
  const score = answers.reduce((sum, a) => sum + a.points, 0);
  const shownScore = useRollingNumber(score);
  const misses = answers.filter(a => !a.correct).length;
  const multiplier = multiplierFor(streak);
  const last = answers.at(-1);
  const showsAnswer = phase === 'answered' || (phase === 'dealing' && facing !== null);
  const outcome = showsAnswer && last ? (last.correct ? 'right' : 'wrong') : null;

  const cardTime = useCallback(
    () => banked.current + (runningSince.current === null ? 0 : Math.max(0, performance.now() - runningSince.current)),
    [],
  );

  useEffect(() => {
    let current = true;
    openRound(topicId, mode, fixedSeed)
      .then(opened => {
        if (!current) return;
        if (!opened?.cards.length) setProblem('deck');
        else setRound(opened);
      })
      .catch(() => current && setProblem('connection'));
    return () => { current = false; };
  }, [topicId, mode, fixedSeed]);

  useEffect(() => {
    if (!round || count === 0) return;
    const timer = setTimeout(() => setCount(n => n - 1), COUNT_STEP_MS);
    return () => clearTimeout(timer);
  }, [round, count]);

  const finish = useCallback((final: Answer[], longest: number) => {
    if (finished.current || !round) return;
    finished.current = true;
    stop('clock');
    if (!final.length) {
      setProblem('pictures');
      return;
    }
    const missedIds = new Set(final.filter(a => !a.correct).map(a => a.cardId));
    const missed = [...new Map(round.cards.filter(c => missedIds.has(c.id)).map(c => [c.id, c])).values()];
    saveRound({
      topicId, topicName: round.topicName, mode, seed: round.seed, target, missed, bestStreak: longest,
      score: final.reduce((sum, a) => sum + a.points, 0),
      answers: final,
      coverImage: round.cards[0].imageUrl,
    });
    router.replace(`/results/${encodeURIComponent(topicId)}`);
  }, [round, topicId, mode, target, router, stop]);

  // Put the next picture on the table, then start the clock. Cards whose picture is gone are skipped.
  useEffect(() => {
    if (!round || !card || phase !== 'dealing') return;
    let current = true;
    round.cards.slice(index + 1, index + 3).forEach(next => loadImage(next.imageUrl));
    loadImage(card.imageUrl).then(loadedImage => {
      if (!current || count > 0) return;
      if (loadedImage) {
        failedPictures.current = 0;
        banked.current = 0;
        // The clock waits until the flip has turned the picture into view
        runningSince.current = performance.now() + FLIP_REVEAL_MS;
        elapsed.set(0);
        setPicked(null);
        setFacing({ index, image: loadedImage });
        playFlip();
        setPhase('live');
      } else if (++failedPictures.current >= MAX_FAILED_PICTURES) {
        stop('clock');
        setProblem('pictures');
      } else if (index + 1 < round.cards.length) {
        setIndex(index + 1);
      } else {
        finish(answers, bestStreak);
      }
    });
    return () => { current = false; };
  }, [round, card, index, phase, count, answers, bestStreak, finish, stop, elapsed, playFlip]);

  const answer = useCallback((slot: number) => {
    if (!card || phase !== 'live' || slot >= card.choices.length) return;
    const ms = cardTime();
    const correct = card.choices[slot] === card.correctAnswer;
    const nextStreak = correct ? streak + 1 : 0;
    runningSince.current = null;
    banked.current = ms;
    blitzLeft.current += (correct ? BLITZ_GAIN_MS : -BLITZ_LOSS_MS) - ms;

    setPicked(slot);
    setStreak(nextStreak);
    setBestStreak(best => Math.max(best, nextStreak));
    setAnswers(list => [
      ...list,
      { cardId: card.id, correct, ms: Math.round(ms), points: correct ? pointsFor(ms, nextStreak, mode) : 0 },
    ]);
    setPhase('answered');
    // Each right answer in a row sounds a little higher
    if (correct) play('correct', 1 + Math.min(nextStreak - 1, 12) * 0.04);
    else play('wrong');
    navigator.vibrate?.(correct ? 15 : [40, 40, 40]);
  }, [card, phase, streak, mode, cardTime, play]);

  const next = useCallback(() => {
    if (!round || phase !== 'answered') return;
    const over =
      index + 1 >= round.cards.length ||
      (mode === 'zoom' && misses >= ZOOM_LIVES) ||
      (mode === 'blitz' && blitzLeft.current <= 0);
    if (over) {
      finish(answers, bestStreak);
      return;
    }
    setIndex(index + 1);
    setPhase('dealing');
  }, [round, phase, index, mode, misses, answers, bestStreak, finish]);

  useEffect(() => {
    if (!outcome || phase !== 'answered') return;
    const timer = setTimeout(next, outcome === 'right' ? RIGHT_MS : WRONG_MS);
    return () => clearTimeout(timer);
  }, [outcome, phase, next]);

  useAnimationFrame(() => {
    if (runningSince.current === null && phase !== 'answered') return;
    const ms = cardTime();
    elapsed.set(ms);
    if (mode !== 'blitz') return;
    const left = phase === 'live' ? blitzLeft.current - ms : blitzLeft.current;
    setSecondsLeft(Math.max(0, Math.ceil(left / 1000)));
    if (left <= 0 && phase === 'live') {
      runningSince.current = null;
      finish(answers, bestStreak);
    }
  });

  // Ticking belongs to Blitz, and hurries up at the end
  const hurry = secondsLeft <= 10;
  useEffect(() => {
    if (mode !== 'blitz' || phase === 'paused' || count > 0) {
      stop('clock');
      return;
    }
    if (!finished.current) play('clock', hurry ? 1.4 : 1);
  }, [mode, phase, count, hurry, play, stop]);

  // Leaving the tab stops the clock and hides the picture
  useEffect(() => {
    const onHide = () => {
      if (!document.hidden || phase !== 'live') return;
      banked.current = cardTime();
      runningSince.current = null;
      setPhase('paused');
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [phase, cardTime]);

  const resume = () => {
    runningSince.current = performance.now();
    setPhase('live');
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^[1-4]$/.test(event.key)) answer(Number(event.key) - 1);
      else if (event.key === ' ' && outcome === 'wrong') {
        event.preventDefault();
        next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answer, next, outcome]);

  const exitPath = mode === 'daily' ? '/' : `/${encodeURIComponent(topicId)}`;

  if (problem) {
    const [title, help] = PROBLEMS[problem];
    return (
      <Notice title={title}>
        <p className="max-w-md text-lg">{help}</p>
        <div className="flex gap-3">
          {problem !== 'deck' && <button onClick={() => window.location.reload()} className="btn btn-main">Try again</button>}
          <Link href="/" className="btn btn-quiet">All decks</Link>
        </div>
      </Notice>
    );
  }

  // Right answers turn one way, wrong ones the other
  const direction = last && !last.correct ? -1 : 1;
  const cardsLeft = round ? round.cards.length - index - 1 : 2;

  const answerButton = (text: string, slot: number) => {
    const isAnswer = text === facingCard?.correctAnswer;
    let look = 'bg-frost text-ink [@media(hover:hover)]:hover:bg-[#d3e0ff]';
    if (outcome && isAnswer) look = 'bg-[#0f7f4c] text-white';
    else if (outcome && slot === picked) look = 'bg-miss text-white';
    else if (outcome) look = 'bg-frost text-ink opacity-45';
    return (
      <button
        key={slot}
        onClick={() => answer(slot)}
        disabled={phase !== 'live'}
        className={`${ANSWER} font-bold transition-[transform,background-color,opacity] duration-150 active:scale-[0.97] ${look}`}
      >
        <span className="absolute left-4 hidden text-sm font-medium opacity-70 [@media(hover:hover)]:block" aria-hidden>{slot + 1}</span>
        <span className="min-w-0 break-words">{text}</span>
      </button>
    );
  };

  return (
    <div className="play relative flex h-dvh flex-col overflow-hidden">
      <div className="heat bg-[#4b3bb0]" data-on={multiplier === 2} />
      <div className="heat bg-[#8a2a9b]" data-on={multiplier === 3} />
      <div className="heat bg-[#c0243f]" data-on={multiplier === 4} />
      <div className="heat speed-lines" data-on={multiplier >= 3} />

      <header className="relative mx-auto flex w-full max-w-(--card-w) items-center gap-3 px-4 pt-3">
        <Link href={exitPath} aria-label="Leave the round" className="btn btn-quiet !min-h-11 !px-3"><X size={20} aria-hidden /></Link>
        <div className="min-w-0 flex-1">
          <p className="display whitespace-nowrap text-3xl tabular-nums sm:text-4xl">
            {shownScore.toLocaleString('en')}
            {multiplier > 1 && <span key={multiplier} className="pop ml-2 inline-block text-dash">×{multiplier}</span>}
          </p>
          {target !== null && (
            <p className="text-sm font-medium">{score > target ? 'Ahead of the challenge' : `${(target - score).toLocaleString('en')} behind`}</p>
          )}
        </div>
        {mode === 'blitz' && (
          <p className={`display text-3xl tabular-nums sm:text-4xl ${hurry ? 'text-dash' : ''}`} aria-label={`${secondsLeft} seconds left`}>{secondsLeft}s</p>
        )}
        {mode === 'zoom' && (
          <p className="flex gap-1" role="img" aria-label={`${ZOOM_LIVES - misses} lives left`}>
            {Array.from({ length: ZOOM_LIVES }, (_, i) => (
              <Heart key={i} size={18} className={i < ZOOM_LIVES - misses ? 'fill-white' : 'opacity-40'} />
            ))}
          </p>
        )}
        {mode !== 'blitz' && mode !== 'zoom' && round && (
          <p className="text-lg font-semibold tabular-nums" aria-label={`Card ${index + 1} of ${round.cards.length}`}>{index + 1}/{round.cards.length}</p>
        )}
        <button onClick={toggleMuted} aria-label={muted ? 'Turn sound on' : 'Turn sound off'} className="btn btn-quiet !min-h-11 !px-3">
          {muted ? <VolumeX size={20} aria-hidden /> : <Volume2 size={20} aria-hidden />}
        </button>
      </header>

      <main className="relative mx-auto min-h-0 w-full max-w-(--card-w) flex-1 px-4 pb-5 pt-4">
        <div className="relative h-full [perspective:calc(3.7*var(--card-w))]">
          {cardsLeft > 1 && <div className="frame absolute inset-0 rotate-[2.4deg]" aria-hidden />}
          {cardsLeft > 0 && (
            <div className="frame absolute inset-0 rotate-[1.2deg]" aria-hidden>
              <div className="frame-inner card-back" />
            </div>
          )}

          <AnimatePresence custom={direction} initial={false}>
            {round && facing && facingCard ? (
              <FlipFace key={`card-${facing.index}`} direction={direction}>
                <PlayCard
                  card={facingCard}
                  image={facing.image}
                  zoom={mode === 'zoom'}
                  caption={mode === 'daily' ? facingCard.topicName : null}
                  outcome={outcome}
                  points={last?.points ?? 0}
                  streak={streak}
                  seed={round.seed}
                  turn={facing.index}
                  elapsed={elapsed}
                  answers={facingCard.choices.map(answerButton)}
                />
              </FlipFace>
            ) : (
              <FlipFace key="deal" direction={direction}>
                <div className="frame h-full">
                  <CardShell
                    answers={[0, 1, 2, 3].map(slot => <div key={slot} className={`${ANSWER} bg-frost`} />)}
                    picture={
                      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
                        {round && count > 0 ? (
                          <>
                            <p key={count} className="display pop text-9xl text-dash">{count}</p>
                            <p className="text-lg font-semibold">See the picture, press the answer</p>
                          </>
                        ) : (
                          <p role="status" className="late text-lg font-semibold">Dealing…</p>
                        )}
                      </div>
                    }
                  />
                </div>
              </FlipFace>
            )}
          </AnimatePresence>

          {phase === 'dealing' && facing && (
            <p className="late absolute inset-x-0 top-6 z-30 mx-auto w-fit rounded-xl bg-table-deep px-4 py-2 font-semibold">Next picture is loading…</p>
          )}

          {phase === 'paused' && (
            <div className="frame absolute inset-0 z-30">
              <div className="frame-inner flex flex-col items-center justify-center gap-4">
                <p className="display text-5xl">Paused</p>
                <button onClick={resume} className="btn btn-main text-xl">Carry on</button>
              </div>
            </div>
          )}
        </div>
        <p className="sr-only" role="status">
          {outcome === 'right' && `Right, plus ${last?.points}`}
          {outcome === 'wrong' && `Wrong. It's ${facingCard?.correctAnswer}`}
        </p>
      </main>
    </div>
  );
}
