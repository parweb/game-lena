import { join } from "path";

const GAMES_DIR = join(process.cwd(), "games");
const TEMPLATE = join(process.cwd(), "public", "sw.js");

/**
 * Service worker servi au navigateur : public/sw.js précédé de trois
 * constantes calculées ici.
 * - CACHE_VERSION change dès qu'un jeu, le kit ou le service worker change,
 *   ce qui fait installer la nouvelle version et purger l'ancien cache ;
 * - GAME_URLS liste les jeux et le kit, mis en cache dès l'installation
 *   pour être jouables hors ligne sans avoir été ouverts ;
 * - DEVELOPMENT fait demander les fichiers au serveur avant le cache : un jeu
 *   modifié se voit dès le rechargement.
 */
export async function buildServiceWorker({
  development = false,
} = {}): Promise<string> {
  const template = await Bun.file(TEMPLATE).text();
  const files = [
    ...new Bun.Glob("**/*.{html,js,css,woff2}").scanSync(GAMES_DIR),
  ].sort();

  const hasher = new Bun.CryptoHasher("sha1");
  hasher.update(template);
  for (const file of files) {
    hasher.update(file);
    hasher.update(await Bun.file(join(GAMES_DIR, file)).arrayBuffer());
  }
  const version = hasher.digest("hex").slice(0, 12);
  const urls = files.map((file) => `/games/${file}`);

  return [
    `const CACHE_VERSION = ${JSON.stringify(version)};`,
    `const GAME_URLS = ${JSON.stringify(urls)};`,
    `const DEVELOPMENT = ${JSON.stringify(development)};`,
    "",
    template,
  ].join("\n");
}
