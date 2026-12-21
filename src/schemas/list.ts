/** Schéma des listes `listes/<slug>.md` (SPEC §4.5). */
import { z } from 'zod';
import { fullDate } from './primitives';

/** Chemin relatif à la racine du contenu, vers une fiche ou une fiche enfant. */
const ref = z.string().min(1);

export const listItem = z.union([ref, z.strictObject({ ref, comment: z.string().optional() })]);

export const listSchema = z.strictObject({
  title: z.string().min(1),
  ordered: z.boolean(),
  created: fullDate,
  updated: fullDate,
  items: z.array(listItem),
});

export type ListItem = z.infer<typeof listItem>;

/** Chemin visé par un élément de liste. */
export function itemRef(item: ListItem): string {
  return typeof item === 'string' ? item : item.ref;
}
