// Letters NFKD doesn't split into base letter + accent.
const SPECIAL_LETTERS: Record<string, string> = {
  æ: 'ae',
  œ: 'oe',
  ø: 'o',
  ß: 'ss',
};

/** Lowercases, strips accents, and collapses punctuation (including "//") to single spaces. */
export function normalizeCardName(name: string): string {
  let s = name.toLowerCase();
  for (const [special, replacement] of Object.entries(SPECIAL_LETTERS)) {
    s = s.split(special).join(replacement);
  }
  s = s.normalize('NFKD').replace(/[̀-ͯ]/g, '');
  s = s.replace(/[^a-z0-9]+/g, ' ').trim();
  return s;
}

/** Edit distance between two strings. */
export function levenshtein(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dist: number[][] = Array.from({ length: rows }, (_, i) => [i, ...new Array(cols - 1).fill(0)]);
  for (let j = 0; j < cols; j++) dist[0][j] = j;

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dist[i][j] = Math.min(dist[i - 1][j] + 1, dist[i][j - 1] + 1, dist[i - 1][j - 1] + cost);
    }
  }

  return dist[rows - 1][cols - 1];
}

/** The candidate within a small edit distance of `normalized` (closest wins), or null. */
export function closestMatch<T extends { normalized_name: string }>(normalized: string, candidates: T[]): T | null {
  const threshold = normalized.length <= 6 ? 1 : 2;
  let best: T | null = null;
  let bestDistance = Infinity;

  for (const candidate of candidates) {
    const distance = levenshtein(normalized, candidate.normalized_name);
    if (distance <= threshold && distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  return best;
}
