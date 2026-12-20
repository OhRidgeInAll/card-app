export type Game = 'mtg' | 'yugioh' | 'hololive';

export interface CardAttributes {
  [key: string]: unknown;
}

export interface Tag {
  id: number;
  label: string;
}

export interface Binder {
  id: number;
  name: string;
  item_count: number;
}

export interface CollectionRow {
  id: number;
  card_id: number;
  quantity_owned: number;
  condition: string;
  name: string;
  game: Game;
  set_code: string | null;
  image_url: string | null;
  // Which printing this row's copies are (MTG only).
  printing_external_id: string | null;
  printing_set_code: string | null;
  printing_image_url: string | null;
  printing_attributes: string | null;
}

// What the collection views render; omits the large printing blobs.
export type CollectionListRow = Omit<CollectionRow, 'printing_external_id' | 'printing_attributes'>;

export type CollectionListItem = CollectionListRow & { tags: Tag[]; binder_ids: number[] };

export interface ScryfallSearchResult {
  external_id: string;
  name: string;
  set_code: string;
  image_url: string | null;
  attributes: CardAttributes;
}

// Same shape for every game's search source.
export type CardSearchResult = ScryfallSearchResult;
