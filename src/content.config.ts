/**
 * Collections Astro (SPEC §10) : une par type de fiche (enfants inclus), une pour les entrées,
 * une pour les listes, toutes lues sous `CONTENT_DIR` avec le loader `glob`.
 *
 * Les schémas viennent de `src/schemas/` (module pur, partagé avec `npm run validate`).
 * Ici ils sont volontairement plus permissifs que le script de validation :
 * - fiches : union fiche de premier niveau | fiche enfant (le loader ne dit pas si un fichier est un enfant) ;
 * - entrées : union des schémas d'entrée des 6 types (le type se déduit de l'id, `films/…`, `series/…`).
 * La validation stricte par type et les règles transverses (tags, plateformes, références de listes,
 * slugs, profondeur) sont faites par `npm run validate`.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { contentDir } from './content-dir';
import {
  childWorkSchema,
  entrySchema,
  LISTS_FOLDER,
  listSchema,
  LOG_FOLDER,
  TYPE_FOLDERS,
  workSchema,
  type WorkType,
} from './schemas';

const root = contentDir();

/** Id = chemin relatif sans `/index.md` ni `.md`, ex. `the-wire-2002/s02` ou `films/dune-2021/log/2026-12-20`. */
const pathId = ({ entry }: { entry: string }) => entry.replace(/(\/index)?\.md$/, '');

function works<T extends WorkType>(type: T) {
  return defineCollection({
    loader: glob({
      base: `${root}/${TYPE_FOLDERS[type]}`,
      pattern: ['*/index.md', '*/*/index.md', `!**/${LOG_FOLDER}/**`],
      generateId: pathId,
    }),
    schema: z.union([workSchema(type), childWorkSchema(type)]),
  });
}

const typeFolders = Object.values(TYPE_FOLDERS).join(',');

export const collections = {
  films: works('film'),
  series: works('serie'),
  livres: works('livre'),
  bd: works('bd'),
  mangas: works('manga'),
  jeux: works('jeu'),
  entrees: defineCollection({
    loader: glob({
      base: root,
      pattern: [`{${typeFolders}}/*/${LOG_FOLDER}/*.md`, `{${typeFolders}}/*/*/${LOG_FOLDER}/*.md`],
      generateId: pathId,
    }),
    schema: z.union([
      entrySchema('film'),
      entrySchema('serie'),
      entrySchema('livre'),
      entrySchema('bd'),
      entrySchema('manga'),
      entrySchema('jeu'),
    ]),
  }),
  listes: defineCollection({
    loader: glob({ base: `${root}/${LISTS_FOLDER}`, pattern: '*.md', generateId: pathId }),
    schema: listSchema,
  }),
};
