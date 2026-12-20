import DeckDetailPage from '@/components/DeckDetailPage';

export const dynamic = 'force-dynamic';

export default function YugiohDeckDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return <DeckDetailPage game="yugioh" params={params} />;
}
