import { test } from "bun:test";
import { games } from "../shared/catalog";
import { previewProblem, readManifest } from "../scripts/lib/previews";

// Une preview est la photo d'un jeu : quand le jeu ou le kit change, elle
// montre un rendu qui n'existe plus. public/previews/previews.json garde les
// empreintes du jeu et du kit au moment de la photo (scripts/previews.ts).
// `bun run check <ids…>` limite le test à ces jeux (CHECK_GAMES).
const checked = process.env.CHECK_GAMES?.split(",");

test("chaque jeu a une preview prise depuis sa dernière modification", async () => {
  const manifest = await readManifest();
  const stale: string[] = [];
  const reasons = new Map<string, string[]>();
  for (const { id } of games) {
    if (checked && !checked.includes(id)) continue;
    const problem = await previewProblem(id, manifest);
    if (!problem) continue;
    stale.push(id);
    reasons.set(problem, [...(reasons.get(problem) ?? []), id]);
  }
  if (stale.length > 0) {
    const detail = [...reasons]
      .map(([problem, ids]) => `${problem} : ${ids.join(", ")}`)
      .join(" ; ");
    throw new Error(
      `${stale.length} preview(s) à refaire (${detail}). Lancer : bun run previews ${stale.length < games.length ? stale.join(" ") : ""}`.trim(),
    );
  }
});
