import { file } from "bun";
import { resolve, sep } from "path";

const notFound = () => new Response("Not found", { status: 404 });

// Chemin demandé sous un préfixe de route ("/games/memoire.html" → "memoire.html")
export function pathAfter(req: Request, prefix: string): string | null {
  try {
    return decodeURIComponent(new URL(req.url).pathname.slice(prefix.length));
  } catch {
    return null;
  }
}

/**
 * Sert un fichier du dépôt avec la politique de cache HTTP du site : les
 * jeux, previews, manifest et offline.html peuvent changer à chaque
 * déploiement sans changer de nom, donc « no-cache » (le navigateur
 * revalide à chaque fois) et un ETag pour que la revalidation coûte un 304.
 * Le hors-ligne, lui, est l'affaire du service worker et de son cache.
 * (Les fichiers bundlés par Bun ont des noms hachés : Bun les sert lui-même
 * en « immutable ».)
 */
export async function fileResponse(
  path: string,
  req?: Request,
  headers: Record<string, string> = {},
): Promise<Response> {
  const target = file(path);
  if (!(await target.exists())) return notFound();

  const etag = `W/"${target.size.toString(36)}-${target.lastModified.toString(36)}"`;
  const cacheHeaders = { "Cache-Control": "no-cache", ETag: etag, ...headers };
  if (req?.headers.get("If-None-Match") === etag) {
    return new Response(null, { status: 304, headers: cacheHeaders });
  }
  return new Response(target, { headers: cacheHeaders });
}

// Sert un fichier d'un dossier : 404 s'il n'existe pas ou s'il sort du dossier
export async function serveFile(
  dir: string,
  relativePath: string | null,
  req?: Request,
): Promise<Response> {
  if (!relativePath) return notFound();

  const root = resolve(dir);
  const filePath = resolve(root, relativePath);
  if (!filePath.startsWith(root + sep)) return notFound();

  return fileResponse(filePath, req);
}
