#!/usr/bin/env bun
// Toute la boucle de vérification en une commande :
//   bun run check              tout
//   bun run check <ids...>     après une modification de quelques jeux : typage,
//                              format et tests, puis ces jeux seulement dans
//                              check-games et check-stars (pas l'application)
//
// Typage, format et tests d'abord (2 s) : inutile de lancer Chrome s'ils échouent.
// Puis les jeux dans leurs trois modes, leurs étoiles, et le parcours de
// l'application dans ses modes, l'un après l'autre : lancés ensemble, plusieurs Chrome se gênent, tout
// ralentit et des vérifications échouent à tort (mesuré : 146 s et 4 faux
// échecs en parallèle, contre 2 minutes à la suite). Chaque étape affiche sa
// durée ; seule la fin de la sortie d'une étape qui échoue est affichée.
import { ROOT } from "./lib/browser";
import {
  CHECK_PORT_OFFSET,
  DEFAULT_PORTS,
  requestedGameIds,
} from "./lib/options";
import type { PortName } from "./lib/options";

interface Step {
  name: string;
  command: string[];
  port?: PortName;
}

const ids = requestedGameIds(process.argv.slice(2));

// Le même exécutable que ce script : « bun » seul peut désigner autre chose dans le PATH
const BUN = process.execPath;

const FIRST: Step = {
  name: "typage, format, tests",
  command: [BUN, "run", "verify"],
};
const GAME_STEPS: Step[] = [
  {
    name: "jeux (bureau, tablette, portrait)",
    command: [BUN, "scripts/check-games.ts", "--all", ...ids],
    port: "check-games",
  },
  {
    name: "étoiles (une manche parfaite par jeu, et une jouée autrement)",
    command: [BUN, "scripts/check-stars.ts", ...ids],
    port: "check-stars",
  },
];
const APP_STEPS: Step[] = [
  {
    name: "application",
    command: [BUN, "scripts/check-app.ts"],
    port: "check-app",
  },
  {
    name: "application en production",
    command: [BUN, "scripts/check-app.ts", "--production"],
    port: "check-app --production",
  },
  {
    name: "application sur tablette",
    command: [BUN, "scripts/check-app.ts", "--tablet"],
    port: "check-app --tablet",
  },
];
const BROWSER_STEPS =
  ids.length > 0 ? GAME_STEPS : [...GAME_STEPS, ...APP_STEPS];

// Ce qui n'apprend rien sur un échec : les réussites, les lignes vides
const NOISE = /^\s*(✅|\(pass\)|\$ |$)/;

async function run(step: Step): Promise<boolean> {
  const started = Date.now();
  const child = Bun.spawn(step.command, {
    cwd: ROOT,
    env: {
      ...process.env,
      // Limitée à quelques jeux, la vérification ne regarde que leurs previews :
      // celles des autres, périmées par un changement du kit, attendent le
      // `bun run check` complet
      ...(ids.length > 0 ? { CHECK_GAMES: ids.join(",") } : {}),
      ...(step.port
        ? { CHECK_PORT: String(DEFAULT_PORTS[step.port] + CHECK_PORT_OFFSET) }
        : {}),
    },
    stdout: "pipe",
    stderr: "pipe",
  });
  // Les deux sorties dans l'ordre où elles arrivent : un message d'erreur reste
  // à côté de ce qui l'a précédé
  let output = "";
  const collect = async (stream: ReadableStream<Uint8Array>) => {
    const decoder = new TextDecoder();
    for await (const chunk of stream) {
      output += decoder.decode(chunk, { stream: true });
    }
  };
  const [code] = await Promise.all([
    child.exited,
    collect(child.stdout),
    collect(child.stderr),
  ]);
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`${code === 0 ? "✅" : "❌"} ${step.name} — ${seconds} s`);
  if (code !== 0) {
    // La fin de la sortie : le résumé de l'outil et ses derniers messages
    // (erreurs de typage, fichiers mal formatés, tests en échec, jeux en échec)
    const lines = output.split("\n").filter((line) => !NOISE.test(line));
    console.log(
      lines
        .slice(-40)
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
const scope = ids.length > 0 ? ` (jeux : ${ids.join(", ")})` : "";
console.log(
  ok
    ? `\n✅ Tout est vert${scope}, en ${seconds} s`
    : `\n❌ Échec${scope}, en ${seconds} s`,
);
process.exit(ok ? 0 : 1);
