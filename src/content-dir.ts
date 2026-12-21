/** Racine du contenu : variable d'environnement `CONTENT_DIR`, `content` par défaut (SPEC §3). */
export function contentDir(env: Record<string, string | undefined> = process.env): string {
  return env.CONTENT_DIR || 'content';
}
