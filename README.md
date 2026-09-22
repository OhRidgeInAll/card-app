# card-app

my personal card collection tracker, built because i've got too many longboxes and nothing that does everything i want in one place.

i've played constructed Magic, Yugioh, and Hololive for a long time. scryfall is great for building, archidekt is great for decks and collections, ygoprodeck and duelingbook do their thing... but none of them give me the full picture. so i built my own, and learning the tools along the way was honestly half the point.

## what it does

**collection**
- search Magic and Yugioh via Scryfall / YGOProDeck and add cards to your collection
- manage quantities with simple +/- buttons
- one search box matches name, set code, condition, and tags all at once: `bolt nm` means *both*, not *either*
- sort by any column; name is always the tiebreaker
- pages 50 rows at a time (25/100/250/all available)

**decks**
- build decks with the same search as the collection
- each deck shows what you need vs. what you own vs. what's *actually available* — copies already claimed by another deck don't count
- the deck created first wins ties, so your only copy can't show up in two decks at once

**bulk import** (`/import`)
- paste a decklist — `4x Lightning Bolt`, `4 Lightning Bolt (M10) 146`, and `4, Lightning Bolt` all parse the same
- send it to your collection, a deck, or both at once (the "i just bought a precon" case)
- cards resolve one at a time against Scryfall with retry/backoff, so a 75-100 card list takes ~15-25s, not instant

**tags & board view**
- tag cards and decks with a chip editor that autocompletes from tags you've used
- table/board toggle groups cards into columns by tag, with an "Untagged" column for the stragglers

everything lives in a local SQLite file at `data/collection.db` we can back it up by copying that one file.

## setup

1. install Node.js 18+
2. from this folder:
   ```bash
   npm install
   npm run dev
   ```
3. open http://localhost:3000

## on your phone

1. find your PC's LAN IP (`ipconfig` on Windows, look for "IPv4 Address")
2. build and run:
   ```bash
   npm run build
   npm run start
   ```
3. open port 3000 on that IP from your phone

## what's next

- Hololive TCG support
- TCGplayer pricing (Scryfall already sends it, just not shown yet)
- deleting a deck from the UI (the API route exists, the button doesn't)

built with Next.js + SQLite (better-sqlite3) + Bootstrap. not really meant for public use, but who knows.
