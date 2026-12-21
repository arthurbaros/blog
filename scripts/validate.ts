/**
 * `npm run validate` : adaptateur CLI de `validateContent` (SPEC §6).
 * Affiche erreurs et avertissements avec le fichier en cause ; code de sortie 1 s'il y a une erreur.
 */
import { existsSync } from 'node:fs';
import { contentDir } from '../src/content-dir';
import { validateContent, type Problem } from './lib/validate-content';

const dir = contentDir();

if (!existsSync(dir)) {
  console.error(`erreur : dossier de contenu introuvable : ${dir}`);
  process.exit(1);
}

const { errors, warnings } = validateContent(dir);
const line = (label: string, p: Problem<string>) => `${label} ${p.file} [${p.code}] ${p.message}`;

for (const warning of warnings) console.warn(line('avertissement', warning));
for (const error of errors) console.error(line('erreur', error));

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;
console.log(`${dir} : ${plural(errors.length, 'erreur')}, ${plural(warnings.length, 'avertissement')}.`);
process.exit(errors.length > 0 ? 1 : 0);
