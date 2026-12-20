export interface ParsedBulkLine {
  raw: string;
  quantity: number;
  name: string;
  set_code?: string;
  collector_number?: string;
}

// Section labels found in deck exports; not cards.
const SECTION_HEADERS = new Set([
  'deck', 'sideboard', 'commander', 'companion', 'maybeboard', // MTG
  'main deck', 'extra deck', 'side deck', // Yugioh
]);

// Collector numbers aren't always digits: "206p", "217★", "DST-40", "2024-5".
// "*" is accepted for ★ (see normalizeCollectorNumber in lib/scryfall.ts).
const COLLECTOR_NUMBER = String.raw`[\w★*-]*`;
const PRINTING_SUFFIX = new RegExp(String.raw`\s*[([]([^)\]]*)[)\]]\s*(${COLLECTOR_NUMBER})\s*$`);
const PRINTING_SUFFIX_STRIP = new RegExp(String.raw`\s*[([][^)\]]*[)\]]\s*${COLLECTOR_NUMBER}\s*$`);

/**
 * Parses pasted decklist text. Per line:
 *   "4x Lightning Bolt", "4 Lightning Bolt", "4, Lightning Bolt"
 *   "4 Lightning Bolt (M10) 146"  - set/collector number captured (MTG only)
 *   "1 Namor, Atlantean King"     - commas inside a name are kept
 * Blank lines, "//" or "#" comments, and section headers are skipped.
 */
export function parseBulkList(text: string): ParsedBulkLine[] {
  const lines = text.split(/\r?\n/);
  const parsed: ParsedBulkLine[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line || line.startsWith('//') || line.startsWith('#')) continue;
    if (SECTION_HEADERS.has(line.toLowerCase().replace(/:$/, ''))) continue;

    // CSV style is only recognized when the comma directly follows the quantity.
    const csvMatch = line.match(/^(\d+)\s*,\s*(.+)$/);
    if (csvMatch) {
      const qty = parseInt(csvMatch[1], 10);
      const namePart = csvMatch[2].trim().replace(/^["']|["']$/g, '');

      if (Number.isFinite(qty) && qty > 0 && namePart) {
        parsed.push({ raw: line, quantity: qty, name: namePart });
        continue;
      }
    }

    const match = line.match(/^(\d+)\s*[xX]?\s+(.+)$/);
    if (match) {
      const qty = parseInt(match[1], 10);
      const rest = match[2].trim();

      // Trailing "(SET) 123" / "[SET] 123" feeds resolveExactPrinting; the name still matches on its own.
      const printingMatch = rest.match(PRINTING_SUFFIX);
      const name = rest.replace(PRINTING_SUFFIX_STRIP, '').trim();
      const set_code = printingMatch?.[1]?.trim() || undefined;
      const collector_number = printingMatch?.[2]?.trim() || undefined;

      if (Number.isFinite(qty) && qty > 0 && name) {
        parsed.push({ raw: line, quantity: qty, name, set_code, collector_number });
      }
    }
  }

  return parsed;
}
