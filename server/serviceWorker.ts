import { join } from "path";

const ROOT = join(import.meta.dir, "..");
// Fichiers de public/ servis tels quels et mis en cache avec l'application
const PUBLIC_FILES = ["offline.html", "manifest.json"];

type Asset = { url: string; body: ArrayBuffer };

/**
 * Fichiers de l'application : la page "/" et ce qu'elle charge (JS, CSS,
 * icône), puis ce que chargent ses feuilles de style (image de fond).
 *
 * Bun les bundle depuis src/index.html au premier appel et leur donne des noms
 * hachés (/chunk-xxxxxxxx.js) : seul le serveur en marche les connaît. On lui
 * demande donc "/" et on suit les <script src>, <link href> et url() trouvés.
 */
export async function appAssets(origin: string | URL): Promise<Asset[]> {
  const base = new URL("/", origin);
  const assets: Asset[] = [];
  const seen = new Set<string>();

  async function add(url: string): Promise<ArrayBuffer> {
    const response = await fetch(new URL(url, base));
    if (!response.ok) {
      throw new Error(`${url} : ${response.status}, impossible à précacher`);
    }
    const body = await response.arrayBuffer();
    assets.push({ url, body });
    return body;
  }

  // Une adresse du même serveur, en chemin absolu ; null pour data:, http://…
  function localPath(reference: string, from: string): string | null {
    if (reference.startsWith("data:")) return null;
    const url = new URL(reference, new URL(from, base));
    if (url.origin !== base.origin) return null;
    return url.pathname;
  }

  seen.add("/");
  const html = new TextDecoder().decode(await add("/"));
  const references = [
    ...html.matchAll(
      /<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi,
    ),
  ].map((match) => match[1]!);

  for (const reference of references) {
    const path = localPath(reference, "/");
    if (!path || seen.has(path)) continue;
    seen.add(path);
    const body = await add(path);
    if (!path.endsWith(".css")) continue;

    const css = new TextDecoder().decode(body);
    for (const [, inner] of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      const asset = localPath(inner!, path);
      if (!asset || seen.has(asset)) continue;
      seen.add(asset);
      await add(asset);
    }
  }
  return assets;
}

async function filesUnder(dir: string, pattern: string, prefix: string) {
  const names = [...new Bun.Glob(pattern).scanSync(dir)].sort();
  return Promise.all(
    names.map(async (name) => ({
      url: `${prefix}${name}`,
      body: await Bun.file(join(dir, name)).arrayBuffer(),
    })),
  );
}

/**
 * Service worker servi au navigateur : public/sw.js précédé de constantes
 * calculées ici.
 * - APP_URLS liste l'application (page, JS, CSS, icône, image de fond,
 *   offline.html, manifest) et GAME_URLS les jeux et le kit : tout est mis en
 *   cache dès l'installation, pour s'ouvrir hors ligne sans avoir été visité ;
 * - les previews (9 Mo) ne sont pas précachées : le service worker les garde
 *   au passage, quand la liste des jeux les affiche ;
 * - CACHE_VERSION change dès qu'un de ces fichiers, une preview ou le service
 *   worker change, ce qui fait installer la nouvelle version et purger
 *   l'ancien cache ;
 * - DEVELOPMENT fait demander les fichiers au serveur avant le cache : un jeu
 *   modifié se voit dès le rechargement.
 *
 * `origin` est l'adresse du serveur qui sert l'application (voir appAssets),
 * `root` le dépôt où lire games/ et public/ (un autre dans les tests).
 */
export async function buildServiceWorker({
  origin,
  development = false,
  root = ROOT,
}: {
  origin: string | URL;
  development?: boolean;
  root?: string;
}): Promise<string> {
  const template = await Bun.file(join(root, "public", "sw.js")).text();
  const [app, publicFiles, games, previews] = await Promise.all([
    appAssets(origin),
    Promise.all(
      PUBLIC_FILES.map(async (name) => ({
        url: `/${name}`,
        body: await Bun.file(join(root, "public", name)).arrayBuffer(),
      })),
    ),
    filesUnder(join(root, "games"), "**/*.{html,js,css,woff2}", "/games/"),
    filesUnder(join(root, "public", "previews"), "*.png", "/previews/"),
  ]);

  const hasher = new Bun.CryptoHasher("sha1");
  hasher.update(template);
  for (const { url, body } of [...app, ...publicFiles, ...games, ...previews]) {
    hasher.update(url);
    hasher.update(body);
  }
  const version = hasher.digest("hex").slice(0, 12);
  const urls = (assets: Asset[]) => assets.map((asset) => asset.url);

  return [
    `const CACHE_VERSION = ${JSON.stringify(version)};`,
    `const APP_URLS = ${JSON.stringify(urls([...app, ...publicFiles]))};`,
    `const GAME_URLS = ${JSON.stringify(urls(games))};`,
    `const DEVELOPMENT = ${JSON.stringify(development)};`,
    "",
    template,
  ].join("\n");
}
