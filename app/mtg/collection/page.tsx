import { getBinders } from '@/lib/binders';
import { getCollection } from '@/lib/collection';
import { getAllTags } from '@/lib/tags';
import { getCacheMeta } from '@/lib/scryfall-cache';
import CollectionView from '@/components/CollectionView';
import RefreshCacheButton from '@/components/RefreshCacheButton';

export const dynamic = 'force-dynamic';

export default function MtgCollectionPage() {
  const items = getCollection('mtg');
  const allTags = getAllTags().map((tag) => tag.label);
  const cacheMeta = getCacheMeta();

  return (
    <div>
      <h1 className="h4 fw-semibold mb-3">Collection</h1>

      <div className="mb-3">
        <RefreshCacheButton meta={cacheMeta} />
      </div>

      <CollectionView game="mtg" items={items} allTags={allTags} binders={getBinders('mtg')} />
    </div>
  );
}
