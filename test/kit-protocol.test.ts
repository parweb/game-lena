import { test, expect, describe } from "bun:test";
import { join } from "path";
import {
  GAME_COMMANDS,
  GAME_EVENTS,
  gameCommand,
  gameStars,
} from "../shared/protocol";
import type { GameMessage } from "../shared/protocol";
import { GUEST_PLAYER_ID, STORAGE_KEYS } from "../src/lib/storageKeys";

// games/_kit/kit.js est du JavaScript sans types, servi tel quel aux jeux :
// rien ne le relie au contrat de shared/protocol.ts, sinon ces tests. Un nom
// mal recopié y ferait des messages que l'application ignore sans rien dire.
const kit = await Bun.file(
  join(import.meta.dir, "..", "games", "_kit", "kit.js"),
).text();

describe("games/_kit/kit.js parle le langage de shared/protocol.ts", () => {
  test("ses messages à l'application sont des GAME_EVENT", () => {
    const type: GameMessage["type"] = "GAME_EVENT";
    const posted = [...kit.matchAll(/\btype:\s*"([A-Z_]+)"/g)].map(
      (match) => match[1],
    );
    // Le seul type de message que le kit envoie
    expect(posted).toEqual([type]);
  });

  test("il envoie chacun des événements du contrat, et rien d'autre", () => {
    const sent = [...kit.matchAll(/\bsend\(\s*"([A-Z_]+)"/g)].map(
      (match) => match[1],
    );
    expect([...new Set(sent)].sort()).toEqual([...GAME_EVENTS].sort());
  });

  test("il comprend les commandes et les crédits d'étoiles de l'application", () => {
    for (const command of GAME_COMMANDS) {
      expect(kit).toContain(`"${gameCommand(command).type}"`);
      expect(kit).toContain(`"${command}"`);
    }
    expect(kit).toContain(`"${gameStars(0).type}"`);
  });

  test("il range ses données sous les clés de l'application", () => {
    expect(kit).toContain(`"${STORAGE_KEYS.soundMuted}"`);
    expect(kit).toContain(`"${STORAGE_KEYS.selectedUserId}"`);
    expect(kit).toContain(`"${STORAGE_KEYS.gameDataPrefix}"`);
    // Le joueur de repli, dont l'application purge aussi les sauvegardes
    expect(kit).toContain(`"${GUEST_PLAYER_ID}"`);
  });
});
