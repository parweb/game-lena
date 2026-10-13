#!/usr/bin/env bun
// Toute la boucle de vérification en une commande :
//   bun run check
//
// Typage, format et tests d'abord (2 s) : inutile de lancer Chrome s'ils échouent.
// Puis les jeux dans leurs trois modes, leurs étoiles, et le parcours de
// l'application dans ses modes, l'un après l'autre : lancés ensemble, plusieurs Chrome se gênent, tout
// ralentit et des vérifications échouent à tort (mesuré : 146 s et 4 faux
// échecs en parallèle, contre 2 minutes à la suite). Chaque étape affiche sa
// durée ; seul le détail d'une étape qui échoue est affiché.
import { ROOT } from "./lib/browser";

interface Step {
  name: string;
  command: string[];
  port?: number;
}

const FIRST: Step = {
  name: "typage, format, tests",
  command: ["bun", "run", "verify"],
};
const BROWSER_STEPS: Step[] = [
  {
    name: "jeux (bureau, tablette, portrait)",
    command: ["bun", "scripts/check-games.ts", "--all"],
    port: 10297,
  },
  {
    name: "points (une manche parfaite et une manche ratée par jeu)",
    command: ["bun", "scripts/check-points.ts"],
    port: 10295,
  },
  {
    name: "application",
    command: ["bun", "scripts/check-app.ts"],
    port: 10299,
  },
  {
    name: "application en production",
    command: ["bun", "scripts/check-app.ts", "--production"],
    port: 10298,
  },
  {
    name: "application sur tablette",
    command: ["bun", "scripts/check-app.ts", "--tablet"],
    port: 10296,
  },
];

async function run(step: Step): Promise<boolean> {
  const started = Date.now();
  const child = Bun.spawn(step.command, {
    cwd: ROOT,
    env: {
      ...process.env,
      ...(step.port ? { CHECK_PORT: String(step.port) } : {}),
    },
    stdout: "pipe",
    stderr: "pipe",
  });
  const [output, errors, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`${code === 0 ? "✅" : "❌"} ${step.name} — ${seconds} s`);
  if (code !== 0) {
    const lines = (output + errors)
      .split("\n")
      .filter((line) => line.includes("❌") || /error|Error/.test(line));
    console.log(
      lines
        .slice(0, 30)
        .map((line) => "   " + line)
        .join("\n"),
    );
  }
  return code === 0;
}

const started = Date.now();
let ok = await run(FIRST);
if (ok) {
  for (const step of BROWSER_STEPS) {
    // Une étape qui échoue n'empêche pas de voir les suivantes
    ok = (await run(step)) && ok;
  }
}
const seconds = ((Date.now() - started) / 1000).toFixed(1);
console.log(
  ok ? `\n✅ Tout est vert, en ${seconds} s` : `\n❌ Échec, en ${seconds} s`,
);
process.exit(ok ? 0 : 1);
