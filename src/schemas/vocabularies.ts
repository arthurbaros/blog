/** Vocabulaires contrôlés `tags.yml` et `plateformes.yml` (SPEC §4.6). */
import { z } from 'zod';
import { KEBAB_SLUG_RE } from './primitives';
import { WORK_TYPES } from './types';

const slug = z.string().regex(KEBAB_SLUG_RE, 'slug kebab-case attendu');

export const tagsSchema = z.record(
  slug,
  z.strictObject({ label: z.string().min(1), description: z.string().optional() }),
);

/** Une liste fermée de plateformes par type ; un type absent n'a aucune plateforme. */
export const platformsSchema = z.partialRecord(z.enum(WORK_TYPES), z.record(slug, z.string().min(1)));

export type Tags = z.infer<typeof tagsSchema>;
export type Platforms = z.infer<typeof platformsSchema>;
