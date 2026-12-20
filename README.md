# card-app

A personal card collection, deck, and pricing tracker for Magic: The Gathering,
Yu-Gi-Oh!, and (soon) Hololive — built with Next.js, SQLite (better-sqlite3), and Bootstrap.

## Features

### Collection
- Search and add cards from Scryfall (MTG) or YGOPRODeck (Yu-Gi-Oh!).
- +/- quantity controls, split by condition (e.g. "3 NM + 1 LP").
- One search box matches name, set code, condition, and tags — `bolt nm` means *both*.
- Sort any column (name is the tiebreaker); table or tag-grouped board view; paging.

### Decks
- Build decks with the same search.
- Each deck shows what you need vs. what you own vs. what's *actually available* —
  copies claimed by another deck don't double-count.

### Shopping list (compare)
- Paste a decklist at `/mtg/compare` or `/yugioh/compare` and compare it against your
  collection to price out the copies you'd need to buy. Read-only — nothing is saved.
- MTG prices come from Scryfall/TCGplayer; Yu-Gi-Oh! prices come from YGOPRODeck
  (unavailable for many cards, shown as "—").

### Bulk import
- Paste a decklist (`4x Lightning Bolt`, `4 Lightning Bolt (M10) 146`, or `4, Lightning Bolt`)
  into your collection, a deck, or both.

### Life counter
- A phone-friendly two-player counter at `/life`: +/−1 and +/−5 life, poison and
  commander-damage tracking, configurable starting life (20/25/30/40/8000), flip, and reset.

### Tags & binders
- Tag cards and decks; group the board view by tag.
- Binders are named subgroups of a collection ("Pauper", "Secret Lairs"); a card can be in several.

Everything lives in one local SQLite file at `data/collection.db` — back it up by copying that file.

## Project layout

```
app/           Next.js App Router routes (pages + API routes)
components/    Shared React components
lib/           Server logic (db, per-game resolution, caching, pricing)
styles/        Global theming (per-game palettes)
db/schema.sql  SQLite schema
types/         Shared TypeScript types
```

## Setup (development)

1. Install Node.js 20+.
2. From this folder:
   ```bash
   npm install
   npm run dev
   ```
3. Open http://localhost:3000

## Self-hosting

The database is a single SQLite file, so the intended deployment target is a machine
with a persistent disk (VPS, home server, NAS) rather than a serverless platform.

### With Docker (recommended)

```bash
docker compose up -d --build
```

The `card-data` volume keeps `data/collection.db` across image rebuilds. Open http://localhost:3000.

### Without Docker

```bash
npm run build
npm run start
```

`next start` binds `0.0.0.0`, so other devices on your LAN can reach it.

## On your phone

1. Start the server (Docker or `npm run start`).
2. Find your machine's LAN IP (`ipconfig` on Windows — look for "IPv4 Address").
3. Open `http://<your-ip>:3000` from the phone, including `/life` for the life counter.

## Notes

- MTG/Yu-Gi-Oh! card data is mirrored locally from Scryfall/YGOPRODeck; use the
  "Refresh card database" buttons on the collection pages to rebuild the mirror.
- Yu-Gi-Oh! card art is re-hosted under `public/ygo-images/` (per YGOPRODeck's terms)
  and is never committed.
