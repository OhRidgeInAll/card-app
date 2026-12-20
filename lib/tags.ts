import { db } from './db';
import type { Tag } from '@/types/card';

export type { Tag };

export function findOrCreateTag(label: string): Tag {
  const clean = label.trim();
  db.prepare(`INSERT INTO tags (label) VALUES (?) ON CONFLICT (label) DO NOTHING`).run(clean);
  return db.prepare(`SELECT id, label FROM tags WHERE label = ?`).get(clean) as Tag;
}

export function getAllTags(): Tag[] {
  return db.prepare(`SELECT id, label FROM tags ORDER BY label ASC`).all() as Tag[];
}

// `table` and `column` are internal constants, never user input.
function getTagsFor(table: 'card_tags' | 'deck_tags', column: 'card_id' | 'deck_id', ids: number[]): Map<number, Tag[]> {
  const map = new Map<number, Tag[]>();
  if (ids.length === 0) return map;

  const placeholders = ids.map(() => '?').join(',');
  const rows = db
    .prepare(
      `SELECT x.${column} AS owner_id, t.id, t.label
       FROM ${table} x
       JOIN tags t ON t.id = x.tag_id
       WHERE x.${column} IN (${placeholders})
       ORDER BY t.label ASC`
    )
    .all(...ids) as Array<{ owner_id: number; id: number; label: string }>;

  for (const row of rows) {
    const list = map.get(row.owner_id) ?? [];
    list.push({ id: row.id, label: row.label });
    map.set(row.owner_id, list);
  }
  return map;
}

export function getTagsForCards(cardIds: number[]): Map<number, Tag[]> {
  return getTagsFor('card_tags', 'card_id', cardIds);
}

export function getTagsForDecks(deckIds: number[]): Map<number, Tag[]> {
  return getTagsFor('deck_tags', 'deck_id', deckIds);
}
