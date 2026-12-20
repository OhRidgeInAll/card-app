import { db } from './db';
import type { Binder, Game } from '@/types/card';

export function getBinders(game: Game): Binder[] {
  return db
    .prepare(
      `SELECT b.id, b.name, COUNT(bi.collection_item_id) AS item_count
       FROM binders b
       LEFT JOIN binder_items bi ON bi.binder_id = b.id
       WHERE b.game = ?
       GROUP BY b.id
       ORDER BY b.name COLLATE NOCASE ASC`
    )
    .all(game) as Binder[];
}

export function getBinderIdsForItems(itemIds: number[]): Map<number, number[]> {
  const map = new Map<number, number[]>();
  if (itemIds.length === 0) return map;

  const placeholders = itemIds.map(() => '?').join(',');
  const rows = db
    .prepare(`SELECT collection_item_id, binder_id FROM binder_items WHERE collection_item_id IN (${placeholders})`)
    .all(...itemIds) as Array<{ collection_item_id: number; binder_id: number }>;

  for (const row of rows) {
    const list = map.get(row.collection_item_id) ?? [];
    list.push(row.binder_id);
    map.set(row.collection_item_id, list);
  }
  return map;
}
