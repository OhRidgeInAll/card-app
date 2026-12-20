import { normalizeCardName } from './card-name-matching';
import { USER_AGENT } from './http';

export interface YgoResolvedCard {
  external_id: string;
  name: string;
  set_code: string;
  image_url: string | null;
  attributes: Record<string, unknown>;
}

export type YgoResolveOutcome =
  | { status: 'found'; card: YgoResolvedCard }
  | { status: 'not_found' }
  | { status: 'error' };

// YGOPRODeck allows 20 requests/second (1-hour IP ban on abuse); this is half that.
export const YGOPRODECK_REQUEST_DELAY_MS = 100;

const BASE_URL = 'https://db.ygoprodeck.com/api/v7/cardinfo.php';

// A query with zero matches returns HTTP 400, not 404.
const NOT_FOUND_STATUS = 400;

export function normalizeYgoCard(raw: any): YgoResolvedCard {
  return {
    external_id: String(raw.id),
    name: raw.name,
    // A card appears in many sets; the first is a cosmetic default.
    set_code: raw.card_sets?.[0]?.set_code ?? '',
    image_url: raw.card_images?.[0]?.image_url ?? null,
    attributes: {
      type: raw.type,
      frameType: raw.frameType,
      desc: raw.desc,
      atk: raw.atk, // absent (undefined) for Spell/Trap cards
      def: raw.def, // absent for Link Monsters and Spell/Trap
      level: raw.level, // absent for Link Monsters and Spell/Trap
      linkval: raw.linkval, // present only on Link Monsters
      linkmarkers: raw.linkmarkers,
      scale: raw.scale, // present only on Pendulum Monsters
      race: raw.race,
      attribute: raw.attribute, // absent on Spell/Trap
      archetype: raw.archetype,
      card_prices: raw.card_prices,
    },
  };
}

export async function searchCards(query: string): Promise<YgoResolvedCard[]> {
  const url = `${BASE_URL}?fname=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });

  if (!res.ok) {
    if (res.status === NOT_FOUND_STATUS) return [];
    throw new Error('YGOPRODeck search failed');
  }

  const data = await res.json();
  return (data.data ?? []).slice(0, 20).map(normalizeYgoCard);
}

/**
 * Resolves a decklist line to one card. There's no fuzzy endpoint, so this tries
 * an exact `name=` match, then a `fname=` substring search accepting only a
 * candidate whose normalized name equals the query's (never a looser guess).
 * Typo tolerance lives in the local cache (lib/ygoprodeck-cache.ts).
 */
export async function resolveCardByName(name: string): Promise<YgoResolveOutcome> {
  const exactRes = await fetch(`${BASE_URL}?name=${encodeURIComponent(name)}`, {
    headers: { 'User-Agent': USER_AGENT },
  });

  if (exactRes.ok) {
    const data = await exactRes.json();
    const card = data.data?.[0];
    if (card) return { status: 'found', card: normalizeYgoCard(card) };
  } else if (exactRes.status !== NOT_FOUND_STATUS) {
    return { status: 'error' };
  }

  const fnameRes = await fetch(`${BASE_URL}?fname=${encodeURIComponent(name)}`, {
    headers: { 'User-Agent': USER_AGENT },
  });

  if (!fnameRes.ok) {
    return fnameRes.status === NOT_FOUND_STATUS ? { status: 'not_found' } : { status: 'error' };
  }

  const fnameData = await fnameRes.json();
  const candidates = (fnameData.data ?? []) as any[];
  const normalizedTarget = normalizeCardName(name);
  const match = candidates.find((c) => normalizeCardName(c.name) === normalizedTarget);

  return match ? { status: 'found', card: normalizeYgoCard(match) } : { status: 'not_found' };
}
