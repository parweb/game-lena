import { test, expect, beforeEach } from "bun:test";
import { installBrowserEnv } from "../../test/browser-env";
import { getISOWeek } from "../utils/dates";
import { getChallengeData, recordGamePlayed } from "./challengeStore";

beforeEach(installBrowserEnv);

test("un jeu joué sous son ancien id n'est pas compté deux fois", () => {
  const { week, year } = getISOWeek();
  localStorage.setItem(
    "game-lena-challenge-progress-lena",
    JSON.stringify({
      weekNumber: week,
      year,
      gamesPlayed: ["koala-basic", "memoire"],
      pointsEarned: 10,
      playDays: [],
      claimedRewards: [],
    }),
  );

  recordGamePlayed("lena", "koala-biquette");

  expect(getChallengeData("lena").gamesPlayed).toEqual([
    "koala-biquette",
    "memoire",
  ]);
});
