/**
 * Briques Zod communes (SPEC §4). Module pur : importé par `src/content.config.ts`
 * et par le script de validation, sans dépendance à Astro.
 *
 * Le frontmatter est lu avec le `yaml` d'Astro (`schema: core` + tag `timestamp`) :
 * `2026-12-20` arrive en `Date`, `2026-12` en chaîne, `2026` en nombre.
 */
import { z } from 'zod';

const PARTIAL_DATE_RE = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/;
const FULL_DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const RANGE_RE = /^\d+(-\d+)?(\s*,\s*\d+(-\d+)?)*$/;

/** Slug de fiche : `titre-annee`, kebab-case ASCII. */
export const WORK_SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*-\d{4}$/;
/** Slug kebab-case ASCII générique (fiches enfants libres, listes, tags). */
export const KEBAB_SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** Slugs d'enfant dont le titre se déduit : saison `sNN`, tome `tNN` / `tNNN`. */
export const DERIVED_TITLE_CHILD_RE = /^(s\d{2}|t\d{2,3})$/;

function dateToIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Date partielle `YYYY`, `YYYY-MM` ou `YYYY-MM-DD`, normalisée en chaîne. */
export const partialDate = z
  .union([z.int(), z.string(), z.date()])
  .transform((v) => (v instanceof Date ? dateToIso(v) : String(v)))
  .pipe(z.string().regex(PARTIAL_DATE_RE, 'date attendue au format YYYY, YYYY-MM ou YYYY-MM-DD'));

/** Date complète `YYYY-MM-DD`, normalisée en chaîne. */
export const fullDate = z
  .union([z.string(), z.date()])
  .transform((v) => (v instanceof Date ? dateToIso(v) : v))
  .pipe(z.string().regex(FULL_DATE_RE, 'date attendue au format YYYY-MM-DD'));

/** Note entière de 0 à 5 (`0` ≠ absence de note). */
export const rating = z.int().min(0).max(5);

function expandRange(text: string): number[] | undefined {
  const values: number[] = [];
  for (const part of text.split(',')) {
    const [from, to = from] = part.trim().split('-').map(Number) as [number, number?];
    if (to < from) return undefined;
    for (let n = from; n <= to; n++) values.push(n);
  }
  return values;
}

/** Plage (`"2"`, `"1-3"`, `"1, 3"`, ou `2` sans guillemets) transformée en `number[]`. */
export const range = z
  .union([z.int().nonnegative(), z.string().regex(RANGE_RE, 'plage attendue, ex. "2", "1-3" ou "1, 3"')])
  .transform((v, ctx) => {
    const values = expandRange(String(v));
    if (values === undefined) {
      ctx.addIssue({ code: 'custom', message: `plage décroissante : "${v}"` });
      return z.NEVER;
    }
    return values;
  });
