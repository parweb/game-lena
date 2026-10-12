import { test, expect, describe, beforeEach } from "bun:test";
import { installBrowserEnv } from "../../test/browser-env";
import { getISOWeek } from "./dates";
import { getChallengeData } from "../features/progress/challengeStore";
import {
  getGameHistory,
  getGameStats,
} from "../features/progress/gameHistoryStore";
import { loadUser } from "../features/players/usersStore";
import { migrateStorage } from "./migrateStorage";

beforeEach(installBrowserEnv);

const VERSION_KEY = "game-lena-schema-version";

function weekData(overrides: Record<string, unknown>) {
  const { week, year } = getISOWeek();
  return {
    weekNumber: week,
    year,
    gamesPlayed: [],
    pointsEarned: 0,
    playDays: [],
    claimedRewards: [],
    ...overrides,
  };
}

describe("migrateStorage", () => {
  test("marque une installation neuve comme à jour", () => {
    migrateStorage();
    expect(localStorage.getItem(VERSION_KEY)).toBe("3");
  });

  test("ne touche pas aux joueurs ni à leurs points", () => {
    const users = JSON.stringify({
      lena: {
        id: "lena",
        name: "LÉNA",
        avatar: "🦄",
        color: "#4169E1",
        points: 730,
      },
    });
    localStorage.setItem("game-lena-users", users);

    migrateStorage();

    expect(localStorage.getItem("game-lena-users")).toBe(users);
    expect(loadUser("lena")?.points).toBe(730);
  });

  test("regroupe les défis de chaque joueur sous une seule clé", () => {
    localStorage.setItem(
      "game-lena-challenge-progress-lena",
      JSON.stringify(weekData({ pointsEarned: 140, gamesPlayed: ["memoire"] })),
    );
    localStorage.setItem(
      "game-lena-challenge-progress-noah-1700000000000",
      JSON.stringify(weekData({ pointsEarned: 20 })),
    );

    migrateStorage();

    expect(getChallengeData("lena").pointsEarned).toBe(140);
    expect(getChallengeData("lena").gamesPlayed).toEqual(["memoire"]);
    expect(getChallengeData("noah-1700000000000").pointsEarned).toBe(20);
    expect(
      localStorage.getItem("game-lena-challenge-progress-lena"),
    ).toBeNull();
    expect(
      localStorage.getItem("game-lena-challenge-progress-noah-1700000000000"),
    ).toBeNull();
  });

  test("traduit l'ancien id du jeu koala sans le compter deux fois", () => {
    localStorage.setItem(
      "game-lena-challenge-progress-lena",
      JSON.stringify(
        weekData({ gamesPlayed: ["koala-basic", "memoire", "koala-biquette"] }),
      ),
    );

    migrateStorage();

    expect(getChallengeData("lena").gamesPlayed).toEqual([
      "koala-biquette",
      "memoire",
    ]);
  });

  test("écarte une ancienne entrée illisible sans bloquer les autres", () => {
    localStorage.setItem("game-lena-challenge-progress-lena", "{cassé");
    localStorage.setItem(
      "game-lena-challenge-progress-noah",
      JSON.stringify(weekData({ pointsEarned: 20 })),
    );

    migrateStorage();

    expect(getChallengeData("noah").pointsEarned).toBe(20);
    expect(getChallengeData("lena").pointsEarned).toBe(0);
  });

  test("répartit l'historique commun par joueur, du plus ancien au plus récent", () => {
    localStorage.setItem(
      "game-lena-game-history",
      JSON.stringify([
        { userId: "lena", gameId: "pendu", timestamp: 30, pointsEarned: 5 },
        { userId: "noah", gameId: "memoire", timestamp: 20, pointsEarned: 5 },
        {
          userId: "lena",
          gameId: "koala-basic",
          timestamp: 10,
          pointsEarned: 5,
        },
        {
          userId: "lena",
          gameId: "koala-biquette",
          timestamp: 40,
          pointsEarned: 25,
        },
      ]),
    );

    migrateStorage();

    expect(getGameHistory("lena")).toEqual([
      { gameId: "koala-biquette", timestamp: 40, pointsEarned: 25 },
      { gameId: "pendu", timestamp: 30, pointsEarned: 5 },
      { gameId: "koala-biquette", timestamp: 10, pointsEarned: 5 },
    ]);
    expect(getGameStats("lena").favoriteGameId).toBe("koala-biquette");
    expect(getGameHistory("noah")).toHaveLength(1);
    expect(localStorage.getItem("game-lena-game-history")).toBeNull();
  });

  test("reprend à la bonne étape depuis une version intermédiaire", () => {
    localStorage.setItem(VERSION_KEY, "2");
    localStorage.setItem(
      "game-lena-game-history",
      JSON.stringify([
        { userId: "lena", gameId: "pendu", timestamp: 30, pointsEarned: 5 },
      ]),
    );

    migrateStorage();

    expect(getGameHistory("lena")).toHaveLength(1);
    expect(localStorage.getItem(VERSION_KEY)).toBe("3");
  });

  test("ne rejoue pas une migration déjà faite", () => {
    migrateStorage();
    localStorage.setItem(
      "game-lena-challenge-progress-lena",
      JSON.stringify(weekData({ pointsEarned: 99 })),
    );

    migrateStorage();

    expect(getChallengeData("lena").pointsEarned).toBe(0);
    expect(
      localStorage.getItem("game-lena-challenge-progress-lena"),
    ).not.toBeNull();
  });
});
