import { serve } from "bun";
import { join } from "path";
import index from "../src/index.html";
import { buildServiceWorker } from "./serviceWorker";
import { fileResponse, pathAfter, serveFile } from "./static";

const ROOT = join(import.meta.dir, "..");
const PUBLIC_DIR = join(ROOT, "public");
const production = process.env.NODE_ENV === "production";

// En production, rien ne change tant que le serveur tourne : le service
// worker est construit une fois. En développement, à chaque demande, pour
// suivre les jeux et l'application modifiés.
let serviceWorker: Promise<string> | undefined;
function getServiceWorker(): Promise<string> {
  if (!production) {
    return buildServiceWorker({ origin: server.url, development: true });
  }
  serviceWorker ??= buildServiceWorker({ origin: server.url }).catch(
    (error) => {
      serviceWorker = undefined; // réessayer à la demande suivante
      throw error;
    },
  );
  return serviceWorker;
}

const server = serve({
  port: Number(process.env.PORT) || 10111,
  // Politique de cache HTTP : voir fileResponse (server/static.ts)
  routes: {
    // Manifest de la PWA
    "/manifest.json": (req) =>
      fileResponse(join(PUBLIC_DIR, "manifest.json"), req, {
        "Content-Type": "application/manifest+json",
      }),

    // Service worker, à la racine pour couvrir tout le site
    "/sw.js": async () =>
      new Response(await getServiceWorker(), {
        headers: {
          "Content-Type": "application/javascript",
          "Cache-Control": "no-cache",
          "Service-Worker-Allowed": "/",
        },
      }),

    // Page de secours quand l'application elle-même n'est pas en cache
    "/offline.html": (req) =>
      fileResponse(join(PUBLIC_DIR, "offline.html"), req),

    // Les jeux et leur kit
    "/games/*": (req) =>
      serveFile(join(ROOT, "games"), pathAfter(req, "/games/"), req),

    // Previews des jeux (générées par `bun run previews`)
    "/previews/*": (req) =>
      serveFile(
        join(PUBLIC_DIR, "previews"),
        pathAfter(req, "/previews/"),
        req,
      ),

    // L'application (React) pour toutes les autres adresses
    "/*": index,
  },

  development: !production && {
    // Rechargement à chaud dans le navigateur
    hmr: true,

    // Les console.log du navigateur s'affichent aussi ici
    console: true,
  },
});

// Construit d'avance, pour que la première visite ne l'attende pas
if (production) {
  getServiceWorker().catch((error) =>
    console.error("Service worker non construit :", error),
  );
}

console.log(`🚀 Server running at ${server.url}`);
