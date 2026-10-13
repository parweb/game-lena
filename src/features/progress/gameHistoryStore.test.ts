import { test, expect, describe, beforeEach } from "bun:test";
import { installBrowserEnv } from "../../../test/browser-env";
import {
  MAX_PLAYS_PER_USER,
  recordGamePlay,
  addStarsToLastPlay,
  getGameHistory,
  getGameStats,
  computeGameStats,
} from "./gameHistoryStore";

beforeEach(installBrowserEnv);

describe("historique", () => {
  test("enregistre les parties de chaque joueur séparément", () => {
    recordGamePlay("lena", "memoire");
    recordGamePlay("noah", "pendu");
    recordGamePlay("lena", "pendu");

    expect(getGameHistory("lena").map((play) => play.gameId)).toEqual([
      "pendu",
      "memoire",
    ]);
    expect(getGameHistory("noah").map((play) => play.gameId)).toEqual([
      "pendu",
    ]);
  });

  test("plafonne par joueur : l'un ne chasse plus les parties de l'autre", () => {
    recordGamePlay("noah", "pendu");
    for (let i = 0; i < MAX_PLAYS_PER_USER + 20; i++) {
      recordGamePlay("lena", "memoire");
    }

    expect(getGameHistory("lena")).toHaveLength(MAX_PLAYS_PER_USER);
    expect(getGameHistory("noah")).toHaveLength(1);
  });

  test("ajoute les étoiles à la dernière partie du jeu concerné", () => {
    recordGamePlay("lena", "memoire");
    recordGamePlay("lena", "pendu");
    recordGamePlay("lena", "memoire");

    addStarsToLastPlay("lena", "memoire", 20);
    addStarsToLastPlay("lena", "memoire", 5);

    expect(getGameHistory("lena").map((play) => play.starsEarned)).toEqual([
      25, 0, 0,
    ]);
  });

  test("ignore des étoiles pour un jeu sans partie enregistrée", () => {
    addStarsToLastPlay("lena", "memoire", 20);
    expect(getGameHistory("lena")).toEqual([]);
  });
});

describe("statistiques", () => {
  test("valent zéro sans partie", () => {
    expect(getGameStats("lena")).toEqual({
      totalGamesPlayed: 0,
      uniqueGames: 0,
      favoriteGameId: null,
    });
  });

  test("comptent les parties, les jeux différents et le jeu favori", () => {
    recordGamePlay("lena", "memoire");
    recordGamePlay("lena", "pendu");
    recordGamePlay("lena", "memoire");

    expect(getGameStats("lena")).toEqual({
      totalGamesPlayed: 3,
      uniqueGames: 2,
      favoriteGameId: "memoire",
    });
  });

  test("à égalité, le favori est le jeu joué le plus récemment", () => {
    const stats = computeGameStats([
      { gameId: "memoire", timestamp: 1, starsEarned: 0 },
      { gameId: "pendu", timestamp: 2, starsEarned: 0 },
    ]);
    expect(stats.favoriteGameId).toBe("pendu");
  });
});
