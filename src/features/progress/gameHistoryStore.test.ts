import { test, expect, describe, beforeEach, spyOn } from "bun:test";
import { installBrowserEnv } from "../../../test/browser-env";
import {
  MAX_PLAYS_PER_USER,
  recordGamePlay,
  addStarsToLastPlay,
  computeGameStats,
  historyStore,
  repairHistory,
} from "./gameHistoryStore";

beforeEach(installBrowserEnv);

// L'historique d'un joueur, du plus récent au plus ancien, et ses statistiques
const historyOf = (userId: string) =>
  (historyStore.get()[userId] ?? []).toReversed();
const statsOf = (userId: string) =>
  computeGameStats(historyStore.get()[userId] ?? []);

describe("historique", () => {
  test("enregistre les parties de chaque joueur séparément", () => {
    recordGamePlay("lena", "memoire");
    recordGamePlay("noah", "pendu");
    recordGamePlay("lena", "pendu");

    expect(historyOf("lena").map((play) => play.gameId)).toEqual([
      "pendu",
      "memoire",
    ]);
    expect(historyOf("noah").map((play) => play.gameId)).toEqual(["pendu"]);
  });

  test("plafonne par joueur : l'un ne chasse plus les parties de l'autre", () => {
    recordGamePlay("noah", "pendu");
    for (let i = 0; i < MAX_PLAYS_PER_USER + 20; i++) {
      recordGamePlay("lena", "memoire");
    }

    expect(historyOf("lena")).toHaveLength(MAX_PLAYS_PER_USER);
    expect(historyOf("noah")).toHaveLength(1);
  });

  test("ajoute les étoiles à la dernière partie du jeu concerné", () => {
    recordGamePlay("lena", "memoire");
    recordGamePlay("lena", "pendu");
    recordGamePlay("lena", "memoire");

    addStarsToLastPlay("lena", "memoire", 20);
    addStarsToLastPlay("lena", "memoire", 5);

    expect(historyOf("lena").map((play) => play.starsEarned)).toEqual([
      25, 0, 0,
    ]);
  });

  test("ignore des étoiles pour un jeu sans partie enregistrée", () => {
    addStarsToLastPlay("lena", "memoire", 20);
    expect(historyOf("lena")).toEqual([]);
  });
});

describe("statistiques", () => {
  test("valent zéro sans partie", () => {
    expect(statsOf("lena")).toEqual({
      totalGamesPlayed: 0,
      totalIsCapped: false,
      uniqueGames: 0,
      favoriteGameId: null,
    });
  });

  test("comptent les parties, les jeux différents et le jeu favori", () => {
    recordGamePlay("lena", "memoire");
    recordGamePlay("lena", "pendu");
    recordGamePlay("lena", "memoire");

    expect(statsOf("lena")).toEqual({
      totalGamesPlayed: 3,
      totalIsCapped: false,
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

describe("statistiques, suite", () => {
  test("comptent un jeu renommé sous son id actuel", () => {
    const stats = computeGameStats([
      { gameId: "koala-basic", timestamp: 1, starsEarned: 0 },
      { gameId: "koala-biquette", timestamp: 2, starsEarned: 0 },
    ]);
    expect(stats.uniqueGames).toBe(1);
    expect(stats.favoriteGameId).toBe("koala-biquette");
  });

  test("disent quand l'historique est plein", () => {
    for (let i = 0; i < MAX_PLAYS_PER_USER + 5; i++) {
      recordGamePlay("lena", "memoire");
    }
    expect(statsOf("lena").totalGamesPlayed).toBe(MAX_PLAYS_PER_USER);
    expect(statsOf("lena").totalIsCapped).toBe(true);
  });
});

describe("relecture", () => {
  test("ignore les parties illisibles et répare les champs faux", () => {
    expect(
      repairHistory({
        lena: [
          { gameId: "memoire", timestamp: 5, starsEarned: 3 },
          { gameId: 42 },
          "partie",
          { gameId: "pendu", timestamp: "hier", starsEarned: -2 },
        ],
        noah: "pas une liste",
      }),
    ).toEqual({
      lena: [
        { gameId: "memoire", timestamp: 5, starsEarned: 3 },
        { gameId: "pendu", timestamp: 0, starsEarned: 0 },
      ],
    });
  });

  test("garde une copie de ce qu'elle a dû réparer", () => {
    const raw = JSON.stringify({ lena: [{ gameId: 1 }] });
    localStorage.setItem("game-lena-history", raw);
    const logged = spyOn(console, "error").mockImplementation(() => {});
    expect(historyStore.get()).toEqual({ lena: [] });
    expect(localStorage.getItem("game-lena-history.corrupted")).toBe(raw);
    expect(logged).toHaveBeenCalledTimes(1);
    logged.mockRestore();
  });

  test("relit un historique valide sans en garder de copie", () => {
    recordGamePlay("lena", "memoire");
    const raw = localStorage.getItem("game-lena-history");
    installBrowserEnv();
    localStorage.setItem("game-lena-history", raw!);
    expect(historyOf("lena")).toHaveLength(1);
    expect(localStorage.getItem("game-lena-history.corrupted")).toBeNull();
  });
});
