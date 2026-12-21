# SPEC — Journal culturel personnel

Site personnel inspiré de Letterboxd pour consigner films, séries, livres, BD, mangas et jeux vidéo. Un seul utilisateur, site **public en lecture seule**, contenu saisi **à la main** dans des fichiers Markdown. Aucune récupération automatique de données (affiches, métadonnées) : tout vient des fichiers.

Ce document est la source de vérité fonctionnelle. Les décisions marquées 🔧 ont été prises à la rédaction pour combler un détail non tranché : elles sont listées à la fin et ont été **validées le 2026-12-21**, avec trois précisions ajoutées à la relecture (§13).

---

## 1. Vocabulaire

- **Œuvre** : ce qu'on suit (un film, une série, un manga…). Représentée par une **fiche**.
- **Fiche** : le fichier `index.md` d'une œuvre. Porte les métadonnées et le statut.
- **Fiche enfant** : subdivision d'une œuvre (saison, tome, DLC) qui mérite sa propre fiche. Un seul niveau d'imbrication.
- **Entrée** : un visionnage, une lecture ou une partie, consigné dans un fichier du dossier `log/` d'une fiche. Porte la date, la note, la critique.
- **Journal** : l'ensemble des entrées, toutes œuvres confondues, par ordre chronologique.
- **Liste** : sélection d'œuvres de types mélangés, ordonnée ou non.
- **Valeur effective** : valeur affichée d'un champ calculée à partir de la fiche puis, à défaut, du journal (voir §4).

Les clés de frontmatter sont en anglais (code) ; l'interface, les URLs et les dossiers de contenu sont en français.

---

## 2. Types d'œuvres

Six types fixes. Le **type est déduit du dossier** de premier niveau, il n'existe pas de champ `type`.

| Type | Dossier | Libellé « envie » | Libellé « terminé » |
|---|---|---|---|
| `film` | `films/` | À voir | Vu |
| `serie` | `series/` | À voir | Vu |
| `livre` | `livres/` | À lire | Lu |
| `bd` | `bd/` | À lire | Lu |
| `manga` | `mangas/` | À lire | Lu |
| `jeu` | `jeux/` | À jouer | Terminé |

« Animation », « comics », « webtoon », etc. sont des **tags**, pas des types.

---

## 3. Arborescence du contenu

```
content/
  films/
    dune-2021/
      index.md            ← fiche
      cover.jpg           ← facultatif (jpg | png | webp)
      log/
        2026-12-20.md     ← entrée
        2026-12-20-2.md   ← deuxième entrée le même jour
  series/
    the-wire-2002/
      index.md
      cover.webp
      log/…
      s02/                ← fiche enfant
        index.md
        cover.jpg
        log/…
  livres/  bd/  mangas/  jeux/
  listes/
    sagas-sf.md
  tags.yml
  plateformes.yml
```

Règles :
- Slug d'une fiche : `titre-annee` en kebab-case, sans accents (`le-voyage-de-chihiro-2001`). Unique au sein d'un type.
- Slug d'une fiche enfant : `sNN` (saison), `tNN` / `tNNN` (tome), `dlc-<slug>` (DLC), ou `<slug>` libre.
- Une fiche enfant ne peut pas avoir d'enfants (profondeur max : 1).
- Le nom de fichier d'une entrée est une convention du CLI ; **la date fait foi dans le frontmatter**, le nom n'est jamais analysé.
- 🔧 La racine du contenu est configurable par variable d'environnement `CONTENT_DIR` (défaut `content`), pour pouvoir pointer les tests et le dev sur `fixtures/`.

---

## 4. Modèle de données

### 4.1 Fiche — champs communs

| Clé | Type | Requis | Notes |
|---|---|---|---|
| `title` | string | oui (sauf enfant, voir §4.3) | |
| `original_title` | string | non | |
| `year` | int | oui (sauf enfant) | |
| `status` | enum | oui (sauf enfant) | `wishlist \| in_progress \| paused \| done \| abandoned` |
| `added` | date `YYYY-MM-DD` | oui (sauf enfant) | rempli par le CLI |
| `tags` | string[] | non | slugs déclarés dans `tags.yml` |
| `creators` | `{ name, role }[]` | non | `role` parmi les rôles du type (§4.2) |
| `rating` | int 0–5 | non | surcharge la note du journal |
| `liked` | bool | non | surcharge le coup de cœur du journal |

🔧 Le corps Markdown de la fiche est facultatif et rendu dans une section « Notes » de la page.

Libellés de statut : `wishlist` → libellé « envie » du type ; `in_progress` → « En cours » ; `paused` → « En pause » ; `done` → libellé « terminé » du type ; `abandoned` → « Abandonné ».

### 4.2 Fiche — champs propres à chaque type

| Type | Champs | Rôles de `creators` 🔧 |
|---|---|---|
| `film` | `runtime?` (minutes) | `realisation`, `scenario` |
| `serie` | `network?` (studio / chaîne), `seasons_count?` | `creation`, `realisation` |
| `livre` | `publisher?` | `auteur`, `traduction` |
| `bd` | `publisher?`, `volumes_count?`, `series_finished?` | `scenario`, `dessin`, `couleur`, `auteur` |
| `manga` | `publisher?`, `volumes_count?`, `series_finished?` | `scenario`, `dessin`, `auteur` |
| `jeu` | `developer?`, `publisher?` | `direction` |

Un schéma Zod **par type** ; tout champ inconnu est une erreur.

La liste des rôles est un point de départ : elle sera étendue au fil des besoins (un rôle s'ajoute au schéma du type concerné).

### 4.3 Fiche enfant

- Même type que le parent (déduit du chemin).
- Tous les champs sont facultatifs.
- **Héritage** : `original_title`, `year`, `tags`, `creators` et les champs propres au type sont hérités du parent quand absents ; une valeur présente remplace celle du parent.
- **Non hérités** (avis propres à l'enfant) : `status`, `rating`, `liked`, `added`.
- **Titre** : `title` si présent, sinon dérivé du slug — `s02` → « Saison 2 », `t05` → « Tome 5 ». Pour `dlc-*` et les slugs libres, `title` est requis.
- **Libellé d'affichage composé** (journal, listes, cartes) : « Titre du parent — Titre de l'enfant ».

### 4.4 Entrée

| Clé | Type | Requis | Notes |
|---|---|---|---|
| `date` | date partielle | oui | date de fin (ou d'abandon) : `YYYY`, `YYYY-MM` ou `YYYY-MM-DD` |
| `started` | date partielle | non | date de début |
| `rating` | int 0–5 | non | **`0` ≠ absence de note** |
| `liked` | bool | non | |
| `rewatch` | bool | non | relecture / revisionnage / nouvelle partie |
| `abandoned` | bool | non | |
| `platform` | string | non | slug déclaré dans `plateformes.yml` pour ce type |

Champs propres à chaque type :

| Type | Champs |
|---|---|
| `serie` | `seasons?` (plage, ex. `"2"`, `"1-3"`, `"1, 3"`), `episodes?` (plage) |
| `bd`, `manga` | `volumes?` (plage, ex. `"4-7"`) |
| `jeu` | `completion?` (`principale \| etendue \| complete`, libellés « Histoire principale », « Principale + annexes », « 100 % »), `playtime?` (heures, nombre) |
| `film`, `livre` | aucun |

Format des plages : `^\d+(-\d+)?(\s*,\s*\d+(-\d+)?)*$`, transformé en `number[]` par Zod.

Le corps Markdown de l'entrée est la **critique**.

Pas de champ VO/VF, pas de champ `progress` libre.

### 4.5 Liste

`content/listes/<slug>.md` :

```yaml
---
title: Sagas de SF
ordered: true
created: 2026-12-20   # 🔧
updated: 2026-12-20   # 🔧 mis à jour à la main ; sert au tri « listes récemment mises à jour »
items:
  - films/dune-2021
  - ref: films/dune-deuxieme-partie-2024
    comment: Meilleure que le premier.
  - series/the-wire-2002/s02
---
Description de la liste en Markdown.
```

- Un élément est soit une chaîne (chemin), soit `{ ref, comment? }`.
- `ref` est un chemin relatif à `content/`, vers une fiche ou une fiche enfant.
- L'ordre du fichier fait foi. `ordered: true` affiche les numéros.
- Types mélangés autorisés. Un même chemin deux fois dans une liste est une erreur. Un parent et l'une de ses fiches enfants peuvent figurer dans la même liste (ce ne sont pas des doublons).
- `updated` n'est jamais modifié automatiquement (le CLI ne réécrit aucun fichier) : il est mis à jour à la main lors d'une modification de la liste.

### 4.6 Vocabulaires contrôlés

`tags.yml` :
```yaml
animation:
  label: Animation
science-fiction:
  label: Science-fiction
  description: facultatif
```

`plateformes.yml` (une liste fermée par type) :
```yaml
film:
  cinema: Cinéma
  netflix: Netflix
serie:
  netflix: Netflix
livre:
  papier: Papier
  liseuse: Liseuse
bd:
  papier: Papier
manga:
  papier: Papier
jeu:
  ps5: PS5
  switch: Switch
  pc: PC
```

### 4.7 Exemples

Fiche film :
```yaml
---
title: Dune
year: 2021
status: done
added: 2026-12-20
tags: [science-fiction]
creators:
  - { name: Denis Villeneuve, role: realisation }
runtime: 155
---
```

Entrée manga :
```yaml
---
date: 2026-12-20
started: 2026-12-02
rating: 4
liked: true
platform: papier
volumes: "4-7"
---
Critique en Markdown…
```

Entrée jeu :
```yaml
---
date: 2026-11
rating: 0
platform: switch
completion: principale
playtime: 42
---
```

---

## 5. Règles de dérivation

Ces règles vivent dans une couche domaine pure (sans dépendance à Astro) et sont **couvertes par des tests unitaires**.

- **Ordre des dates partielles** : comparaison sur la clé `YYYY-MM-DD` où les parties manquantes valent `00`. Ainsi `2015` < `2015-06` < `2015-06-12`.
- **Dernière entrée** d'une fiche : entrée de plus grande `date` ; à égalité, ordre du nom de fichier.
- **Note effective** : `rating` de la fiche si défini ; sinon `rating` de l'entrée la plus récente qui en a un ; sinon aucune.
- **Coup de cœur effectif** : `liked` de la fiche si défini ; sinon `liked` de l'entrée la plus récente qui le définit ; sinon `false`.
- 🔧 Les entrées d'une fiche enfant **ne remontent pas** dans la note ou le coup de cœur effectifs du parent ; elles sont seulement affichées sur la page du parent.
- **Affichage des dates** (fr-FR) : `2015` → « 2015 » ; `2015-06` → « juin 2015 » ; `2026-12-20` → « 20 décembre 2026 ».
- **Créateurs** : page par nom, slug = `slugify(name)`. Les homonymes sont fusionnés (accepté).

---

## 6. Validation

Une commande unique `npm run validate` exécute toutes les vérifications, affiche erreurs et avertissements, et sort en échec s'il y a au moins une erreur. Elle tourne aussi au build et en pre-commit (avec `astro check`).

**Erreurs** (bloquantes) :
- frontmatter non conforme au schéma du type (champ inconnu, type invalide, note hors 0–5 ou non entière) ;
- tag absent de `tags.yml` ; plateforme absente de `plateformes.yml` pour ce type ; rôle de créateur hors liste du type ;
- référence de liste qui ne mène à aucune fiche ; même chemin présent deux fois dans une liste ;
- fiche enfant à profondeur > 1 ; enfant `dlc-*` ou libre sans `title` ;
- slug de fiche ne respectant pas la convention ;
- dossier `log/` contenant un fichier non `.md`.

**Avertissements** (non bloquants) — incohérences statut / journal :
- `wishlist` avec au moins une entrée ;
- `done` dont la dernière entrée est `abandoned` ;
- `abandoned` dont la dernière entrée n'est pas `abandoned`.

---

## 7. CLI de saisie

Scripts Node dans `scripts/`, sans dépendance au serveur Astro. Aucun ne réécrit un fichier existant.

| Commande | Effet |
|---|---|
| `npm run new -- <type> "<titre>" <année> [--status <statut>]` | Crée `content/<dossier>/<slug>/index.md` avec le frontmatter du type pré-rempli, `added` = aujourd'hui, `status` = `wishlist` par défaut. |
| `npm run new -- --parent <chemin> <slug> [--title "<titre>"]` | Crée une fiche enfant `content/<chemin>/<slug>/index.md`. |
| `npm run log -- <chemin>` | Crée `content/<chemin>/log/<aujourd'hui>.md` (suffixe `-2`, `-3`… si besoin) avec `date` = aujourd'hui et les champs propres au type, commentés. |
| 🔧 `npm run list -- "<titre>" [--ordered]` | Crée `content/listes/<slug>.md` avec `created` et `updated` = aujourd'hui. |

Chaque commande affiche le chemin créé. `<type>` accepte les identifiants de §2.

Pre-commit (**lefthook**) : `npm run validate` + `astro check`.

---

## 8. Pages et routes

Toutes les URLs internes passent par `import.meta.env.BASE_URL` (le site peut être servi sous un sous-chemin GitHub Pages).

| Route | Contenu |
|---|---|
| `/` | Accueil : « En cours » (fiches et enfants `in_progress`), « Activité récente » (10 dernières entrées), « Listes » (🔧 5 dernières par `updated`). |
| `/journal/` | Toutes les entrées (parents et enfants), décroissant, groupées par mois. Les dates `YYYY` seules sont groupées sous « 2015 (date imprécise) ». 🔧 Une page par année : `/journal/` = année de l'entrée la plus récente (et non l'année calendaire au moment du build, le site étant statique) + navigation vers `/journal/<année>/`. |
| `/catalogue/` | Toutes les fiches de premier niveau, tous types. |
| `/films/`, `/series/`, `/livres/`, `/bd/`, `/mangas/`, `/jeux/` | Catalogue pré-filtré sur un type. |
| `/<dossier>/<slug>/` | Fiche. |
| `/<dossier>/<slug>/<enfant>/` | Fiche enfant. |
| `/listes/` | Index des listes. |
| `/listes/<slug>/` | Liste : description, puis éléments (numérotés si `ordered`) avec commentaire. |
| `/envies/` | Fiches `wishlist`, triées par `added` décroissant. |
| `/coups-de-coeur/` | Fiches dont le coup de cœur effectif est vrai. |
| `/createurs/<slug>/` | Œuvres d'un créateur, groupées par rôle. |
| `/tags/`, `/tags/<slug>/` | Index des tags ; œuvres d'un tag. |

**Fiches enfants** : n'ont pas de carte dans le catalogue, les envies, les coups de cœur, les pages tags ou créateurs. Elles apparaissent sur la page du parent (grille « Saisons / Tomes / Extensions »), dans le journal, l'accueil et les listes, avec le libellé composé.

**Page fiche** :
- cover au ratio d'origine (ou vignette générée) ;
- titre, titre original, année, type (icône + libellé), créateurs (liens), champs propres au type, tags (liens), statut ;
- note et coup de cœur effectifs ;
- notes (corps de la fiche) ;
- grille des fiches enfants ;
- entrées de la fiche (et de ses enfants, avec leur libellé), décroissantes, critique rendue en Markdown ; chaque entrée a une ancre ciblée depuis le journal : `#<nom-de-fichier>` pour une entrée de la fiche, `#<slug-enfant>-<nom-de-fichier>` pour une entrée d'une fiche enfant (ex. `#s02-2026-12-20`), afin d'éviter les collisions ;
- 🔧 « Dans les listes » : listes qui contiennent cette fiche.

🔧 Pas de page dédiée par entrée en v1.

**Catalogue — filtres et tris** :
- rendu initial statique complet (fonctionne sans JS) ;
- un îlot JS filtre et trie côté client à partir d'un index produit au build (JSON ou `data-*` sur les cartes, au choix de l'implémentation) ;
- état synchronisé dans l'URL (`?type=manga&statut=done&tag=animation&note=4&coeur=1&tri=note`) ;
- filtres : type, statut, tag, note effective, coup de cœur effectif ;
- tris : titre, année, note effective, date de la dernière entrée, date d'ajout (`added`).

---

## 9. Interface

- **Sobre, en niveaux de gris uniquement**, sans reprendre les couleurs de Letterboxd. Aucune couleur d'accent.
- Thème clair et sombre selon `prefers-color-scheme`, sans sélecteur.
- Types distingués par une petite icône SVG monochrome et un libellé discret.
- **Étoiles** : 5 positions, gris foncé. Note `n` → `n` pleines + `5 − n` vides. Note `0` → 5 vides. Pas de note → rien.
- **Coup de cœur** : icône monochrome. **Revisionnage / relecture** et **abandon** : icônes monochromes dans le journal.
- **Grilles de covers en rangées justifiées** (hauteur de rangée fixe, largeurs proportionnelles au ratio, ordre de lecture gauche → droite), en CSS pur :
  - chaque carte : `flex-grow: <w/h>` et `flex-basis: calc(var(--row-height) * <w/h>)` ;
  - image `width: 100%`, ratio d'origine conservé, jamais recadrée ;
  - dernière rangée non étirée (élément de remplissage final à `flex-grow` très grand) ;
  - dimensions des images lues au build via `astro:assets`.
- **Vignette sans cover** : ratio 2:3, fond gris, titre, année, icône du type.
- Images optimisées par `astro:assets` (formats modernes, `srcset`).
- Interface et dates en français.

---

## 10. Stack et déploiement

- **Astro** (dernière version stable), sortie statique, content collections avec loader `glob` et schémas Zod. 🔧 Une collection par type de fiche, une pour les entrées, une pour les listes.
- TypeScript strict.
- Tests unitaires de la couche domaine (Vitest).
- **Un seul dépôt public**, déployé sur **GitHub Pages** via GitHub Actions (action officielle `withastro/action`) à chaque push sur `main`. Le workflow exécute `npm run validate` avant le build.
- Configurer `site` et `base` dans `astro.config` selon le nom du dépôt.

---

## 11. Hors périmètre v1

Statistiques / bilan de l'année, recherche, flux RSS, formulaires web de saisie, contenu privé, multi-utilisateur, import de données, récupération automatique de métadonnées ou d'images, pages studios / éditeurs, champ VO/VF.

---

## 12. Plan de livraison

Chaque jalon se termine quand **tous** ses critères sont vrais.

1. **Socle et schémas** — projet Astro, `CONTENT_DIR`, collections et schémas Zod des 6 types, entrées, listes, `tags.yml`, `plateformes.yml` ; jeu de `fixtures/` couvrant chaque type, une fiche enfant de chaque sorte, des dates partielles, une liste ordonnée et une non ordonnée.
   *Terminé quand* : `npm run validate` passe sur les fixtures valides et échoue, avec un message qui nomme le fichier, sur un fixture invalide pour **chaque** erreur listée en §6 ; chaque avertissement de §6 est déclenché par un fixture.
2. **Couche domaine** — héritage enfant, titres dérivés, libellés composés, dates partielles (tri et affichage), dernière entrée, note et coup de cœur effectifs, libellés de statut.
   *Terminé quand* : chaque règle de §4.3 et §5 a au moins un test Vitest, et tous passent.
3. **CLI** — `new`, `new --parent`, `log`, `list` ; pre-commit.
   *Terminé quand* : chaque commande crée un fichier qui passe `npm run validate` sans modification, refuse d'écraser un fichier existant, et le pre-commit bloque un commit contenant une erreur.
4. **Pages** — toutes les routes de §8, rendu statique.
   *Terminé quand* : `astro build` sur les fixtures génère chaque route de §8, et chaque lien interne de chaque page générée mène à une page existante (vérification automatisée sur `dist/`).
5. **Catalogue interactif** — îlot filtres et tris, état dans l'URL.
   *Terminé quand* : chaque filtre et chaque tri de §8 fonctionne seul et combiné, une URL avec paramètres restaure l'état, et la page reste complète sans JS.
6. **Interface** — thème gris clair/sombre, rangées justifiées, vignettes, icônes, étoiles.
   *Terminé quand* : chaque point de §9 est visible sur les fixtures dans les deux thèmes, y compris une note `0`, une fiche sans note, une cover très large et une très haute dans la même rangée.
7. **Déploiement** — workflow GitHub Pages.
   *Terminé quand* : un push sur `main` publie le site, toutes les URLs fonctionnent sous le `base` configuré, et un contenu invalide fait échouer le workflow avant le build.

---

## 13. Décisions prises à la rédaction (🔧)

Toutes validées le 2026-12-21.

1. Racine du contenu configurable par `CONTENT_DIR`.
2. Corps de la fiche = « Notes » facultatives.
3. Rôles de créateurs par type (§4.2), liste étendue au fil des besoins.
4. `created` / `updated` sur les listes (`updated` maintenu à la main), et commande `npm run list`.
5. Les entrées d'un enfant ne comptent pas dans la note / le coup de cœur effectifs du parent.
6. Journal paginé par année ; `/journal/` ouvre sur l'année de l'entrée la plus récente.
7. 5 listes sur l'accueil.
8. Pas de page par entrée ; ancre sur la page fiche, préfixée par le slug de l'enfant pour les entrées d'une fiche enfant.
9. Section « Dans les listes » sur la page fiche.
10. Une collection Astro par type de fiche.
