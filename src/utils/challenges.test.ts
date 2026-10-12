import { test, expect, describe } from "bun:test";
import { getChallengeProgress } from "./challenges";
import type { Challenge } from "./challenges";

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
