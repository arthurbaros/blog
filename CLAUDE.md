# Journal culturel — notes pour Claude Code

La spec fonctionnelle complète est dans [`docs/SPEC.md`](docs/SPEC.md) : **elle fait foi**. Le travail est découpé en 7 jalons (SPEC §12), un par issue GitHub.

## Conventions

- Clés de frontmatter en **anglais** ; interface, URLs et dossiers de contenu en **français**.
- Le **type d'une œuvre est déduit du dossier** de premier niveau (`films/`, `series/`, `livres/`, `bd/`, `mangas/`, `jeux/`) : il n'y a pas de champ `type`.
- Tout champ inconnu est une erreur : les schémas Zod sont stricts (`z.strictObject`).
- La racine du contenu vient de la variable d'environnement `CONTENT_DIR` (défaut `content`), lue par `src/content-dir.ts`. Les tests et le dev pointent sur `fixtures/…`.

## Commandes

```sh
npm test                                     # Vitest
npm run validate                             # valide CONTENT_DIR (défaut content/)
CONTENT_DIR=fixtures/valid npm run validate
CONTENT_DIR=fixtures/valid npx astro build
npx astro check
```

## Organisation

- `src/schemas/` : schémas Zod et constantes des types (dossiers, rôles). Module **pur**, sans dépendance à Astro : il importe `zod` directement, et il est partagé par `src/content.config.ts` et le script de validation.
- `src/domain/` : règles pures (dates partielles, dernière entrée…), testées avec Vitest. Le jalon 2 y ajoutera l'héritage et les valeurs effectives.
- `src/content.config.ts` : collections Astro (loader `glob`).
- `scripts/validate.ts` : adaptateur CLI de `scripts/lib/validate-content.ts` (`validateContent(dir) → { errors, warnings }`, chaque problème avec `file`, `code`, `message`).
- `fixtures/valid/` : contenu complet et valide (aucune erreur, aucun avertissement).
- `fixtures/invalid/<code>/` : un dossier par erreur de SPEC §6, valide en tout point sauf l'erreur visée ; le nom du dossier est le `code` attendu.
- `fixtures/warnings/<code>/` : un dossier par avertissement.

## Collections Astro

- Une collection par type de fiche (`films`, `series`, `livres`, `bd`, `mangas`, `jeux`), enfants inclus. Id = chemin sous le dossier du type sans `/index.md` (`the-wire-2002`, `the-wire-2002/s02`). Schéma : union fiche | fiche enfant, car le loader ne dit pas si un fichier est un enfant.
- `entrees` : toutes les entrées `…/log/*.md`. Id = chemin complet sans `.md` (`series/the-wire-2002/s02/log/2026-12-20`), dont le premier segment donne le type. Schéma : union des schémas d'entrée des 6 types.
- `listes` : `listes/*.md`, id = slug.
- Les collections sont donc **plus permissives** que `npm run validate`, qui fait la validation stricte par type et les règles transverses (tags, plateformes, références de listes, slugs, profondeur, titres d'enfants). Toujours lancer `npm run validate`.

## Frontmatter et YAML

Le script lit le YAML avec les mêmes réglages qu'Astro (`scripts/lib/frontmatter.ts`) : `2026-12-20` arrive en `Date`, `2026-12` en chaîne, `2026` en nombre. Les schémas acceptent ces trois formes et normalisent les dates en chaînes (`YYYY`, `YYYY-MM`, `YYYY-MM-DD`). Les plages (`"1-3"`, `"1, 3"`, ou `2` sans guillemets) deviennent des `number[]`.

## Ajouter un rôle de créateur ou un champ

- Rôle : `CREATOR_ROLES` dans `src/schemas/types.ts`.
- Champ de fiche : `workSpecificFields` dans `src/schemas/work.ts` ; champ d'entrée : `entrySpecificFields` dans `src/schemas/entry.ts`. Mettre à jour `docs/SPEC.md` et `fixtures/valid/`.
