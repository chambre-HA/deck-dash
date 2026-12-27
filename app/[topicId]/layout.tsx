import type { Metadata } from 'next';
import { getTopic } from '@/lib/googleSheets';
import { imageSources } from '@/lib/images';

// Gives shared deck links their own title and picture in chats
export async function generateMetadata({ params }: { params: Promise<{ topicId: string }> }): Promise<Metadata> {
  const topic = await getTopic(decodeURIComponent((await params).topicId)).catch(() => null);
  if (!topic) return {};
  const title = `${topic.name} | Deck Dash`;
  const description = `${topic.cards.length} picture cards. How many can you name before the clock runs out?`;
  const images = [imageSources(topic.cards[0].imageUrl, 960)[0]];
  return { title, description, openGraph: { title, description, images }, twitter: { card: 'summary_large_image' } };
}

export default function DeckLayout({ children }: { children: React.ReactNode }) {
  return children;
}
