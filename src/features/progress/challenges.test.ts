import { test, expect, describe } from "bun:test";
import { getWeeklyChallenges, getChallengeProgress } from "./challenges";
import type { Challenge } from "./challenges";

describe("getWeeklyChallenges", () => {
  test("propose 3 défis distincts", () => {
    const challenges = getWeeklyChallenges(new Date(2026, 9, 12));
    expect(challenges).toHaveLength(3);
    expect(new Set(challenges.map((c) => c.id)).size).toBe(3);
  });

  test("garde les mêmes défis du lundi au dimanche", () => {
    const monday = getWeeklyChallenges(new Date(2026, 9, 12));
    const sunday = getWeeklyChallenges(new Date(2026, 9, 18));
    expect(sunday).toEqual(monday);
  });

  test("ne change pas de défis au 1er janvier en milieu de semaine", () => {
    const beforeNewYear = getWeeklyChallenges(new Date(2025, 11, 31));
    const afterNewYear = getWeeklyChallenges(new Date(2026, 0, 1));
    expect(afterNewYear).toEqual(beforeNewYear);
  });
});

describe("getChallengeProgress", () => {
  const data = {
    gamesPlayed: ["memoire", "pendu"],
    starsEarned: 140,
    playDays: ["2026-10-11", "2026-10-12"],
  };
  const challenge = (type: Challenge["type"]): Challenge => ({
    id: "test",
    title: "",
    description: "",
    emoji: "",
    type,
    target: 3,
    reward: 10,
  });
  const today = new Date(2026, 9, 12);

  test("compte les jeux différents joués", () => {
    expect(getChallengeProgress(data, challenge("play_games"), today)).toBe(2);
  });

  test("compte les étoiles gagnées", () => {
    expect(getChallengeProgress(data, challenge("earn_stars"), today)).toBe(
      140,
    );
  });

  test("compte les jours consécutifs", () => {
    expect(getChallengeProgress(data, challenge("play_streak"), today)).toBe(2);
  });
});

describe("défi de série", () => {
  const streak: Challenge = {
    id: "streak-3-days",
    title: "",
    description: "",
    emoji: "",
    type: "play_streak",
    target: 3,
    reward: 8,
  };

  test("une série atteinte reste acquise après un jour sans jouer", () => {
    const data = {
      gamesPlayed: [],
      starsEarned: 0,
      playDays: ["2026-10-12", "2026-10-13", "2026-10-14"],
    };
    expect(getChallengeProgress(data, streak, new Date(2026, 9, 16))).toBe(3);
  });

  test("une série rompue avant d'être atteinte repart de zéro", () => {
    const data = {
      gamesPlayed: [],
      starsEarned: 0,
      playDays: ["2026-10-12", "2026-10-13"],
    };
    expect(getChallengeProgress(data, streak, new Date(2026, 9, 16))).toBe(0);
  });
});
