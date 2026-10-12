import { test, expect, describe } from "bun:test";
import { dateKey, previousDateKey, getISOWeek } from "./dates";

describe("dateKey", () => {
  test("formate le jour local en YYYY-MM-DD", () => {
    expect(dateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(dateKey(new Date(2026, 11, 31))).toBe("2026-12-31");
  });

  test("reste sur le jour local juste après minuit", () => {
    expect(dateKey(new Date(2026, 9, 12, 0, 30))).toBe("2026-10-12");
  });
});

describe("previousDateKey", () => {
  test("recule d'un jour", () => {
    expect(previousDateKey("2026-10-12")).toBe("2026-10-11");
  });

  test("traverse les mois, les années et les années bissextiles", () => {
    expect(previousDateKey("2026-03-01")).toBe("2026-02-28");
    expect(previousDateKey("2028-03-01")).toBe("2028-02-29");
    expect(previousDateKey("2026-01-01")).toBe("2025-12-31");
  });
});

describe("getISOWeek", () => {
  test("donne la semaine d'une date ordinaire", () => {
    expect(getISOWeek(new Date(2026, 9, 12))).toEqual({ week: 42, year: 2026 });
  });

  test("garde la même semaine et la même année de part et d'autre du 1er janvier", () => {
    // Du lundi 29 décembre 2025 au dimanche 4 janvier 2026 : semaine 1 de 2026
    expect(getISOWeek(new Date(2025, 11, 29))).toEqual({ week: 1, year: 2026 });
    expect(getISOWeek(new Date(2025, 11, 31))).toEqual({ week: 1, year: 2026 });
    expect(getISOWeek(new Date(2026, 0, 1))).toEqual({ week: 1, year: 2026 });
    expect(getISOWeek(new Date(2026, 0, 4))).toEqual({ week: 1, year: 2026 });
  });

  test("rattache le début janvier à la dernière semaine de l'année précédente", () => {
    // Le 1er janvier 2027 est un vendredi : semaine 53 de 2026
    expect(getISOWeek(new Date(2027, 0, 1))).toEqual({ week: 53, year: 2026 });
  });
});
