/**
 * Lecture du frontmatter YAML avec les mêmes réglages qu'Astro
 * (`@astrojs/internal-helpers/yaml` : schéma `core`, tag `timestamp`, `merge`),
 * pour que le script de validation voie exactement les valeurs que voient les collections.
 */
import { parseDocument } from 'yaml';

const FRONTMATTER_RE = /(?:^\uFEFF?|^\s*\n)---([\s\S]*?\n)---/;

export function parseYaml(source: string): unknown {
  const document = parseDocument(source, { customTags: ['timestamp'], merge: true, schema: 'core' });
  const [error] = document.errors;
  if (error) throw error;
  return document.toJS() ?? undefined;
}

/** Frontmatter d'un fichier Markdown (`{}` s'il n'y en a pas). */
export function parseFrontmatter(markdown: string): unknown {
  const raw = FRONTMATTER_RE.exec(markdown)?.[1];
  if (raw === undefined) return {};
  return parseYaml(raw) ?? {};
}
