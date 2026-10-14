import { test, expect } from "bun:test";
import { existsSync } from "fs";
import { join } from "path";

// Le paquet npm « bun » (dépendance pair de bun-plugin-tailwind) pose un binaire vide
// dans node_modules/.bin : il masquerait le vrai bun dans tous les scripts du projet.
// bunfig.toml désactive l'installation des dépendances pair pour l'éviter.
test("aucun binaire bun dans node_modules ne masque celui du système", () => {
  const shim = join(import.meta.dir, "..", "node_modules", ".bin", "bun");
  expect(existsSync(shim)).toBe(false);
});

// scripts/perfect-runs.ts est en @ts-nocheck : la forme de ses entrées n'est
// vérifiée qu'ici (et par check-stars avant de jouer)
test("les manches parfaites de check-stars sont bien formées, une par jeu", async () => {
  const { PERFECT_RUNS } = await import("../scripts/perfect-runs");
  const { perfectRunProblems } =
    await import("../scripts/lib/perfect-runs-check");
  expect(perfectRunProblems(PERFECT_RUNS)).toEqual([]);
});

test("la vérification des manches parfaites relève les entrées mal formées", async () => {
  const { perfectRunProblems } =
    await import("../scripts/lib/perfect-runs-check");
  const play = async () => {};
  const problems = perfectRunProblems({
    "jeu-inconnu": { play, successes: 1, levels: 0 },
    memoire: {
      play,
      successes: [5, 2],
      levels: "3",
      scor: "#score",
      poor: { play, successes: 1, gagne: true },
    },
  });
  expect(problems).toContain(
    "jeu-inconnu : absent du catalogue (shared/catalog.ts)",
  );
  expect(problems).toContain("memoire : clé inconnue « scor »");
  expect(problems).toContain("memoire : clé inconnue « poor.gagne »");
  expect(problems).toContain("memoire : levels n'est pas un nombre");
  expect(problems).toContain(
    "memoire : successes n'est ni un nombre, ni une fourchette [min, max]",
  );
  expect(problems).toContain("sans manche parfaite : ombres");
});
