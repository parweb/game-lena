import { test, expect, describe, beforeEach } from "bun:test";
import { installBrowserEnv } from "../../test/browser-env";
import { EVENT_POINTS, START_BONUS } from "../../shared/protocol";
import { awardPoints, startGameSession } from "./progress";
import { loadUser } from "../features/players/usersStore";
import { getChallengeData } from "./challengeStore";
import { getGameHistory, getGameStats } from "./gameHistoryStore";

beforeEach(installBrowserEnv);

describe("awardPoints", () => {
  test("crédite le joueur et notifie l'interface", () => {
    const notifications: unknown[] = [];
    const listener = (event: Event) =>
      notifications.push((event as CustomEvent).detail);
    window.addEventListener("pointsEarned", listener);

    const user = awardPoints("lena", 20, { reason: "Niveau terminé" });

    window.removeEventListener("pointsEarned", listener);
    expect(user?.points).toBe(20);
    expect(loadUser("lena")?.points).toBe(20);
    expect(notifications).toEqual([
      { points: 20, reason: "Niveau terminé", totalPoints: 20 },
    ]);
  });

  test("compte pour les défis de la semaine quand les points viennent d'un jeu", () => {
    awardPoints("lena", 20, { gameId: "memoire" });
    expect(getChallengeData("lena").pointsEarned).toBe(20);
  });

  test("ne compte pas une récompense de défi dans les points de la semaine", () => {
    awardPoints("lena", 50, { reason: "Défi complété" });
    expect(loadUser("lena")?.points).toBe(50);
    expect(getChallengeData("lena").pointsEarned).toBe(0);
  });

  test("ne fait rien pour 0 point ou un joueur inconnu", () => {
    expect(awardPoints("lena", 0)).toBeNull();
    expect(awardPoints("personne", 10)).toBeNull();
    expect(loadUser("lena")?.points).toBe(0);
  });
});

describe("startGameSession", () => {
  test("enregistre la partie et crédite le bonus de lancement", () => {
    startGameSession("lena", "memoire");

    expect(loadUser("lena")?.points).toBe(START_BONUS);
    expect(getGameStats("lena").totalGamesPlayed).toBe(1);
    expect(getChallengeData("lena").gamesPlayed).toEqual(["memoire"]);
    expect(getChallengeData("lena").pointsEarned).toBe(START_BONUS);
  });

  test("l'historique retient les points réellement gagnés pendant la partie", () => {
    startGameSession("lena", "memoire");
    awardPoints("lena", 20, { gameId: "memoire" });
    awardPoints("lena", 50, { reason: "Défi complété" });

    const [play] = getGameHistory("lena");
    expect(play?.pointsEarned).toBe(START_BONUS + 20);
  });

  test("le GAME_STARTED envoyé ensuite par le jeu ne rapporte rien de plus", () => {
    startGameSession("lena", "memoire");
    awardPoints("lena", EVENT_POINTS.GAME_STARTED, { gameId: "memoire" });

    expect(loadUser("lena")?.points).toBe(START_BONUS);
  });
});
