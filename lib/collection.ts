import { db } from './db';
import { getBinderIdsForItems } from './binders';
import { getTagsForCards } from './tags';
import type { CollectionListItem, CollectionListRow, Game } from '@/types/card';

/** Every collection row of one game, name-sorted, with tags and binder ids attached. */
export function getCollection(game: Game): CollectionListItem[] {
  const rows = db
    .prepare(
      `SELECT ci.id, ci.card_id, c.name, c.game, c.set_code, c.image_url,
              ci.quantity_owned, ci.condition,
              ci.printing_set_code, ci.printing_image_url
       FROM collection_items ci
       JOIN cards c ON c.id = ci.card_id
       WHERE c.game = ?
       ORDER BY c.name ASC`
    )
    .all(game) as CollectionListRow[];

  const tagsByCard = getTagsForCards(rows.map((row) => row.card_id));
  const bindersByItem = getBinderIdsForItems(rows.map((row) => row.id));

  return rows.map((row) => ({
    ...row,
    tags: tagsByCard.get(row.card_id) ?? [],
    binder_ids: bindersByItem.get(row.id) ?? [],
  }));
}
