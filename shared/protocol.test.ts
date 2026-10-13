import { test, expect, describe } from "bun:test";
import { join } from "path";
import {
  GAME_EVENTS,
  EVENT_POINTS,
  START_BONUS,
  MAX_LEVELS_PER_RUN,
  MAX_STARS_PER_LEVEL,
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
    // Les objets et les succès de l'ancien barème n'existent plus
    expect(
      parseGameMessage({ type: "GAME_EVENT", event: "ITEM_COLLECTED" }),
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
      data: { action: 42, level: "3", autre: "étoile" },
    });
    expect(message?.data).toEqual({ level: undefined, action: undefined });
  });
});

describe("barème", () => {
  test("donne une valeur positive ou nulle à chaque événement", () => {
    for (const event of GAME_EVENTS) {
      expect(EVENT_POINTS[event]).toBeGreaterThanOrEqual(0);
    }
  });

  test("tient dans ce qu'un enfant de 3 à 6 ans peut compter", () => {
    // Une réussite, une étoile ; les grands moments en donnent quelques-unes
    expect(EVENT_POINTS.ACTION_PERFORMED).toBe(1);
    expect(EVENT_POINTS.LEVEL_COMPLETED).toBeLessThanOrEqual(5);
    expect(EVENT_POINTS.GAME_COMPLETED).toBeLessThanOrEqual(5);
  });

  test("ne paie le lancement qu'une fois, par le bonus du shell", () => {
    expect(START_BONUS).toBe(1);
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

describe("barème d'une manche", () => {
  // Joue une suite d'événements et retourne les étoiles de chacun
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

  test("une réussite, une étoile ; trois pour un niveau, cinq pour finir", () => {
    expect(
      play([
        ["ACTION_PERFORMED"],
        ["LEVEL_COMPLETED", { level: 1 }],
        ["GAME_COMPLETED"],
      ]),
    ).toEqual([1, 3, 5]);
  });

  test("finir est fêté même sans une seule réussite, si un niveau a été terminé", () => {
    // Un quiz mené au bout avec toutes les réponses fausses : ses paliers et
    // sa fin sont payés, personne ne repart les mains vides d'avoir joué
    expect(
      play([
        ["GAME_STARTED"],
        ["LEVEL_COMPLETED", { level: 1 }],
        ["LEVEL_COMPLETED", { level: 2 }],
        ["GAME_COMPLETED"],
      ]),
    ).toEqual([0, 3, 3, 5]);
  });

  test("ne paie pas une fin de partie où rien ne s'est passé", () => {
    expect(play([["GAME_COMPLETED"], ["GAME_COMPLETED"]])).toEqual([0, 0]);
  });

  test("ne paie pas deux fois un niveau rejoué", () => {
    expect(
      play([
        ["LEVEL_COMPLETED", { level: 1 }],
        ["LEVEL_COMPLETED", { level: 1 }],
        ["LEVEL_COMPLETED", { level: 2 }],
      ]),
    ).toEqual([3, 0, 3]);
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
    ).toEqual([3, 5, 0, 3, 5]);
  });

  test("repart d'une manche neuve quand le jeu redémarre", () => {
    expect(
      play([
        ["LEVEL_COMPLETED", { level: 1 }],
        ["GAME_STARTED"],
        ["LEVEL_COMPLETED", { level: 1 }],
      ]),
    ).toEqual([3, 0, 3]);
  });

  test("le garde-fou des réussites se compte par niveau", () => {
    const full = MAX_STARS_PER_LEVEL;
    const points = play([
      ...repeat("ACTION_PERFORMED", full + 20),
      ["LEVEL_COMPLETED", { level: 1 }],
      ...repeat("ACTION_PERFORMED", full),
      // Le même niveau rejoué n'est pas payé : il n'ouvre pas un nouveau compte
      ["LEVEL_COMPLETED", { level: 1 }],
      ["ACTION_PERFORMED"],
    ]);
    expect(sum(points)).toBe(full + 3 + full);
  });

  test("borne ce qu'une manche peut rapporter, quoi qu'envoie le jeu", () => {
    // Un jeu emballé : des centaines de réussites entre chacun de ses cinquante niveaux
    const everything = play([
      ...Array.from({ length: 50 }, (_, level) => [
        ...repeat("ACTION_PERFORMED", 500),
        ["LEVEL_COMPLETED", { level }] as [GameEventName, GameEventData],
      ]).flat(),
      ["GAME_COMPLETED"],
    ]);
    // Le compte des réussites repart après chaque niveau payé, donc une fois
    // de plus qu'il n'y a de niveaux payés ; ensuite plus rien ne le rouvre
    expect(sum(everything)).toBe(
      (MAX_LEVELS_PER_RUN + 1) * MAX_STARS_PER_LEVEL +
        MAX_LEVELS_PER_RUN * 3 +
        5,
    );
  });
});
