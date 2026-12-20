import { sleep, USER_AGENT } from './http';

export interface ScryfallResolvedCard {
  external_id: string;
  name: string;
  set_code: string;
  image_url: string | null;
  attributes: Record<string, unknown>;
}

export type ResolveOutcome =
  | { status: 'found'; card: ScryfallResolvedCard }
  | { status: 'not_found' }
  | { status: 'error' };

// Scryfall's hard limit is 2 requests/second (500ms apart); this adds headroom.
// lib/scryfall-cache.ts keeps most lookups from hitting the API at all.
export const SCRYFALL_REQUEST_DELAY_MS = 550;

const MAX_ATTEMPTS = 3;

export function normalizeScryfallCard(c: any): ScryfallResolvedCard {
  return {
    external_id: c.id,
    name: c.name,
    set_code: c.set,
    image_url: c.image_uris?.normal ?? c.card_faces?.[0]?.image_uris?.normal ?? null,
    attributes: {
      mana_cost: c.mana_cost,
      type_line: c.type_line,
      oracle_text: c.oracle_text,
      colors: c.colors,
      prices: c.prices, // usd / usd_foil, TCGplayer-sourced
    },
  };
}

/** Live search-as-you-type; can return many loose matches. */
export async function searchCards(query: string): Promise<ScryfallResolvedCard[]> {
  const url = `https://api.scryfall.com/cards/search?q=${encodeURIComponent(query)}&order=name`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });

  if (!res.ok) {
    if (res.status === 404) return []; // no matches
    throw new Error('Scryfall search failed');
  }

  const data = await res.json();
  return (data.data ?? []).slice(0, 20).map(normalizeScryfallCard);
}

/**
 * Fetches one card. A 404 is a genuine "not found"; any other failure (429,
 * 5xx) is treated as transient and retried with backoff, so a throttled burst
 * isn't mistaken for an unknown card.
 */
async function fetchCard(url: string): Promise<ResolveOutcome> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });

    if (res.ok) return { status: 'found', card: normalizeScryfallCard(await res.json()) };
    if (res.status === 404) return { status: 'not_found' };
    if (attempt >= MAX_ATTEMPTS) return { status: 'error' };

    const retryAfter = res.headers.get('retry-after');
    await sleep(retryAfter ? Number(retryAfter) * 1000 : 500 * attempt);
  }
}

/** Resolves a decklist line to one card via Scryfall's fuzzy name endpoint. */
export function resolveCardByName(name: string): Promise<ResolveOutcome> {
  return fetchCard(`https://api.scryfall.com/cards/named?fuzzy=${encodeURIComponent(name)}`);
}

/** Scryfall writes promo variants with a star ("217★"); "*" is accepted as the typable stand-in. */
export function normalizeCollectorNumber(collectorNumber: string): string {
  return collectorNumber.trim().replace(/\*/g, '★');
}

/** Resolves one exact printing by set code + collector number (e.g. "m10", "146"). */
export function resolveExactPrinting(setCode: string, collectorNumber: string): Promise<ResolveOutcome> {
  const number = normalizeCollectorNumber(collectorNumber);
  return fetchCard(`https://api.scryfall.com/cards/${encodeURIComponent(setCode)}/${encodeURIComponent(number)}`);
}

export interface PrintingSearchResult {
  printings: ScryfallResolvedCard[];
  has_more: boolean;
  total_cards: number;
}

/**
 * Lists printings of a card by exact name, for the print picker. Only the first
 * page (up to 175) is fetched; basic lands have 1000+ and report has_more.
 */
export async function searchPrintings(name: string): Promise<PrintingSearchResult> {
  const url = `https://api.scryfall.com/cards/search?q=${encodeURIComponent(`!"${name}"`)}&unique=prints&order=released`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });

  if (!res.ok) {
    if (res.status === 404) return { printings: [], has_more: false, total_cards: 0 };
    throw new Error('Scryfall printing search failed');
  }

  const data = await res.json();
  return {
    printings: (data.data ?? []).map(normalizeScryfallCard),
    has_more: Boolean(data.has_more),
    total_cards: Number(data.total_cards ?? data.data?.length ?? 0),
  };
}
