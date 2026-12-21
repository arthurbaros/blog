/**
 * Dates partielles (`YYYY`, `YYYY-MM`, `YYYY-MM-DD`) et « dernière entrée » (SPEC §5).
 * Module pur, sans dépendance à Astro.
 */

/** Clé de tri `YYYY-MM-DD` où les parties manquantes valent `00`. */
export function partialDateKey(date: string): string {
  const [year, month = '00', day = '00'] = date.split('-');
  return `${year}-${month}-${day}`;
}

export function comparePartialDates(a: string, b: string): number {
  const ka = partialDateKey(a);
  const kb = partialDateKey(b);
  return ka < kb ? -1 : ka > kb ? 1 : 0;
}

/**
 * Compare deux noms de fichier d'entrée, extension `.md` retirée, pour que
 * `2026-12-20.md` passe avant `2026-12-20-2.md`.
 */
function compareFilenames(a: string, b: string): number {
  const na = a.replace(/\.md$/, '');
  const nb = b.replace(/\.md$/, '');
  return na < nb ? -1 : na > nb ? 1 : 0;
}

export interface DatedEntry {
  date: string;
  filename: string;
}

/** Ordre chronologique croissant : date, puis nom de fichier. */
export function compareEntries(a: DatedEntry, b: DatedEntry): number {
  return comparePartialDates(a.date, b.date) || compareFilenames(a.filename, b.filename);
}

/** Entrée de plus grande `date` ; à égalité, la dernière dans l'ordre des noms de fichier. */
export function latestEntry<T extends DatedEntry>(entries: readonly T[]): T | undefined {
  let latest: T | undefined;
  for (const entry of entries) {
    if (latest === undefined || compareEntries(entry, latest) > 0) latest = entry;
  }
  return latest;
}
