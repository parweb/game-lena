import { test, expect, describe } from "bun:test";
import { join } from "path";
import { fileResponse, pathAfter, serveFile } from "./static";

const gamesDir = join(import.meta.dir, "..", "games");

describe("serveFile", () => {
  test("sert un fichier existant", async () => {
    const response = await serveFile(gamesDir, "_kit/kit.js");
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("GameKit");
  });

  test("répond 404 pour un fichier absent", async () => {
    expect((await serveFile(gamesDir, "inconnu.html")).status).toBe(404);
  });

  test("répond 404 quand le chemin sort du dossier", async () => {
    expect((await serveFile(gamesDir, "../package.json")).status).toBe(404);
  });

  test("répond 404 pour un chemin vide ou illisible", async () => {
    expect((await serveFile(gamesDir, "")).status).toBe(404);
    expect((await serveFile(gamesDir, null)).status).toBe(404);
  });
});

describe("fileResponse", () => {
  test("demande de revalider, avec un ETag qui évite de renvoyer le fichier", async () => {
    const path = join(gamesDir, "_kit", "kit.js");
    const response = await fileResponse(path);
    expect(response.headers.get("Cache-Control")).toBe("no-cache");
    const etag = response.headers.get("ETag")!;
    expect(etag).toBeTruthy();

    const again = new Request("http://localhost/games/_kit/kit.js", {
      headers: { "If-None-Match": etag },
    });
    expect((await fileResponse(path, again)).status).toBe(304);
  });

  test("garde les en-têtes demandés", async () => {
    const response = await fileResponse(
      join(gamesDir, "..", "public", "manifest.json"),
      undefined,
      { "Content-Type": "application/manifest+json" },
    );
    expect(response.headers.get("Content-Type")).toBe(
      "application/manifest+json",
    );
  });
});

describe("pathAfter", () => {
  test("extrait et décode le chemin sous le préfixe", () => {
    const req = new Request("http://localhost/games/mon%20jeu.html");
    expect(pathAfter(req, "/games/")).toBe("mon jeu.html");
  });

  test("retourne null si l'encodage est invalide", () => {
    const req = new Request("http://localhost/games/%E0%A4%A.html");
    expect(pathAfter(req, "/games/")).toBeNull();
  });
});
