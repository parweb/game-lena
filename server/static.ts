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

// Sert un fichier d'un dossier : 404 s'il n'existe pas ou s'il sort du dossier
export async function serveFile(
  dir: string,
  relativePath: string | null,
): Promise<Response> {
  if (!relativePath) return notFound();

  const root = resolve(dir);
  const filePath = resolve(root, relativePath);
  if (!filePath.startsWith(root + sep)) return notFound();

  const target = file(filePath);
  if (!(await target.exists())) return notFound();

  return new Response(target);
}
