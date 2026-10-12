import { test, expect, describe } from "bun:test";
import { join } from "path";
import { pathAfter, serveFile } from "./static";

const gamesDir = join(import.meta.dir, "..", "games");

describe("serveFile", () => {
  test("sert un fichier existant", async () => {
    const response = await serveFile(gamesDir, "game-api.js");
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("GameAPI");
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
