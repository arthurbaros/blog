/**
 * Validation du dossier de contenu (SPEC §6). Fonction pure côté résultat :
 * elle lit `dir` et renvoie erreurs et avertissements, sans rien afficher.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { z } from 'zod';
import { latestEntry } from '../../src/domain/dates';
import {
  childWorkSchema,
  DERIVED_TITLE_CHILD_RE,
  entrySchema,
  itemRef,
  KEBAB_SLUG_RE,
  LISTS_FOLDER,
  listSchema,
  LOG_FOLDER,
  platformsSchema,
  tagsSchema,
  TYPE_FOLDERS,
  typeFromFolder,
  WORK_SLUG_RE,
  workSchema,
  type Tags,
  type WorkType,
} from '../../src/schemas';
import { parseFrontmatter, parseYaml } from './frontmatter';

export type ErrorCode =
  | 'unknown-field'
  | 'invalid-type'
  | 'rating-out-of-range'
  | 'rating-not-integer'
  | 'unknown-tag'
  | 'unknown-platform'
  | 'unknown-role'
  | 'broken-list-ref'
  | 'duplicate-list-ref'
  | 'child-too-deep'
  | 'child-missing-title'
  | 'invalid-slug'
  | 'log-non-markdown'
  | 'missing-index'
  | 'unreadable-file'
  | 'invalid-vocabulary';

export type WarningCode =
  | 'wishlist-with-entries'
  | 'done-but-last-abandoned'
  | 'abandoned-but-last-not-abandoned'
  | 'unknown-folder';

export interface Problem<Code extends string> {
  /** Chemin du fichier (ou dossier) en cause, préfixé par `dir`. */
  file: string;
  code: Code;
  message: string;
}

export interface ValidationResult {
  errors: Problem<ErrorCode>[];
  warnings: Problem<WarningCode>[];
}

const TAGS_FILE = 'tags.yml';
const PLATFORMS_FILE = 'plateformes.yml';
const INDEX_FILE = 'index.md';

interface LoggedEntry {
  date: string;
  filename: string;
  abandoned: boolean;
}

export function validateContent(dir: string): ValidationResult {
  const errors: Problem<ErrorCode>[] = [];
  const warnings: Problem<WarningCode>[] = [];
  const at = (...parts: string[]) => join(dir, ...parts);
  const error = (file: string, code: ErrorCode, message: string) => errors.push({ file, code, message });
  const warn = (file: string, code: WarningCode, message: string) => warnings.push({ file, code, message });

  /** Lit un fichier YAML ou Markdown ; `undefined` (et une erreur) s'il est illisible. */
  function read(file: string, parse: (text: string) => unknown): unknown {
    try {
      return parse(readFileSync(file, 'utf8'));
    } catch (cause) {
      error(file, 'unreadable-file', `YAML illisible : ${(cause as Error).message}`);
      return undefined;
    }
  }

  /** Valide `data` contre `schema` et range chaque problème Zod dans son code d'erreur. */
  function check<S extends z.ZodType>(file: string, schema: S, data: unknown): z.output<S> | undefined {
    const result = schema.safeParse(data);
    if (result.success) return result.data;
    for (const issue of result.error.issues) {
      const [code, message] = describeIssue(issue, data);
      error(file, code, message);
    }
    return undefined;
  }

  // --- Vocabulaires
  const tags = readVocabulary(TAGS_FILE, tagsSchema) ?? {};
  const platforms = readVocabulary(PLATFORMS_FILE, platformsSchema) ?? {};

  function readVocabulary<S extends typeof tagsSchema | typeof platformsSchema>(name: string, schema: S) {
    const file = at(name);
    if (!existsSync(file)) {
      error(file, 'invalid-vocabulary', `fichier ${name} manquant`);
      return undefined;
    }
    const data = read(file, parseYaml) ?? {};
    const result = schema.safeParse(data);
    if (!result.success) {
      for (const issue of result.error.issues) {
        error(file, 'invalid-vocabulary', `${formatPath(issue.path)} : ${issue.message}`);
      }
      return undefined;
    }
    return result.data as z.output<S>;
  }

  function checkTags(file: string, workTags: readonly string[] | undefined, known: Tags) {
    for (const tag of workTags ?? []) {
      if (!(tag in known)) error(file, 'unknown-tag', `tag « ${tag} » absent de ${TAGS_FILE}`);
    }
  }

  // --- Fiches, fiches enfants et entrées
  const workPaths = new Set<string>();

  for (const name of listDir(dir)) {
    const path = at(name);
    if (!isDir(path)) continue;
    const type = typeFromFolder(name);
    if (type) validateTypeFolder(type);
    else if (name !== LISTS_FOLDER)
      warn(path, 'unknown-folder', `dossier inconnu : attendu ${Object.values(TYPE_FOLDERS).join(', ')} ou ${LISTS_FOLDER}`);
  }

  function validateTypeFolder(type: WorkType) {
    const folder = TYPE_FOLDERS[type];
    for (const slug of listDir(at(folder))) {
      const workDir = at(folder, slug);
      if (!isDir(workDir)) continue;
      if (!WORK_SLUG_RE.test(slug)) {
        error(workDir, 'invalid-slug', `slug de fiche « ${slug} » invalide : attendu titre-annee en kebab-case ASCII (ex. le-voyage-de-chihiro-2001)`);
      }
      validateWork(type, [folder, slug], false);
    }
  }

  function validateWork(type: WorkType, segments: string[], isChild: boolean) {
    const workDir = at(...segments);
    const indexFile = join(workDir, INDEX_FILE);
    const slug = segments.at(-1)!;
    workPaths.add(segments.join('/'));

    let status: string | undefined;
    if (!existsSync(indexFile)) {
      error(workDir, 'missing-index', `fiche sans ${INDEX_FILE}`);
    } else {
      const frontmatter = read(indexFile, parseFrontmatter);
      if (frontmatter !== undefined) {
        const work = check(indexFile, isChild ? childWorkSchema(type) : workSchema(type), frontmatter);
        if (work) {
          checkTags(indexFile, work.tags, tags);
          status = work.status;
          if (isChild && !DERIVED_TITLE_CHILD_RE.test(slug) && work.title === undefined) {
            error(indexFile, 'child-missing-title', `fiche enfant « ${slug} » sans title : requis pour un DLC (dlc-*) ou un slug libre`);
          }
        }
      }
    }

    if (isChild && !DERIVED_TITLE_CHILD_RE.test(slug) && !KEBAB_SLUG_RE.test(slug)) {
      error(workDir, 'invalid-slug', `slug de fiche enfant « ${slug} » invalide : attendu sNN, tNN, tNNN, dlc-<slug> ou un slug kebab-case`);
    }

    const entries = validateLog(type, segments);
    if (status) checkStatus(indexFile, status, entries);

    for (const name of listDir(workDir)) {
      const sub = join(workDir, name);
      if (name === LOG_FOLDER || !isDir(sub)) continue;
      if (isChild) {
        const nested = existsSync(join(sub, INDEX_FILE)) ? join(sub, INDEX_FILE) : sub;
        error(nested, 'child-too-deep', `une fiche enfant ne peut pas avoir d'enfant (profondeur max 1)`);
      } else {
        validateWork(type, [...segments, name], true);
      }
    }
  }

  function validateLog(type: WorkType, segments: string[]): LoggedEntry[] {
    const logDir = at(...segments, LOG_FOLDER);
    const entries: LoggedEntry[] = [];
    if (!isDir(logDir)) return entries;
    const known = platforms[type] ?? {};
    for (const filename of listDir(logDir)) {
      const file = join(logDir, filename);
      if (!filename.endsWith('.md')) {
        error(file, 'log-non-markdown', `le dossier ${LOG_FOLDER}/ ne doit contenir que des entrées .md`);
        continue;
      }
      const frontmatter = read(file, parseFrontmatter);
      if (frontmatter === undefined) continue;
      const entry = check(file, entrySchema(type), frontmatter);
      if (!entry) continue;
      if (entry.platform !== undefined && !(entry.platform in known)) {
        error(file, 'unknown-platform', `plateforme « ${entry.platform} » absente de ${PLATFORMS_FILE} pour le type ${type}`);
      }
      entries.push({ date: entry.date, filename, abandoned: entry.abandoned === true });
    }
    return entries;
  }

  function checkStatus(file: string, status: string, entries: LoggedEntry[]) {
    const last = latestEntry(entries);
    if (status === 'wishlist' && entries.length > 0) {
      warn(file, 'wishlist-with-entries', `statut wishlist alors que le journal contient ${entries.length} entrée(s)`);
    } else if (status === 'done' && last?.abandoned) {
      warn(file, 'done-but-last-abandoned', `statut done alors que la dernière entrée (${last.filename}) est abandoned`);
    } else if (status === 'abandoned' && last && !last.abandoned) {
      warn(file, 'abandoned-but-last-not-abandoned', `statut abandoned alors que la dernière entrée (${last.filename}) n'est pas abandoned`);
    }
  }

  // --- Listes (après les fiches : les références doivent toutes être connues)
  for (const filename of listDir(at(LISTS_FOLDER))) {
    if (!filename.endsWith('.md')) continue;
    const file = at(LISTS_FOLDER, filename);
    const frontmatter = read(file, parseFrontmatter);
    if (frontmatter === undefined) continue;
    const list = check(file, listSchema, frontmatter);
    if (!list) continue;
    const seen = new Set<string>();
    for (const item of list.items) {
      const ref = itemRef(item);
      if (!workPaths.has(ref)) error(file, 'broken-list-ref', `référence « ${ref} » : aucune fiche à ce chemin`);
      if (seen.has(ref)) error(file, 'duplicate-list-ref', `référence « ${ref} » présente deux fois dans la liste`);
      seen.add(ref);
    }
  }

  return { errors, warnings };
}

/** Code d'erreur et message pour un problème Zod sur un frontmatter. */
function describeIssue(issue: z.core.$ZodIssue, data: unknown): [ErrorCode, string] {
  const where = formatPath(issue.path);
  if (issue.code === 'unrecognized_keys') {
    const keys = issue.keys.map((k) => `« ${k} »`).join(', ');
    const scope = issue.path.length ? ` dans ${where}` : '';
    return ['unknown-field', `champ inconnu${scope} : ${keys}`];
  }
  const last = issue.path.at(-1);
  if (issue.path[0] === 'creators' && last === 'role') {
    return ['unknown-role', `${where} : rôle « ${String(valueAt(data, issue.path))} » hors de la liste du type (${issue.message})`];
  }
  if (last === 'rating') {
    const value = valueAt(data, issue.path);
    if (typeof value === 'number' && !Number.isInteger(value)) {
      return ['rating-not-integer', `${where} : note ${value} non entière (attendu un entier de 0 à 5)`];
    }
    if (typeof value === 'number') {
      return ['rating-out-of-range', `${where} : note ${value} hors de 0–5`];
    }
  }
  return ['invalid-type', `${where} : ${issue.message}`];
}

function formatPath(path: readonly PropertyKey[]): string {
  return path.length ? path.map(String).join('.') : '(racine)';
}

function valueAt(data: unknown, path: readonly PropertyKey[]): unknown {
  return path.reduce<unknown>((value, key) => (value as Record<PropertyKey, unknown> | undefined)?.[key], data);
}

function listDir(dir: string): string[] {
  if (!isDir(dir)) return [];
  return readdirSync(dir)
    .filter((name) => !name.startsWith('.'))
    .sort();
}

function isDir(path: string): boolean {
  return existsSync(path) && statSync(path).isDirectory();
}
