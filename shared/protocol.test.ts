import { test, expect, describe } from "bun:test";
import { join } from "path";
import {
  GAME_EVENTS,
  EVENT_POINTS,
  START_BONUS,
  MAX_PAID_PER_LEVEL,
  MAX_PAID_PER_RUN,
  newRun,
  scoreEvent,
  parseGameMessage,
} from "./protocol";
import type { GameEventData, GameEventName, RunState } from "./protocol";

describe("parseGameMessage", () => {
  test("accepte un événement du contrat", () => {
    const message = parseGameMessage({
      type: "GAME_EVENT",
      event: "LEVEL_COMPLETED",
      data: { level: 2 },
    });
    expect(message?.event).toBe("LEVEL_COMPLETED");
    expect(message?.data?.level).toBe(2);
  });

  test("accepte un événement sans données", () => {
    const message = parseGameMessage({
      type: "GAME_EVENT",
      event: "GAME_COMPLETED",
    });
    expect(message?.event).toBe("GAME_COMPLETED");
    expect(message?.data).toBeUndefined();
  });

  test("refuse ce qui n'est pas un message de jeu", () => {
    expect(parseGameMessage(null)).toBeNull();
    expect(parseGameMessage("GAME_EVENT")).toBeNull();
    expect(
      parseGameMessage({ type: "AUTRE", event: "GAME_STARTED" }),
    ).toBeNull();
    expect(parseGameMessage({ type: "GAME_EVENT" })).toBeNull();
  });

  test("refuse un événement hors contrat", () => {
    expect(
      parseGameMessage({ type: "GAME_EVENT", event: "POINTS_GRATUITS" }),
    ).toBeNull();
  });

  test("ne retient pas les points annoncés par le jeu", () => {
    const message = parseGameMessage({
      type: "GAME_EVENT",
      event: "ACTION_PERFORMED",
      points: 9999,
    });
    expect(message).toEqual({
      type: "GAME_EVENT",
      event: "ACTION_PERFORMED",
      data: undefined,
    });
  });

  test("écarte les données mal typées", () => {
    const message = parseGameMessage({
      type: "GAME_EVENT",
      event: "ACTION_PERFORMED",
      data: { action: 42, level: "3", item: "étoile" },
    });
    expect(message?.data).toEqual({
      level: undefined,
      achievement: undefined,
      action: undefined,
      item: "étoile",
    });
  });
});

describe("barème", () => {
  test("donne une valeur positive ou nulle à chaque événement", () => {
    for (const event of GAME_EVENTS) {
      expect(EVENT_POINTS[event]).toBeGreaterThanOrEqual(0);
    }
  });

  test("ne paie le lancement qu'une fois, par le bonus du shell", () => {
    expect(START_BONUS).toBe(5);
    expect(EVENT_POINTS.GAME_STARTED).toBe(0);
  });
});

describe("games/_kit/kit.js", () => {
  test("émet exactement les événements du contrat", async () => {
    const source = await Bun.file(
      join(import.meta.dir, "..", "games", "_kit", "kit.js"),
    ).text();
    const emitted = [...source.matchAll(/\bsend\("([A-Z_]+)"/g)].map(
      (match) => match[1]!,
    );
    expect(emitted.sort()).toEqual([...GAME_EVENTS].sort());
  });
});

describe("barème par manche", () => {
  // Joue une suite d'événements et retourne les points de chacun
  function play(
    events: [GameEventName, GameEventData?][],
    start: RunState = newRun(),
  ): number[] {
    let run = start;
    return events.map(([event, data]) => {
      const result = scoreEvent(run, { type: "GAME_EVENT", event, data });
      run = result.run;
      return result.points;
    });
  }
  const repeat = (event: GameEventName, times: number) =>
    Array.from({ length: times }, (): [GameEventName] => [event]);
  const sum = (points: number[]) => points.reduce((a, b) => a + b, 0);

  test("paie chaque événement à sa valeur", () => {
    expect(
      play([
        ["ACTION_PERFORMED"],
        ["ITEM_COLLECTED"],
        ["LEVEL_COMPLETED", { level: 1 }],
        ["ACHIEVEMENT_UNLOCKED", { achievement: "sans faute" }],
        ["GAME_COMPLETED"],
      ]),
    ).toEqual([2, 10, 20, 30, 50]);
  });

  test("plafonne les petites actions et les objets dans un niveau", () => {
    const actions = play(repeat("ACTION_PERFORMED", 80));
    expect(sum(actions)).toBe(MAX_PAID_PER_LEVEL.ACTION_PERFORMED * 2);
    const items = play(repeat("ITEM_COLLECTED", 80));
    expect(sum(items)).toBe(MAX_PAID_PER_LEVEL.ITEM_COLLECTED * 10);
  });

  test("compte actions et objets à neuf après chaque niveau payé", () => {
    const full = MAX_PAID_PER_LEVEL.ACTION_PERFORMED;
    const points = play([
      ...repeat("ACTION_PERFORMED", full),
      ["LEVEL_COMPLETED", { level: 1 }],
      ...repeat("ACTION_PERFORMED", full),
      // Le même niveau rejoué n'est pas payé : il n'ouvre pas un nouveau compte
      ["LEVEL_COMPLETED", { level: 1 }],
      ["ACTION_PERFORMED"],
    ]);
    expect(sum(points)).toBe(full * 2 + 20 + full * 2);
  });

  test("ne paie pas deux fois un niveau rejoué", () => {
    expect(
      play([
        ["LEVEL_COMPLETED", { level: 1 }],
        ["LEVEL_COMPLETED", { level: 1 }],
        ["LEVEL_COMPLETED", { level: 2 }],
      ]),
    ).toEqual([20, 0, 20]);
  });

  test("ne paie pas deux fois le même succès", () => {
    expect(
      play([
        ["ACHIEVEMENT_UNLOCKED", { achievement: "sans faute" }],
        ["ACHIEVEMENT_UNLOCKED", { achievement: "sans faute" }],
      ]),
    ).toEqual([30, 0]);
  });

  test("ne paie pas une fin de partie sans rien avoir gagné avant", () => {
    expect(play([["GAME_COMPLETED"], ["GAME_COMPLETED"]])).toEqual([0, 0]);
  });

  test("repart d'une manche neuve après la fin de partie", () => {
    expect(
      play([
        ["LEVEL_COMPLETED", { level: 1 }],
        ["GAME_COMPLETED"],
        ["GAME_COMPLETED"],
        ["LEVEL_COMPLETED", { level: 1 }],
        ["GAME_COMPLETED"],
      ]),
    ).toEqual([20, 50, 0, 20, 50]);
  });

  test("repart d'une manche neuve quand le jeu redémarre", () => {
    expect(
      play([
        ...repeat("ITEM_COLLECTED", MAX_PAID_PER_LEVEL.ITEM_COLLECTED + 1),
        ["GAME_STARTED"],
        ["ITEM_COLLECTED"],
      ]).slice(-4),
    ).toEqual([10, 0, 0, 10]);
  });

  test("borne ce qu'une manche peut rapporter, quoi qu'envoie le jeu", () => {
    // Un jeu emballé : des centaines d'actions et d'objets entre chacun de ses
    // cinquante niveaux, et autant de succès
    const everything = play([
      ...Array.from({ length: 50 }, (_, level) => [
        ...repeat("ACTION_PERFORMED", 500),
        ...repeat("ITEM_COLLECTED", 500),
        ["LEVEL_COMPLETED", { level }] as [GameEventName, GameEventData],
        ["ACHIEVEMENT_UNLOCKED", { achievement: `succès ${level}` }] as [
          GameEventName,
          GameEventData,
        ],
      ]).flat(),
      ["GAME_COMPLETED"],
    ]);
    const perLevel =
      MAX_PAID_PER_LEVEL.ACTION_PERFORMED * 2 +
      MAX_PAID_PER_LEVEL.ITEM_COLLECTED * 10;
    const levels = MAX_PAID_PER_RUN.LEVEL_COMPLETED;
    // Le compte repart après chaque niveau payé, donc une fois de plus qu'il
    // n'y a de niveaux payés ; ensuite plus rien ne le rouvre
    expect(sum(everything)).toBe(
      (levels + 1) * perLevel +
        levels * 20 +
        MAX_PAID_PER_RUN.ACHIEVEMENT_UNLOCKED * 30 +
        50,
    );
  });
});
