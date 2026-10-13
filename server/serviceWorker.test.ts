import { test, expect, describe } from "bun:test";
import { join } from "path";
import { games, gamePath } from "../shared/catalog";
import { buildServiceWorker } from "./serviceWorker";

const root = join(import.meta.dir, "..");

function constant<T>(source: string, name: string): T {
  const match = source.match(new RegExp(`^const ${name} = (.*);$`, "m"));
  return JSON.parse(match![1]!);
}

describe("buildServiceWorker", () => {
  test("donne au cache une version stable tant que rien ne change", async () => {
    const first = constant<string>(await buildServiceWorker(), "CACHE_VERSION");
    const second = constant<string>(
      await buildServiceWorker(),
      "CACHE_VERSION",
    );
    expect(first).toMatch(/^[0-9a-f]{12}$/);
    expect(second).toBe(first);
  });

  test("précache tous les jeux du catalogue et le kit", async () => {
    const urls = constant<string[]>(await buildServiceWorker(), "GAME_URLS");
    for (const game of games) {
      expect(urls).toContain(gamePath(game.id));
    }
    expect(urls).toContain("/games/_kit/kit.js");
    expect(urls).toContain("/games/_kit/kit.css");
    expect(urls).toContain("/games/_kit/template.css");
  });

  test("ne précache que des fichiers qui existent (sinon l'installation échoue)", async () => {
    const urls = constant<string[]>(await buildServiceWorker(), "GAME_URLS");
    for (const url of urls) {
      const exists = await Bun.file(join(root, url)).exists();
      expect(`${url}: ${exists}`).toBe(`${url}: true`);
    }
  });

  test("ne demande le réseau d'abord qu'en développement", async () => {
    expect(constant<boolean>(await buildServiceWorker(), "DEVELOPMENT")).toBe(
      false,
    );
    expect(
      constant<boolean>(
        await buildServiceWorker({ development: true }),
        "DEVELOPMENT",
      ),
    ).toBe(true);
  });

  test("garde le code du service worker à la suite", async () => {
    expect(await buildServiceWorker()).toContain('addEventListener("fetch"');
  });
});
