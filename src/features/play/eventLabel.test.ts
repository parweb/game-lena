import { test, expect, describe } from "bun:test";
import { GAME_EVENTS } from "../../../shared/protocol";
import { eventLabel } from "./eventLabel";

describe("eventLabel", () => {
  test("reprend le libellé donné par le jeu", () => {
    expect(
      eventLabel({
        type: "GAME_EVENT",
        event: "ACTION_PERFORMED",
        data: { action: "Paire trouvée" },
      }),
    ).toBe("Paire trouvée");
    expect(
      eventLabel({
        type: "GAME_EVENT",
        event: "ITEM_COLLECTED",
        data: { item: "Étoile" },
      }),
    ).toBe("Étoile");
  });

  test("donne une phrase en français pour chaque événement, jamais son nom technique", () => {
    for (const event of GAME_EVENTS) {
      const label = eventLabel({ type: "GAME_EVENT", event });
      expect(label).not.toBe("");
      expect(label).not.toContain("_");
    }
    expect(eventLabel({ type: "GAME_EVENT", event: "LEVEL_COMPLETED" })).toBe(
      "Niveau terminé",
    );
  });
});
