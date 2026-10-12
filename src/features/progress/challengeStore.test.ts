import { test, expect, describe, beforeEach } from "bun:test";
import { installBrowserEnv } from "../../../test/browser-env";
import { dateKey, getISOWeek } from "../../lib/dates";
import {
  getChallengeData,
  recordGamePlayed,
  recordPointsEarned,
  claimChallengeReward,
} from "./challengeStore";

beforeEach(installBrowserEnv);

const KEY = "game-lena-challenges";

describe("progression de la semaine", () => {
  test("part de zéro pour un joueur sans données", () => {
    const { week, year } = getISOWeek();
    expect(getChallengeData("lena")).toEqual({
      weekNumber: week,
      year,
      gamesPlayed: [],
      pointsEarned: 0,
      playDays: [],
      claimedRewards: [],
    });
  });

  test("ignore la progression d'une semaine passée, sans rien écrire en lisant", () => {
    const stored = JSON.stringify({
      lena: {
        weekNumber: 1,
        year: 2020,
        gamesPlayed: ["memoire"],
        pointsEarned: 90,
        playDays: ["2020-01-01"],
        claimedRewards: ["play-3-games"],
      },
    });
    localStorage.setItem(KEY, stored);

    expect(getChallengeData("lena").pointsEarned).toBe(0);
    expect(getChallengeData("lena").gamesPlayed).toEqual([]);
    expect(localStorage.getItem(KEY)).toBe(stored);
  });

  test("garde la progression de chaque joueur séparée", () => {
    recordPointsEarned("lena", 20);
    recordPointsEarned("noah", 5);
    expect(getChallengeData("lena").pointsEarned).toBe(20);
    expect(getChallengeData("noah").pointsEarned).toBe(5);
    expect(Object.keys(JSON.parse(localStorage.getItem(KEY)!))).toEqual([
      "lena",
      "noah",
    ]);
  });
});

describe("enregistrements", () => {
  test("compte un jeu une seule fois et date le jour joué", () => {
    recordGamePlayed("lena", "memoire");
    recordGamePlayed("lena", "memoire");
    recordGamePlayed("lena", "pendu");

    const data = getChallengeData("lena");
    expect(data.gamesPlayed).toEqual(["memoire", "pendu"]);
    expect(data.playDays).toEqual([dateKey()]);
  });

  test("cumule les points de la semaine", () => {
    recordPointsEarned("lena", 20);
    recordPointsEarned("lena", 10);
    expect(getChallengeData("lena").pointsEarned).toBe(30);
  });

  test("ne laisse réclamer une récompense qu'une fois", () => {
    expect(claimChallengeReward("lena", "play-3-games")).toBe(true);
    expect(claimChallengeReward("lena", "play-3-games")).toBe(false);
    expect(getChallengeData("lena").claimedRewards).toEqual(["play-3-games"]);
  });
});
