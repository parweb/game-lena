import { test, expect, describe, beforeEach } from "bun:test";
import { installBrowserEnv } from "../../test/browser-env";
import { getISOWeek } from "./dates";
import { getChallengeData } from "../features/progress/challengeStore";
import {
  computeGameStats,
  historyStore,
} from "../features/progress/gameHistoryStore";
import { loadUser } from "../features/players/usersStore";
import { migrateStorage } from "./migrateStorage";

beforeEach(installBrowserEnv);

// L'historique d'un joueur, du plus récent au plus ancien, et ses statistiques
const historyOf = (userId: string) =>
  (historyStore.get()[userId] ?? []).toReversed();
const statsOf = (userId: string) =>
  computeGameStats(historyStore.get()[userId] ?? []);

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
    expect(localStorage.getItem(VERSION_KEY)).toBe("4");
  });

  test("les points des joueurs deviennent des étoiles, sans changer de valeur", () => {
    localStorage.setItem(
      "game-lena-users",
      JSON.stringify({
        lena: {
          id: "lena",
          name: "LÉNA",
          avatar: "🦄",
          color: "#4169E1",
          points: 730,
          streakDays: 3,
        },
        noah: { id: "noah", name: "NOAH", avatar: "🚀", color: "#e14141" },
      }),
    );

    migrateStorage();

    // Le champ change de nom à la même place, le reste ne bouge pas
    expect(localStorage.getItem("game-lena-users")).toBe(
      JSON.stringify({
        lena: {
          id: "lena",
          name: "LÉNA",
          avatar: "🦄",
          color: "#4169E1",
          stars: 730,
          streakDays: 3,
        },
        noah: { id: "noah", name: "NOAH", avatar: "🚀", color: "#e14141" },
      }),
    );
    expect(loadUser("lena")?.stars).toBe(730);
  });

  test("les données de la version 3 passent aux étoiles : défis, historique, records", () => {
    localStorage.setItem(VERSION_KEY, "3");
    localStorage.setItem(
      "game-lena-challenges",
      JSON.stringify({ lena: weekData({ pointsEarned: 42 }) }),
    );
    localStorage.setItem(
      "game-lena-history",
      JSON.stringify({
        lena: [
          { gameId: "pendu", timestamp: 10, pointsEarned: 5 },
          { gameId: "memoire", timestamp: 20, pointsEarned: 38 },
        ],
      }),
    );
    localStorage.setItem("game-lena-game:serpent:lena:bestPoints", "45");
    localStorage.setItem("game-lena-game:koala-biquette:lena:stickers", "[1]");

    migrateStorage();

    expect(getChallengeData("lena").starsEarned).toBe(42);
    expect(historyOf("lena")).toEqual([
      { gameId: "memoire", timestamp: 20, starsEarned: 38 },
      { gameId: "pendu", timestamp: 10, starsEarned: 5 },
    ]);
    expect(localStorage.getItem("game-lena-game:serpent:lena:bestStars")).toBe(
      "45",
    );
    expect(
      localStorage.getItem("game-lena-game:serpent:lena:bestPoints"),
    ).toBeNull();
    // Les autres sauvegardes des jeux ne sont pas touchées
    expect(
      localStorage.getItem("game-lena-game:koala-biquette:lena:stickers"),
    ).toBe("[1]");
    expect(localStorage.getItem(VERSION_KEY)).toBe("4");
  });

  test("reprise après une interruption : rien n'est perdu ni compté deux fois", () => {
    // La migration s'est arrêtée après les joueurs : ils ont déjà leurs
    // étoiles, le reste a encore ses points, et la version n'a pas changé
    localStorage.setItem(VERSION_KEY, "3");
    localStorage.setItem(
      "game-lena-users",
      JSON.stringify({
        lena: {
          id: "lena",
          name: "LÉNA",
          avatar: "🦄",
          color: "#4169E1",
          stars: 730,
        },
        // Un joueur à moitié réécrit garde ses étoiles, pas ses anciens points
        noah: {
          id: "noah",
          name: "NOAH",
          avatar: "🚀",
          color: "#e14141",
          points: 5,
          stars: 12,
        },
      }),
    );
    localStorage.setItem(
      "game-lena-challenges",
      JSON.stringify({ lena: weekData({ pointsEarned: 42 }) }),
    );
    localStorage.setItem("game-lena-game:serpent:lena:bestPoints", "45");
    localStorage.setItem("game-lena-game:serpent:lena:bestStars", "50");

    migrateStorage();

    expect(loadUser("lena")?.stars).toBe(730);
    expect(loadUser("noah")?.stars).toBe(12);
    expect(localStorage.getItem("game-lena-users")).not.toContain("points");
    expect(getChallengeData("lena").starsEarned).toBe(42);
    expect(localStorage.getItem("game-lena-game:serpent:lena:bestStars")).toBe(
      "50",
    );
  });

  test("des données illisibles sont laissées telles quelles", () => {
    localStorage.setItem(VERSION_KEY, "3");
    localStorage.setItem("game-lena-users", "{cassé");
    localStorage.setItem("game-lena-history", JSON.stringify(["pas un objet"]));

    migrateStorage();

    expect(localStorage.getItem("game-lena-users")).toBe("{cassé");
    expect(localStorage.getItem("game-lena-history")).toBe('["pas un objet"]');
    expect(localStorage.getItem(VERSION_KEY)).toBe("4");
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

    expect(getChallengeData("lena").starsEarned).toBe(140);
    expect(getChallengeData("lena").gamesPlayed).toEqual(["memoire"]);
    expect(getChallengeData("noah-1700000000000").starsEarned).toBe(20);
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

    expect(getChallengeData("noah").starsEarned).toBe(20);
    expect(getChallengeData("lena").starsEarned).toBe(0);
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

    expect(historyOf("lena")).toEqual([
      { gameId: "koala-biquette", timestamp: 40, starsEarned: 25 },
      { gameId: "pendu", timestamp: 30, starsEarned: 5 },
      { gameId: "koala-biquette", timestamp: 10, starsEarned: 5 },
    ]);
    expect(statsOf("lena").favoriteGameId).toBe("koala-biquette");
    expect(historyOf("noah")).toHaveLength(1);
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

    expect(historyOf("lena")).toEqual([
      { gameId: "pendu", timestamp: 30, starsEarned: 5 },
    ]);
    expect(localStorage.getItem(VERSION_KEY)).toBe("4");
  });

  test("ne rejoue pas une migration déjà faite", () => {
    migrateStorage();
    localStorage.setItem(
      "game-lena-challenge-progress-lena",
      JSON.stringify(weekData({ pointsEarned: 99 })),
    );

    migrateStorage();

    expect(getChallengeData("lena").starsEarned).toBe(0);
    expect(
      localStorage.getItem("game-lena-challenge-progress-lena"),
    ).not.toBeNull();
  });
});
