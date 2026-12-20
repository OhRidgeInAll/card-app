import DeckDetailPage from '@/components/DeckDetailPage';

export const dynamic = 'force-dynamic';

export default function MtgDeckDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return <DeckDetailPage game="mtg" params={params} />;
}
