import { test, expect, describe, beforeEach } from "bun:test";
import { installBrowserEnv } from "../../../test/browser-env";
import { dateKey, getISOWeek } from "../../lib/dates";
import {
  getChallengeData,
  recordGamePlayed,
  recordStarsEarned,
  claimChallengeReward,
  repairChallenges,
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
      starsEarned: 0,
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
        starsEarned: 90,
        playDays: ["2020-01-01"],
        claimedRewards: ["play-3-games"],
      },
    });
    localStorage.setItem(KEY, stored);

    expect(getChallengeData("lena").starsEarned).toBe(0);
    expect(getChallengeData("lena").gamesPlayed).toEqual([]);
    expect(localStorage.getItem(KEY)).toBe(stored);
  });

  test("garde la progression de chaque joueur séparée", () => {
    recordStarsEarned("lena", 20);
    recordStarsEarned("noah", 5);
    expect(getChallengeData("lena").starsEarned).toBe(20);
    expect(getChallengeData("noah").starsEarned).toBe(5);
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

  test("cumule les étoiles de la semaine", () => {
    recordStarsEarned("lena", 20);
    recordStarsEarned("lena", 10);
    expect(getChallengeData("lena").starsEarned).toBe(30);
  });

  test("ne laisse réclamer une récompense qu'une fois", () => {
    expect(claimChallengeReward("lena", "play-3-games")).toBe(true);
    expect(claimChallengeReward("lena", "play-3-games")).toBe(false);
    expect(getChallengeData("lena").claimedRewards).toEqual(["play-3-games"]);
  });
});

describe("relecture", () => {
  test("ignore une semaine illisible et répare les champs faux", () => {
    expect(
      repairChallenges({
        lena: {
          weekNumber: 42,
          year: 2026,
          gamesPlayed: ["memoire", 3],
          starsEarned: "trente",
          playDays: "2026-10-12",
        },
        noah: { gamesPlayed: [] },
        mila: null,
      }),
    ).toEqual({
      lena: {
        weekNumber: 42,
        year: 2026,
        gamesPlayed: ["memoire"],
        starsEarned: 0,
        playDays: [],
        claimedRewards: [],
      },
    });
  });

  test("relit une semaine valide telle quelle", () => {
    recordStarsEarned("lena", 20);
    const raw = localStorage.getItem(KEY)!;
    installBrowserEnv();
    localStorage.setItem(KEY, raw);
    expect(getChallengeData("lena").starsEarned).toBe(20);
    expect(localStorage.getItem(`${KEY}.corrupted`)).toBeNull();
  });
});
