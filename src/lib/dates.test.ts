import { test, expect, describe } from "bun:test";
import {
  dateKey,
  previousDateKey,
  getISOWeek,
  calendarDaysBetween,
  formatRelativeDate,
} from "./dates";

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

describe("calendarDaysBetween", () => {
  test("compte les jours du calendrier, pas des tranches de 24 heures", () => {
    const lateYesterday = new Date(2026, 9, 11, 23, 50);
    const earlyToday = new Date(2026, 9, 12, 0, 10);
    expect(calendarDaysBetween(lateYesterday, earlyToday)).toBe(1);
    expect(
      calendarDaysBetween(new Date(2026, 9, 12, 1), new Date(2026, 9, 12, 23)),
    ).toBe(0);
    expect(
      calendarDaysBetween(new Date(2026, 9, 9, 22), new Date(2026, 9, 12, 8)),
    ).toBe(3);
  });

  test("ne se trompe pas au changement d'heure", () => {
    expect(
      calendarDaysBetween(new Date(2026, 2, 28, 12), new Date(2026, 2, 30, 12)),
    ).toBe(2);
  });
});

describe("formatRelativeDate", () => {
  const now = new Date(2026, 9, 12, 8, 0);

  test("dit hier pour la veille au soir, même moins de 24 heures avant", () => {
    expect(formatRelativeDate(new Date(2026, 9, 11, 21).getTime(), now)).toBe(
      "Hier",
    );
  });

  test("dit aujourd'hui, il y a n jours, ou jamais", () => {
    expect(formatRelativeDate(new Date(2026, 9, 12, 7).getTime(), now)).toBe(
      "Aujourd'hui",
    );
    expect(formatRelativeDate(new Date(2026, 9, 9, 23).getTime(), now)).toBe(
      "Il y a 3 jours",
    );
    expect(formatRelativeDate(undefined, now)).toBe("Jamais");
  });
});
