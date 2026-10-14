import { test, expect, describe } from "bun:test";
import {
  nextStreak,
  countConsecutiveDays,
  currentStreak,
  longestRun,
} from "./streak";

describe("nextStreak", () => {
  test("démarre à 1 pour une première partie", () => {
    expect(nextStreak(undefined, undefined, "2026-10-12")).toBe(1);
  });

  test("ne change pas quand on rejoue le même jour", () => {
    expect(nextStreak("2026-10-12", 4, "2026-10-12")).toBe(4);
  });

  test("augmente de 1 quand on a joué la veille", () => {
    expect(nextStreak("2026-10-11", 4, "2026-10-12")).toBe(5);
  });

  test("repart à 1 après un jour sans jouer", () => {
    expect(nextStreak("2026-10-10", 4, "2026-10-12")).toBe(1);
  });

  test("repart à 1 après une remise à zéro parentale", () => {
    expect(nextStreak(undefined, 0, "2026-10-12")).toBe(1);
  });
});

describe("countConsecutiveDays", () => {
  test("vaut 0 sans aucun jour joué", () => {
    expect(countConsecutiveDays([], "2026-10-12")).toBe(0);
  });

  test("compte les jours consécutifs jusqu'à aujourd'hui", () => {
    const days = ["2026-10-10", "2026-10-11", "2026-10-12"];
    expect(countConsecutiveDays(days, "2026-10-12")).toBe(3);
  });

  test("tolère de ne pas avoir encore joué aujourd'hui", () => {
    const days = ["2026-10-10", "2026-10-11"];
    expect(countConsecutiveDays(days, "2026-10-12")).toBe(2);
  });

  test("vaut 0 si le dernier jour joué est avant-hier", () => {
    expect(countConsecutiveDays(["2026-10-10"], "2026-10-12")).toBe(0);
  });

  test("s'arrête au premier jour manquant", () => {
    const days = ["2026-10-08", "2026-10-11", "2026-10-12"];
    expect(countConsecutiveDays(days, "2026-10-12")).toBe(2);
  });

  test("ignore les doublons et l'ordre", () => {
    const days = ["2026-10-12", "2026-10-11", "2026-10-12"];
    expect(countConsecutiveDays(days, "2026-10-12")).toBe(2);
  });
});

describe("currentStreak", () => {
  test("garde la série quand le dernier jour joué est aujourd'hui ou hier", () => {
    expect(currentStreak("2026-10-12", 4, "2026-10-12")).toBe(4);
    expect(currentStreak("2026-10-11", 4, "2026-10-12")).toBe(4);
  });

  test("affiche 0 quand la série est rompue", () => {
    expect(currentStreak("2026-10-10", 4, "2026-10-12")).toBe(0);
    expect(currentStreak(undefined, undefined, "2026-10-12")).toBe(0);
  });
});

describe("longestRun", () => {
  test("trouve la plus longue suite de jours consécutifs", () => {
    expect(longestRun([])).toBe(0);
    expect(
      longestRun(["2026-10-05", "2026-10-06", "2026-10-07", "2026-10-09"]),
    ).toBe(3);
    expect(longestRun(["2026-10-31", "2026-11-01"])).toBe(2);
  });
});
