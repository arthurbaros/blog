/** Schémas des fiches et fiches enfants (SPEC §4.1–4.3). */
import { z } from 'zod';
import { fullDate, rating } from './primitives';
import { CREATOR_ROLES, WORK_TYPES, type WorkType } from './types';

export const STATUSES = ['wishlist', 'in_progress', 'paused', 'done', 'abandoned'] as const;
export const status = z.enum(STATUSES);

function creator(type: WorkType) {
  return z.strictObject({ name: z.string().min(1), role: z.enum(CREATOR_ROLES[type]) });
}

const count = z.int().nonnegative();

/** Champs propres à chaque type de fiche (§4.2). */
const workSpecificFields = {
  film: { runtime: z.int().positive().optional() },
  serie: { network: z.string().optional(), seasons_count: count.optional() },
  livre: { publisher: z.string().optional() },
  bd: { publisher: z.string().optional(), volumes_count: count.optional(), series_finished: z.boolean().optional() },
  manga: { publisher: z.string().optional(), volumes_count: count.optional(), series_finished: z.boolean().optional() },
  jeu: { developer: z.string().optional(), publisher: z.string().optional() },
} as const;

function commonFields(type: WorkType) {
  return {
    title: z.string().min(1),
    original_title: z.string().min(1).optional(),
    year: z.int(),
    status,
    added: fullDate,
    tags: z.array(z.string()).optional(),
    creators: z.array(creator(type)).optional(),
    rating: rating.optional(),
    liked: z.boolean().optional(),
  };
}

/** Fiche de premier niveau : `<dossier>/<slug>/index.md`. */
export function workSchema<T extends WorkType>(type: T) {
  return z.strictObject({ ...commonFields(type), ...workSpecificFields[type] });
}

/**
 * Fiche enfant : `<dossier>/<slug>/<enfant>/index.md`. Tous les champs sont facultatifs ;
 * l'obligation de `title` pour les enfants `dlc-*` et libres dépend du slug et est
 * vérifiée par `validateContent`.
 */
export function childWorkSchema<T extends WorkType>(type: T) {
  return workSchema(type).partial();
}

export type WorkSchemas = { [T in WorkType]: ReturnType<typeof workSchema<T>> };
export const workSchemas = Object.fromEntries(WORK_TYPES.map((t) => [t, workSchema(t)])) as WorkSchemas;
