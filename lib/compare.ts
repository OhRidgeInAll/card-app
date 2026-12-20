import { db } from './db';
import { parseBulkList } from './bulk-import';
import { cacheResolveByName } from './scryfall-cache';
import { ygoResolveByName } from './ygoprodeck-cache';
import { sleep } from './http';
import { SCRYFALL_REQUEST_DELAY_MS } from './scryfall';
import { YGOPRODECK_REQUEST_DELAY_MS } from './ygoprodeck';
import { normalizeCardName } from './card-name-matching';
import type { Game } from '@/types/card';

export interface CompareRow {
  name: string;
  set_code: string | null;
  image_url: string | null;
  quantity: number; // copies the list wants
  owned: number; // copies in the collection
  missing: number; // quantity - owned, floored at zero
  price: number | null; // unit price of one copy
  price_label: string | null;
  line_cost: number | null; // missing * price
}

export interface CompareTotals {
  missing: number; // total copies to acquire
  priced_missing: number; // of those, copies with a known price
  unpriced_missing: number; // copies without price data
  cost: number; // sum of (missing * price) for priced copies only
}

export interface CompareResult {
  rows: CompareRow[];
  not_found: string[];
  failed: string[];
  totals: CompareTotals;
}

interface PriceInfo {
  price: number | null;
  label: string | null;
}

/** Scryfall prices are all USD strings (or null) under `attributes.prices`. */
function mtgPrice(attributes: Record<string, unknown>): PriceInfo {
  const prices = attributes.prices as Record<string, string | null> | undefined;
  if (!prices) return { price: null, label: null };

  const candidates: Array<[string, string]> = [
    ['usd', 'USD'],
    ['usd_foil', 'USD (foil)'],
    ['usd_etched', 'USD (etched)'],
  ];
  for (const [key, label] of candidates) {
    const raw = prices[key];
    if (!raw) continue;
    const n = parseFloat(raw);
    if (Number.isFinite(n) && n >= 0) return { price: n, label };
  }
  return { price: null, label: null };
}

/** YGOPRODeck's `card_prices` is an array; the first entry has the marketplaces. */
function ygoPrice(attributes: Record<string, unknown>): PriceInfo {
  const arr = attributes.card_prices as Array<Record<string, string | undefined>> | undefined;
  const first = arr?.[0];
  if (!first) return { price: null, label: null };

  const candidates: Array<[string, string]> = [
    ['tcgplayer_price', 'TCGplayer'],
    ['cardmarket_price', 'Cardmarket'],
    ['ebay_price', 'eBay'],
    ['amazon_price', 'Amazon'],
  ];
  for (const [key, label] of candidates) {
    const raw = first[key];
    if (!raw) continue;
    const n = parseFloat(raw);
    if (Number.isFinite(n) && n >= 0) return { price: n, label };
  }
  return { price: null, label: null };
}

function ownedByGame(game: Game): Map<string, number> {
  const rows = db
    .prepare(
      `SELECT c.name, COALESCE(SUM(ci.quantity_owned), 0) AS owned
       FROM collection_items ci
       JOIN cards c ON c.id = ci.card_id
       WHERE c.game = ?
       GROUP BY c.name`
    )
    .all(game) as Array<{ name: string; owned: number }>;

  const map = new Map<string, number>();
  for (const row of rows) {
    const key = normalizeCardName(row.name);
    map.set(key, (map.get(key) ?? 0) + row.owned);
  }
  return map;
}

/**
 * Resolves a pasted decklist and prices the copies not already in the
 * collection. Read-only: nothing is written to the database.
 */
export async function compareDecklist(text: string, game: Game): Promise<CompareResult> {
  const entries = parseBulkList(text);
  const requestDelayMs = game === 'yugioh' ? YGOPRODECK_REQUEST_DELAY_MS : SCRYFALL_REQUEST_DELAY_MS;

  const wanted = new Map<
    string,
    {
      name: string;
      set_code: string | null;
      image_url: string | null;
      quantity: number;
      price: number | null;
      price_label: string | null;
    }
  >();
  const notFound: string[] = [];
  const failed: string[] = [];

  // Sequential on purpose: don't hit a live endpoint dozens of times at once.
  for (const entry of entries) {
    const outcome = game === 'yugioh' ? await ygoResolveByName(entry.name) : await cacheResolveByName(entry.name);

    if (outcome.status === 'not_found') {
      notFound.push(entry.raw);
      if (outcome.source === 'live') await sleep(requestDelayMs);
      continue;
    }

    if (outcome.status === 'error') {
      failed.push(entry.raw);
      if (outcome.source === 'live') await sleep(requestDelayMs);
      continue;
    }

    const card = outcome.card;
    const price = game === 'yugioh' ? ygoPrice(card.attributes) : mtgPrice(card.attributes);

    const existing = wanted.get(card.name);
    if (existing) {
      existing.quantity += entry.quantity;
    } else {
      wanted.set(card.name, {
        name: card.name,
        set_code: card.set_code || null,
        image_url: card.image_url,
        quantity: entry.quantity,
        price: price.price,
        price_label: price.label,
      });
    }

    if (outcome.source === 'live') await sleep(requestDelayMs);
  }

  const owned = ownedByGame(game);

  const rows: CompareRow[] = [];
  let totalMissing = 0;
  let pricedMissing = 0;
  let unpricedMissing = 0;
  let totalCost = 0;

  for (const card of wanted.values()) {
    const ownedQty = owned.get(normalizeCardName(card.name)) ?? 0;
    const missing = Math.max(0, card.quantity - ownedQty);
    const lineCost = card.price !== null ? missing * card.price : null;

    rows.push({
      name: card.name,
      set_code: card.set_code,
      image_url: card.image_url,
      quantity: card.quantity,
      owned: ownedQty,
      missing,
      price: card.price,
      price_label: card.price_label,
      line_cost: lineCost,
    });

    totalMissing += missing;
    if (card.price !== null) {
      pricedMissing += missing;
      totalCost += lineCost ?? 0;
    } else {
      unpricedMissing += missing;
    }
  }

  rows.sort((a, b) => a.name.localeCompare(b.name));

  return {
    rows,
    not_found: notFound,
    failed,
    totals: {
      missing: totalMissing,
      priced_missing: pricedMissing,
      unpriced_missing: unpricedMissing,
      cost: totalCost,
    },
  };
}
