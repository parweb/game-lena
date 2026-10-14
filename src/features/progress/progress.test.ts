import { test, expect, describe, beforeEach, spyOn } from "bun:test";
import { installBrowserEnv } from "../../../test/browser-env";
import { EVENT_STARS, START_BONUS } from "../../../shared/protocol";
import { awardStars, startGameSession } from "./progress";
import { loadUser } from "../players/usersStore";
import { getChallengeData } from "./challengeStore";
import { computeGameStats, historyStore } from "./gameHistoryStore";

beforeEach(installBrowserEnv);

// L'historique d'un joueur, du plus récent au plus ancien, et ses statistiques
const historyOf = (userId: string) =>
  (historyStore.get()[userId] ?? []).toReversed();
const statsOf = (userId: string) =>
  computeGameStats(historyStore.get()[userId] ?? []);

describe("awardStars", () => {
  test("crédite le joueur et notifie l'interface", () => {
    const notifications: unknown[] = [];
    const listener = (event: Event) =>
      notifications.push((event as CustomEvent).detail);
    window.addEventListener("starsEarned", listener);

    const user = awardStars("lena", 20, { reason: "Niveau terminé" });

    window.removeEventListener("starsEarned", listener);
    expect(user?.stars).toBe(20);
    expect(loadUser("lena")?.stars).toBe(20);
    expect(notifications).toEqual([
      { stars: 20, reason: "Niveau terminé", totalStars: 20 },
    ]);
  });

  test("compte pour les défis de la semaine quand les étoiles viennent d'un jeu", () => {
    awardStars("lena", 20, { gameId: "memoire" });
    expect(getChallengeData("lena").starsEarned).toBe(20);
  });

  test("ne compte pas une récompense de défi dans les étoiles de la semaine", () => {
    awardStars("lena", 50, { reason: "Défi complété" });
    expect(loadUser("lena")?.stars).toBe(50);
    expect(getChallengeData("lena").starsEarned).toBe(0);
  });

  test("ne fait rien pour 0 étoile ou un joueur inconnu", () => {
    expect(awardStars("lena", 0)).toBeNull();
    // L'erreur signalée est attendue : elle ne doit pas encombrer la sortie
    const logged = spyOn(console, "error").mockImplementation(() => {});
    expect(awardStars("personne", 10)).toBeNull();
    expect(logged).toHaveBeenCalledTimes(1);
    logged.mockRestore();
    expect(loadUser("lena")?.stars).toBe(0);
  });
});

describe("série de jours", () => {
  test("des étoiles gagnées dans un jeu comptent pour la série", () => {
    awardStars("lena", 3, { gameId: "memoire" });
    expect(loadUser("lena")?.streakDays).toBe(1);
  });

  test("une récompense de défi ne la prolonge pas", () => {
    awardStars("lena", 8, { reason: "Défi complété" });
    expect(loadUser("lena")?.streakDays).toBeUndefined();
  });
});

describe("startGameSession", () => {
  test("enregistre la partie et crédite le bonus de lancement", () => {
    startGameSession("lena", "memoire");

    expect(loadUser("lena")?.stars).toBe(START_BONUS);
    expect(statsOf("lena").totalGamesPlayed).toBe(1);
    expect(getChallengeData("lena").gamesPlayed).toEqual(["memoire"]);
    expect(getChallengeData("lena").starsEarned).toBe(START_BONUS);
  });

  test("l'historique retient les étoiles réellement gagnées pendant la partie", () => {
    startGameSession("lena", "memoire");
    awardStars("lena", 20, { gameId: "memoire" });
    awardStars("lena", 50, { reason: "Défi complété" });

    const [play] = historyOf("lena");
    expect(play?.starsEarned).toBe(START_BONUS + 20);
  });

  test("le GAME_STARTED envoyé ensuite par le jeu ne rapporte rien de plus", () => {
    startGameSession("lena", "memoire");
    awardStars("lena", EVENT_STARS.GAME_STARTED, { gameId: "memoire" });

    expect(loadUser("lena")?.stars).toBe(START_BONUS);
  });
});
