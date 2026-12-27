'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAsyncJob } from '@/lib/async-job';
import { ProcessingScreen } from '@/app/components/ProcessingScreen';
import { clearCache } from '@/lib/googleSheets';

interface DeckResult {
  success: boolean;
  topic_id: string;
  topic_name: string;
  cardCount: number;
}

const STATUS_MESSAGES = [
  'Analyzing your topic with AI...',
  'Generating quiz questions...',
  'Searching for high-quality images...',
  'Matching images to each card...',
  'Building your flashcard deck...',
  'Adding cards to the collection...',
  'Polishing the final details...',
  'Almost there, hang tight...',
];

const EXAMPLES = ['Marvel superheroes', 'Famous paintings', 'World capitals', 'Dog breeds'];

/** The deck's address: letters and numbers of any script, joined by underscores. */
function slugFor(name: string): string {
  const slug = name.toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, '_').replace(/^_+|_+$/g, '');
  // These addresses belong to other pages
  return ['daily', 'request', 'play', 'results', 'api'].includes(slug) ? `${slug}_deck` : slug;
}

export default function RequestPage() {
  const [topicName, setTopicName] = useState('');
  const [count, setCount] = useState(30);
  const slug = slugFor(topicName);
  const router = useRouter();

  const job = useAsyncJob<DeckResult>({
    submitUrl: '/api/request-deck',
    statusUrl: '/api/request-deck/status',
    estimatedSeconds: 180,
    onComplete: (data) => {
      // Clear Google Sheets cache so the new deck appears on home page
      clearCache();
      // Redirect to the new deck after a brief success display
      setTimeout(() => {
        router.push(`/${encodeURIComponent(data.topic_id)}`);
      }, 2000);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;

    await job.submit({
      topic_id: slug,
      topic_name: topicName.trim(),
      count: count,
    });
  };

  if (job.status !== 'idle') {
    return (
      <main className="flex min-h-dvh items-center justify-center p-5">
        <div className="frame w-full max-w-xl text-ink">
          <ProcessingScreen
            status={job.status}
            elapsed={job.elapsed}
            estimatedSeconds={job.estimatedSeconds}
            title="Making your deck"
            subtitle={topicName}
            statusMessages={STATUS_MESSAGES}
            error={job.error}
            onRetry={job.reset}
            onBack={job.reset}
            successMessage="Your deck is ready"
            accentColor="#2b5fc7"
          />
        </div>
      </main>
    );
  }

  return (
    <div className="mx-auto min-h-dvh max-w-xl px-5 pb-16 pt-5">
      <Link href="/" className="btn btn-quiet"><ArrowLeft size={20} aria-hidden /> All decks</Link>

      <main className="pt-10">
        <h1 className="display text-6xl">Make a new deck</h1>
        <p className="mt-4 text-lg">
          Name anything you can picture. Claude picks the cards and finds the photos, which takes about three minutes.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-7">
          <div>
            <label htmlFor="topicName" className="text-lg font-bold">What&apos;s the deck about?</label>
            <input
              type="text"
              id="topicName"
              value={topicName}
              onChange={e => setTopicName(e.target.value)}
              placeholder="Characters of One Piece"
              maxLength={80}
              required
              className="mt-2 w-full rounded-2xl bg-white px-5 py-4 text-lg font-medium text-ink placeholder:text-slate-500"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {EXAMPLES.map(example => (
                <button key={example} type="button" onClick={() => setTopicName(example)} className="btn btn-quiet !min-h-11 !px-4 !py-1">
                  {example}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="count" className="text-lg font-bold">{count} cards</label>
            <input
              type="range"
              id="count"
              value={count}
              onChange={e => setCount(parseInt(e.target.value))}
              min="10"
              max="50"
              className="mt-3 block h-8 w-full cursor-pointer accent-dash"
            />
          </div>

          <button type="submit" className="btn btn-main w-full text-xl">Make the deck</button>
          {slug && <p className="break-all">You can share it at deck-dash.vibeuncle.com/{slug}</p>}
        </form>
      </main>
    </div>
  );
}
