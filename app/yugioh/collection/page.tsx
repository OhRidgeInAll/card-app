import { getCollection } from '@/lib/collection';
import { getAllTags } from '@/lib/tags';
import { getYgoCacheMeta } from '@/lib/ygoprodeck-cache';
import CollectionView from '@/app/CollectionView';
import RefreshYgoCacheButton from '@/app/RefreshYgoCacheButton';

export const dynamic = 'force-dynamic';

export default function YugiohCollectionPage() {
  const items = getCollection('yugioh');
  const allTags = getAllTags().map((tag) => tag.label);
  const ygoCacheMeta = getYgoCacheMeta();

  return (
    <div>
      <h1 className="h4 fw-semibold mb-3">Collection</h1>

      <div className="mb-3">
        <RefreshYgoCacheButton meta={ygoCacheMeta} />
      </div>

      <CollectionView items={items} allTags={allTags} />
    </div>
  );
}
