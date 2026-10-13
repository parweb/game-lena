// Conventions que tous les jeux respectent : ce que le kit fournit,
// un jeu ne le refait pas de son côté.
import { test, expect, describe } from "bun:test";
import { join } from "path";
import { games, gameFileName } from "../shared/catalog";
import { STORAGE_KEYS } from "../src/lib/storageKeys";
import {
  GAME_COMMANDS,
  MAX_PAID_PER_LEVEL,
  gameCommand,
  gamePoints,
} from "../shared/protocol";

const gamesDir = join(import.meta.dir, "..", "games");

const sources = await Promise.all(
  games.map(async (game) => ({
    id: game.id,
    html: await Bun.file(join(gamesDir, gameFileName(game.id))).text(),
  })),
);

// Jeux dont le source contient le motif
function offenders(pattern: RegExp): string[] {
  return sources.filter(({ html }) => pattern.test(html)).map(({ id }) => id);
}

describe("conventions des jeux", () => {
  test("chaque jeu charge le kit", () => {
    const missing = sources
      .filter(
        ({ html }) => !html.includes('<script src="_kit/kit.js"></script>'),
      )
      .map(({ id }) => id);
    expect(missing).toEqual([]);
  });

  test("aucun jeu ne dépend d'un serveur extérieur", () => {
    expect(offenders(/https?:\/\/(?!www\.w3\.org)/)).toEqual([]);
  });

  test("aucun jeu n'enveloppe ou ne garde ses appels à GameAPI", () => {
    expect(offenders(/safeGameEvent|typeof GameAPI|window\.GameAPI/)).toEqual(
      [],
    );
  });

  test("aucun jeu ne recopie les confettis du kit", () => {
    expect(offenders(/function (?:launch|animate)Confetti/)).toEqual([]);
  });

  test("aucun jeu ne crée son contexte audio ni ne contourne la sortie du kit", () => {
    expect(offenders(/new \(?\s*(?:window\.)?(?:webkit)?AudioContext/)).toEqual(
      [],
    );
    expect(offenders(/\.destination\b/)).toEqual([]);
  });

  test("chaque jeu a son aide, que seul le kit ouvre", () => {
    const missing = sources
      .filter(({ html }) => html.split('<div id="help"').length !== 2)
      .map(({ id }) => id);
    expect(missing).toEqual([]);
    // Ni écran de démarrage, ni bouton qui lance la partie
    expect(
      offenders(/id="(?:startScreen|start-screen|titleScreen|startBtn)"/),
    ).toEqual([]);
    expect(offenders(/GameKit\.help\b/)).toEqual([]);
  });

  test("chaque jeu charge les styles de l'aide", () => {
    const missing = sources
      .filter(
        ({ html }) =>
          !html.includes('href="_kit/kit.css"') &&
          !html.includes('href="_kit/help.css"'),
      )
      .map(({ id }) => id);
    expect(missing).toEqual([]);
  });

  test("aucun jeu n'a son propre bouton de son ou de plein écran", () => {
    expect(
      offenders(/requestFullscreen|exitFullscreen|fullscreenElement/),
    ).toEqual([]);
    expect(offenders(/id="(?:soundBtn|fullscreenBtn|muteBtn)"/)).toEqual([]);
    expect(offenders(/soundEnabled|soundOn\b|toggleSound/)).toEqual([]);
  });

  test("aucun jeu n'écrit lui-même dans localStorage", () => {
    expect(offenders(/\blocalStorage\b/)).toEqual([]);
  });
});

describe("barème dans les jeux", () => {
  const source = (id: string) => sources.find((game) => game.id === id)!.html;

  test("mémoire : retourner une carte ne rapporte rien, seule la paire trouvée compte", () => {
    expect(source("memoire")).not.toContain("itemCollected");
    expect(source("memoire")).toContain("actionPerformed(");
  });

  test("aucun jeu ne signale une erreur comme une action à payer", () => {
    expect(offenders(/GameAPI\.\w+\("(?:erreur|mauvaise|fausse)/i)).toEqual([]);
  });

  test("falling-cube : toutes les étoiles d'une vague sont payées", () => {
    // Au-delà du garde-fou, une étoile ne rapporterait rien : le score s'arrêterait
    const stars = Number(
      source("falling-cube").match(/const STARS_PER_WAVE = (\d+);/)?.[1],
    );
    expect(stars).toBeGreaterThan(0);
    expect(stars).toBeLessThanOrEqual(MAX_PAID_PER_LEVEL.ACTION_PERFORMED);
    expect(source("falling-cube")).not.toContain("itemCollected");
    expect(source("falling-cube")).not.toContain("levelCompleted");
  });

  test("serpent : un fruit mangé est signalé une fois, pas deux", () => {
    expect(source("serpent")).not.toContain("actionPerformed");
    expect(source("serpent")).toContain("itemCollected(");
  });
});

describe("kit", () => {
  test("partage les clés de stockage de l'application", async () => {
    const kit = await Bun.file(join(gamesDir, "_kit", "kit.js")).text();
    expect(kit).toContain(`"${STORAGE_KEYS.soundMuted}"`);
    expect(kit).toContain(`"${STORAGE_KEYS.selectedUserId}"`);
    expect(kit).toContain(`"${STORAGE_KEYS.gameDataPrefix}"`);
  });

  test("répond aux demandes de l'application", async () => {
    const kit = await Bun.file(join(gamesDir, "_kit", "kit.js")).text();
    expect(kit).toContain(`"${gameCommand("SHOW_HELP").type}"`);
    for (const command of GAME_COMMANDS) {
      expect(kit).toContain(`"${command}"`);
    }
  });

  test("reçoit les points crédités par l'application", async () => {
    const kit = await Bun.file(join(gamesDir, "_kit", "kit.js")).text();
    expect(kit).toContain(`"${gamePoints(0).type}"`);
  });
});
