// scripts/perfect-runs.ts est en @ts-nocheck (ses pilotes parlent aux
// variables des jeux) : TypeScript n'y vérifie rien, pas même la forme des
// entrées. Elle est vérifiée ici, à l'exécution, par check-stars avant de
// jouer et par test/tooling.test.ts.
import { games } from "../../shared/catalog";

const RUN_KEYS = ["play", "successes", "levels", "score", "poor"];
const POOR_KEYS = ["play", "successes", "levels", "win"];

const isCount = (value: unknown) =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;

/**
 * Ce qui ne va pas dans les manches parfaites : clés inconnues, types,
 * jeux absents du catalogue, jeux du catalogue sans manche parfaite (ces
 * derniers commencent par « sans manche parfaite »).
 */
export function perfectRunProblems(runs: Record<string, unknown>): string[] {
  const problems: string[] = [];
  const catalog = new Set(games.map((game) => game.id));

  for (const [id, run] of Object.entries(runs)) {
    const wrong = (what: string) => problems.push(`${id} : ${what}`);
    if (!catalog.has(id)) wrong("absent du catalogue (shared/catalog.ts)");
    if (typeof run !== "object" || run === null) {
      wrong("n'est pas un objet");
      continue;
    }
    const entry = run as Record<string, unknown>;
    for (const key of Object.keys(entry)) {
      if (!RUN_KEYS.includes(key)) wrong(`clé inconnue « ${key} »`);
    }
    if (typeof entry.play !== "function") wrong("play n'est pas une fonction");
    const { successes } = entry;
    const range =
      Array.isArray(successes) &&
      successes.length === 2 &&
      successes.every(isCount) &&
      successes[0] <= successes[1];
    if (!isCount(successes) && !range) {
      wrong("successes n'est ni un nombre, ni une fourchette [min, max]");
    }
    if (!isCount(entry.levels)) wrong("levels n'est pas un nombre");
    if (
      entry.score !== undefined &&
      (typeof entry.score !== "string" || entry.score === "")
    ) {
      wrong("score n'est pas un sélecteur");
    }
    if (entry.poor !== undefined) {
      if (typeof entry.poor !== "object" || entry.poor === null) {
        wrong("poor n'est pas un objet");
        continue;
      }
      const poor = entry.poor as Record<string, unknown>;
      for (const key of Object.keys(poor)) {
        if (!POOR_KEYS.includes(key)) wrong(`clé inconnue « poor.${key} »`);
      }
      if (typeof poor.play !== "function") {
        wrong("poor.play n'est pas une fonction");
      }
      for (const key of ["successes", "levels"]) {
        if (poor[key] !== undefined && !isCount(poor[key])) {
          wrong(`poor.${key} n'est pas un nombre`);
        }
      }
      if (poor.win !== undefined && typeof poor.win !== "boolean") {
        wrong("poor.win n'est pas un booléen");
      }
    }
  }

  for (const id of catalog) {
    if (!(id in runs)) problems.push(`sans manche parfaite : ${id}`);
  }
  return problems;
}
