-- One row per unique card per game. Game-specific fields (mana cost, ATK/DEF, ...)
-- live in the `attributes` JSON blob so one table covers every game.
CREATE TABLE IF NOT EXISTS cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game TEXT NOT NULL,             -- 'mtg' | 'yugioh' | 'hololive'
  external_id TEXT NOT NULL,      -- id from the source API
  name TEXT NOT NULL,
  set_code TEXT,
  image_url TEXT,
  attributes TEXT,                -- JSON
  UNIQUE (game, external_id)
);

-- Collection and deck listings filter by game and order by name.
CREATE INDEX IF NOT EXISTS idx_cards_game_name ON cards (game, name);

-- Copies owned, split by condition ("3 NM + 1 LP" are two rows). The printing_*
-- columns record which printing those copies are (MTG only; set by bulk import
-- or the print picker).
CREATE TABLE IF NOT EXISTS collection_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  card_id INTEGER NOT NULL REFERENCES cards (id),
  quantity_owned INTEGER NOT NULL DEFAULT 0,
  condition TEXT NOT NULL DEFAULT 'NM',
  printing_external_id TEXT,
  printing_set_code TEXT,
  printing_image_url TEXT,
  printing_attributes TEXT,
  UNIQUE (card_id, condition)
);

CREATE TABLE IF NOT EXISTS decks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  game TEXT NOT NULL
);

-- Copies a deck *wants*. Whether they're fulfilled is computed at query time
-- from collection_items, so it can't drift (see lib/decks.ts).
CREATE TABLE IF NOT EXISTS deck_cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  deck_id INTEGER NOT NULL REFERENCES decks (id),
  card_id INTEGER NOT NULL REFERENCES cards (id),
  quantity_needed INTEGER NOT NULL DEFAULT 1,
  UNIQUE (deck_id, card_id)
);

CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  label TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS card_tags (
  card_id INTEGER NOT NULL REFERENCES cards (id),
  tag_id INTEGER NOT NULL REFERENCES tags (id),
  PRIMARY KEY (card_id, tag_id)
);

CREATE TABLE IF NOT EXISTS deck_tags (
  deck_id INTEGER NOT NULL REFERENCES decks (id),
  tag_id INTEGER NOT NULL REFERENCES tags (id),
  PRIMARY KEY (deck_id, tag_id)
);

-- A binder is a named subgroup of a game's collection (e.g. "Pauper", "Secret
-- Lairs"). A collection row can sit in any number of binders.
CREATE TABLE IF NOT EXISTS binders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  game TEXT NOT NULL,
  UNIQUE (game, name)
);

CREATE TABLE IF NOT EXISTS binder_items (
  binder_id INTEGER NOT NULL REFERENCES binders (id) ON DELETE CASCADE,
  collection_item_id INTEGER NOT NULL REFERENCES collection_items (id) ON DELETE CASCADE,
  PRIMARY KEY (binder_id, collection_item_id)
);

-- Local mirror of Scryfall's "Oracle Cards" bulk-data file (one row per unique card)
CREATE TABLE IF NOT EXISTS scryfall_cache (
  id TEXT PRIMARY KEY,             -- Scryfall card id, matches cards.external_id
  oracle_id TEXT,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  set_code TEXT,
  image_url TEXT,
  attributes TEXT NOT NULL,        -- JSON string, same shape as ScryfallResolvedCard['attributes']
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scryfall_cache_normalized_name ON scryfall_cache (normalized_name);

-- Single-row record of the last refresh attempt. A failed refresh only updates
-- this row, never the cache itself.
CREATE TABLE IF NOT EXISTS scryfall_cache_meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  last_refreshed_at TEXT,
  source_updated_at TEXT,          -- Scryfall's bulk-data manifest updated_at
  rows_loaded INTEGER,
  row_errors INTEGER,
  status TEXT,                     -- 'ok' | 'error'
  error_message TEXT
);

-- Local mirror of YGOPRODeck's full card database. See lib/ygoprodeck-cache.ts.
CREATE TABLE IF NOT EXISTS ygoprodeck_cache (
  id TEXT PRIMARY KEY,             -- YGOPRODeck's numeric card id (as text), matches cards.external_id
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  set_code TEXT,                   -- first card_sets[] entry only; cosmetic, not unique
  image_url TEXT,                  -- remote CDN URL, never a local path
  attributes TEXT NOT NULL,        -- JSON string, same shape as YgoResolvedCard['attributes']
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ygoprodeck_cache_normalized_name ON ygoprodeck_cache (normalized_name);

-- Same purpose as scryfall_cache_meta.
CREATE TABLE IF NOT EXISTS ygoprodeck_cache_meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  last_refreshed_at TEXT,
  source_updated_at TEXT,          -- YGOPRODeck has no dataset-level timestamp; set equal to last_refreshed_at
  rows_loaded INTEGER,
  row_errors INTEGER,
  status TEXT,                     -- 'ok' | 'error'
  error_message TEXT
);
