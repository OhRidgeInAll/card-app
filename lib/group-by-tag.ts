import type { Tag } from '@/types/card';

export const UNTAGGED = 'Untagged';

/** Board-view columns: one per tag, with untagged cards in their own column. */
export function groupByTag<T extends { tags: Tag[] }>(items: T[]): Map<string, T[]> {
  const columns = new Map<string, T[]>();
  for (const item of items) {
    const labels = item.tags.length > 0 ? item.tags.map((t) => t.label) : [UNTAGGED];
    for (const label of labels) {
      const list = columns.get(label) ?? [];
      list.push(item);
      columns.set(label, list);
    }
  }
  return columns;
}

/** Alphabetical, with the Untagged column last. */
export function sortColumnNames(names: string[]): string[] {
  return names.sort((a, b) => {
    if (a === UNTAGGED) return 1;
    if (b === UNTAGGED) return -1;
    return a.localeCompare(b);
  });
}
