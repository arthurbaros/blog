import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { validateContent } from '../scripts/lib/validate-content';

/** Lance `npm run validate` comme en ligne de commande, avec CONTENT_DIR. */
function runValidate(contentDir: string) {
  const result = spawnSync('npm', ['run', '--silent', 'validate'], {
    env: { ...process.env, CONTENT_DIR: contentDir },
    encoding: 'utf8',
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

describe('fixtures/valid', () => {
  it('has no error and no warning', () => {
    const { errors, warnings } = validateContent('fixtures/valid');
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
  });

  it('makes npm run validate exit with 0', () => {
    expect(runValidate('fixtures/valid').status).toBe(0);
  });
});

/** Une erreur par fixture, avec le fichier attendu (SPEC §6). */
const errorCases = [
  ['unknown-field', 'films/dune-2021/index.md'],
  ['invalid-type', 'films/dune-2021/index.md'],
  ['rating-out-of-range', 'films/dune-2021/log/2026-12-20.md'],
  ['rating-not-integer', 'films/dune-2021/log/2026-12-20.md'],
  ['unknown-tag', 'films/dune-2021/index.md'],
  ['unknown-platform', 'films/dune-2021/log/2026-12-20.md'],
  ['unknown-role', 'films/dune-2021/index.md'],
  ['broken-list-ref', 'listes/selection.md'],
  ['duplicate-list-ref', 'listes/selection.md'],
  ['child-too-deep', 'series/the-wire-2002/s02/e01/index.md'],
  ['child-missing-title', 'jeux/hollow-knight-2017/dlc-godmaster/index.md'],
  ['invalid-slug', 'films/blade-runner'],
  ['log-non-markdown', 'films/dune-2021/log/notes.txt'],
] as const;

describe.each(errorCases)('fixtures/invalid/%s', (code, file) => {
  const dir = `fixtures/invalid/${code}`;
  const expectedFile = `${dir}/${file}`;

  it(`reports exactly one ${code} error, on ${file}`, () => {
    const { errors } = validateContent(dir);
    expect(errors.map((e) => ({ code: e.code, file: e.file }))).toEqual([{ code, file: expectedFile }]);
  });

  it('makes npm run validate fail and name the file', () => {
    const { status, output } = runValidate(dir);
    expect(status).not.toBe(0);
    expect(output).toContain(expectedFile);
  });
});

const warningCases = [
  ['wishlist-with-entries', 'films/dune-2021/index.md'],
  ['done-but-last-abandoned', 'films/dune-2021/index.md'],
  ['abandoned-but-last-not-abandoned', 'films/dune-2021/index.md'],
] as const;

describe.each(warningCases)('fixtures/warnings/%s', (code, file) => {
  const dir = `fixtures/warnings/${code}`;
  const expectedFile = `${dir}/${file}`;

  it(`reports exactly one ${code} warning and no error`, () => {
    const { errors, warnings } = validateContent(dir);
    expect(errors).toEqual([]);
    expect(warnings.map((w) => ({ code: w.code, file: w.file }))).toEqual([{ code, file: expectedFile }]);
  });

  it('lets npm run validate succeed while printing the warning', () => {
    const { status, output } = runValidate(dir);
    expect(status).toBe(0);
    expect(output).toContain(expectedFile);
  });
});
