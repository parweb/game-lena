import { test, expect, describe, beforeAll, afterAll } from "bun:test";
import { serve, type Server } from "bun";
import { mkdtemp, rm } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import index from "../src/index.html";
import { games, gamePath } from "../shared/catalog";
import { appAssets, buildServiceWorker } from "./serviceWorker";

const root = join(import.meta.dir, "..");

function constant<T>(source: string, name: string): T {
  const match = source.match(new RegExp(`^const ${name} = (.*);$`, "m"));
  return JSON.parse(match![1]!);
}

// L'application telle que le serveur de production la sert
let app: Server<undefined>;
// Une fausse application dont la page peut changer
let fake: Server<undefined>;
let fakePage = "";

beforeAll(() => {
  app = serve({ port: 0, routes: { "/*": index }, development: false });
  fake = serve({
    port: 0,
    routes: {
      "/": () =>
        new Response(fakePage, { headers: { "Content-Type": "text/html" } }),
      "/app.js": () => new Response("console.log(1)"),
      "/app.css": () =>
        new Response(
          'body { background: url("/fond.jpeg"), url(data:image/png;base64,AA) }',
        ),
      "/fond.jpeg": () => new Response("jpeg"),
    },
  });
  fakePage =
    '<link rel="stylesheet" href="/app.css"><script src="/app.js"></script>' +
    '<script src="https://ailleurs.example/x.js"></script>';
});

afterAll(() => {
  app.stop(true);
  fake.stop(true);
});

describe("appAssets", () => {
  test("suit la page, ses scripts, ses styles et ce qu'ils chargent", async () => {
    const urls = (await appAssets(fake.url)).map((asset) => asset.url);
    expect(urls.sort()).toEqual(["/", "/app.css", "/app.js", "/fond.jpeg"]);
  });

  test("échoue si un fichier de l'application manque", async () => {
    fakePage = '<script src="/absent.js"></script>';
    try {
      await expect(appAssets(fake.url)).rejects.toThrow("/absent.js");
    } finally {
      fakePage =
        '<link rel="stylesheet" href="/app.css"><script src="/app.js"></script>';
    }
  });
});

describe("buildServiceWorker", () => {
  test("précache l'application bundlée par Bun : page, JS, CSS, icône, fond", async () => {
    const urls = constant<string[]>(
      await buildServiceWorker({ origin: app.url }),
      "APP_URLS",
    );
    expect(urls).toContain("/");
    expect(urls).toContain("/offline.html");
    expect(urls).toContain("/manifest.json");
    expect(urls.some((url) => /^\/chunk-\w+\.js$/.test(url))).toBe(true);
    expect(urls.some((url) => /^\/chunk-\w+\.css$/.test(url))).toBe(true);
    expect(urls.some((url) => /^\/logo-\w+\.svg$/.test(url))).toBe(true);
    expect(urls.some((url) => /^\/background-\w+\.jpeg$/.test(url))).toBe(true);
  });

  test("donne au cache une version stable tant que rien ne change", async () => {
    const first = constant<string>(
      await buildServiceWorker({ origin: fake.url }),
      "CACHE_VERSION",
    );
    const second = constant<string>(
      await buildServiceWorker({ origin: fake.url }),
      "CACHE_VERSION",
    );
    expect(first).toMatch(/^[0-9a-f]{12}$/);
    expect(second).toBe(first);
  });

  test("change de version quand un fichier de l'application change", async () => {
    const before = constant<string>(
      await buildServiceWorker({ origin: fake.url }),
      "CACHE_VERSION",
    );
    const page = fakePage;
    fakePage = page + "<!-- nouvelle version -->";
    try {
      const after = constant<string>(
        await buildServiceWorker({ origin: fake.url }),
        "CACHE_VERSION",
      );
      expect(after).not.toBe(before);
    } finally {
      fakePage = page;
    }
  });

  test("précache tous les jeux du catalogue et le kit", async () => {
    const urls = constant<string[]>(
      await buildServiceWorker({ origin: fake.url }),
      "GAME_URLS",
    );
    for (const game of games) {
      expect(urls).toContain(gamePath(game.id));
    }
    expect(urls).toContain("/games/_kit/kit.js");
    expect(urls).toContain("/games/_kit/kit.css");
    expect(urls).toContain("/games/_kit/template.css");
  });

  test("ne précache que des fichiers qui existent (sinon l'installation échoue)", async () => {
    const source = await buildServiceWorker({ origin: fake.url });
    for (const url of [
      ...constant<string[]>(source, "GAME_URLS"),
      "/offline.html",
      "/manifest.json",
    ]) {
      const path = url.startsWith("/games/") ? url : join("public", url);
      const exists = await Bun.file(join(root, path)).exists();
      expect(`${url}: ${exists}`).toBe(`${url}: true`);
    }
  });

  test("ne précache pas les previews (9 Mo), gardées au passage", async () => {
    const source = await buildServiceWorker({ origin: fake.url });
    const precached = [
      ...constant<string[]>(source, "APP_URLS"),
      ...constant<string[]>(source, "GAME_URLS"),
    ];
    expect(precached.some((url) => url.startsWith("/previews/"))).toBe(false);
  });

  test("change de version quand un jeu, le kit ou une preview change", async () => {
    // Un faux dépôt, pour modifier ses fichiers sans toucher aux vrais
    const dir = await mkdtemp(join(tmpdir(), "game-lena-sw-"));
    try {
      await Bun.write(join(dir, "public", "sw.js"), "// sw");
      await Bun.write(join(dir, "public", "offline.html"), "hors ligne");
      await Bun.write(join(dir, "public", "manifest.json"), "{}");
      await Bun.write(join(dir, "games", "jeu.html"), "jeu");
      await Bun.write(join(dir, "games", "_kit", "kit.js"), "kit");
      await Bun.write(join(dir, "public", "previews", "jeu.png"), "png");
      const version = async () =>
        constant<string>(
          await buildServiceWorker({ origin: fake.url, root: dir }),
          "CACHE_VERSION",
        );

      const versions = [await version()];
      for (const [file, content] of [
        ["games/jeu.html", "jeu modifié"],
        ["games/_kit/kit.js", "kit modifié"],
        ["public/previews/jeu.png", "png modifié"],
        ["public/offline.html", "hors ligne modifié"],
      ] as const) {
        await Bun.write(join(dir, file), content);
        versions.push(await version());
      }
      expect(new Set(versions).size).toBe(versions.length);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test("ne demande le réseau d'abord qu'en développement", async () => {
    expect(
      constant<boolean>(
        await buildServiceWorker({ origin: fake.url }),
        "DEVELOPMENT",
      ),
    ).toBe(false);
    expect(
      constant<boolean>(
        await buildServiceWorker({ origin: fake.url, development: true }),
        "DEVELOPMENT",
      ),
    ).toBe(true);
  });

  test("garde le code du service worker à la suite", async () => {
    expect(await buildServiceWorker({ origin: fake.url })).toContain(
      'addEventListener("fetch"',
    );
  });
});
