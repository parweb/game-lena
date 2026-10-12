import { test, expect, describe } from "bun:test";
import { join } from "path";
import {
  GAME_EVENTS,
  EVENT_POINTS,
  START_BONUS,
  parseGameMessage,
} from "./protocol";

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

describe("games/game-api.js", () => {
  test("émet exactement les événements du contrat", async () => {
    const source = await Bun.file(
      join(import.meta.dir, "..", "games", "game-api.js"),
    ).text();
    const emitted = [...source.matchAll(/_sendMessage\(\s*"([A-Z_]+)"/g)].map(
      (match) => match[1]!,
    );
    expect(emitted.sort()).toEqual([...GAME_EVENTS].sort());
  });
});
