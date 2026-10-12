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
    pointsEarned: 140,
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

  test("compte les points gagnés", () => {
    expect(getChallengeProgress(data, challenge("earn_points"), today)).toBe(
      140,
    );
  });

  test("compte les jours consécutifs", () => {
    expect(getChallengeProgress(data, challenge("play_streak"), today)).toBe(2);
  });
});
