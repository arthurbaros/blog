/** Les six types d'œuvres (SPEC §2) : dossier de contenu et rôles de créateurs (§4.2). */

export const WORK_TYPES = ['film', 'serie', 'livre', 'bd', 'manga', 'jeu'] as const;
export type WorkType = (typeof WORK_TYPES)[number];

export const TYPE_FOLDERS = {
  film: 'films',
  serie: 'series',
  livre: 'livres',
  bd: 'bd',
  manga: 'mangas',
  jeu: 'jeux',
} as const satisfies Record<WorkType, string>;

/** Rôles autorisés dans `creators`, par type. Liste à étendre au fil des besoins. */
export const CREATOR_ROLES = {
  film: ['realisation', 'scenario'],
  serie: ['creation', 'realisation'],
  livre: ['auteur', 'traduction'],
  bd: ['scenario', 'dessin', 'couleur', 'auteur'],
  manga: ['scenario', 'dessin', 'auteur'],
  jeu: ['direction'],
} as const satisfies Record<WorkType, readonly [string, ...string[]]>;

export const LISTS_FOLDER = 'listes';
export const LOG_FOLDER = 'log';

/** Type déduit du dossier de premier niveau, ou `undefined` si ce n'est pas un dossier de type. */
export function typeFromFolder(folder: string): WorkType | undefined {
  return WORK_TYPES.find((type) => TYPE_FOLDERS[type] === folder);
}
