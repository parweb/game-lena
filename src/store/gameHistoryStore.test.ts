import { test, expect, beforeEach } from "bun:test";
import { installBrowserEnv } from "../../test/browser-env";
import { recordGamePlay, getGameStats } from "./gameHistoryStore";

beforeEach(installBrowserEnv);

test("les parties enregistrées sous un ancien id comptent pour le jeu renommé", () => {
  localStorage.setItem(
    "game-lena-game-history",
    JSON.stringify([
      { userId: "lena", gameId: "koala-basic", timestamp: 1, pointsEarned: 5 },
      { userId: "lena", gameId: "koala-basic", timestamp: 2, pointsEarned: 5 },
      { userId: "lena", gameId: "memoire", timestamp: 3, pointsEarned: 5 },
    ]),
  );

  recordGamePlay("lena", "koala-biquette", 5);

  expect(getGameStats("lena")).toEqual({
    totalGamesPlayed: 4,
    uniqueGames: 2,
    favoriteGameId: "koala-biquette",
  });
});
