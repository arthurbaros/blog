/** Schémas des entrées de journal (SPEC §4.4). */
import { z } from 'zod';
import { partialDate, range, rating } from './primitives';
import type { WorkType } from './types';

export const COMPLETIONS = ['principale', 'etendue', 'complete'] as const;

const commonFields = {
  date: partialDate,
  started: partialDate.optional(),
  rating: rating.optional(),
  liked: z.boolean().optional(),
  rewatch: z.boolean().optional(),
  abandoned: z.boolean().optional(),
  /** Slug de `plateformes.yml` pour ce type, vérifié par `validateContent`. */
  platform: z.string().optional(),
};

const entrySpecificFields = {
  film: {},
  serie: { seasons: range.optional(), episodes: range.optional() },
  livre: {},
  bd: { volumes: range.optional() },
  manga: { volumes: range.optional() },
  jeu: { completion: z.enum(COMPLETIONS).optional(), playtime: z.number().nonnegative().optional() },
} as const;

/** Entrée `…/log/*.md` d'une fiche (ou fiche enfant) du type donné. */
export function entrySchema<T extends WorkType>(type: T) {
  return z.strictObject({ ...commonFields, ...entrySpecificFields[type] });
}
