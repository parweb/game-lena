import { test, expect, describe } from "bun:test";
import { join } from "path";
import {
  games,
  findGame,
  gameFileName,
  gamePath,
  normalizeGameId,
  previewFileName,
} from "./catalog";

const gamesDir = join(import.meta.dir, "..", "games");
const previewsDir = join(import.meta.dir, "..", "public", "previews");

describe("catalogue", () => {
  test("les ids sont uniques", () => {
    expect(new Set(games.map((game) => game.id)).size).toBe(games.length);
  });

  test("chaque jeu du catalogue a son fichier games/<id>.html", async () => {
    for (const game of games) {
      const exists = await Bun.file(
        join(gamesDir, gameFileName(game.id)),
      ).exists();
      expect(`${game.id}: ${exists}`).toBe(`${game.id}: true`);
    }
  });

  test("chaque jeu du catalogue a sa preview (bun run previews)", async () => {
    for (const game of games) {
      const exists = await Bun.file(
        join(previewsDir, previewFileName(game.id)),
      ).exists();
      expect(`${game.id}: ${exists}`).toBe(`${game.id}: true`);
    }
  });

  test("chaque fichier de jeu est dans le catalogue", () => {
    const files = [...new Bun.Glob("*.html").scanSync(gamesDir)].sort();
    const expected = games.map((game) => gameFileName(game.id)).sort();
    expect(files).toEqual(expected);
  });
});

describe("findGame", () => {
  test("retrouve un jeu par son id", () => {
    expect(findGame("memoire")?.title).toBe("Jeu de mémoire");
  });

  test("retourne undefined pour un id inconnu", () => {
    expect(findGame("inconnu")).toBeUndefined();
  });

  test("retrouve un jeu par son ancien id", () => {
    expect(normalizeGameId("koala-basic")).toBe("koala-biquette");
    expect(findGame("koala-basic")?.id).toBe("koala-biquette");
  });
});

test("gamePath donne l'URL servie par le serveur", () => {
  expect(gamePath("memoire")).toBe("/games/memoire.html");
});

describe("textes du catalogue", () => {
  test("les titres et descriptions suivent la typographie française", () => {
    for (const game of games) {
      // Une majuscule au premier mot seulement, sauf les noms propres
      const words = game.title.split(/\s+/).slice(1);
      const capitalized = words.filter(
        (word) =>
          /^\p{Lu}/u.test(word) && !["Koala", "Biquette"].includes(word),
      );
      expect(`${game.id}: ${capitalized.join(" ")}`).toBe(`${game.id}: `);
      // Une espace avant ! ? ; : (« Bravo ! », pas « Bravo! »)
      for (const text of [game.title, game.description]) {
        expect(`${game.id}: ${/\S[!?;:]/.test(text)}`).toBe(
          `${game.id}: false`,
        );
      }
    }
  });
});
