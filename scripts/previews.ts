#!/usr/bin/env bun
// Génère les previews des jeux du catalogue dans public/previews/<id>.png, et
// note dans public/previews/previews.json de quoi chacune a été tirée (voir
// scripts/lib/previews.ts)
//
//   bun run previews              les previews manquantes ou périmées (jeu ou
//                                 kit modifié depuis la photo)
//   bun run previews --list       les lister seulement, sans rien générer
//   bun run previews --force      toutes les previews
//   bun run previews memoire ...  celles des jeux demandés
import { mkdir } from "fs/promises";
import { join } from "path";
import { games, gamePath, previewFileName } from "../shared/catalog";
import { launchBrowser, sleep, startServer } from "./lib/browser";
import { DESKTOP_VIEWPORT, portFor, requestedGameIds } from "./lib/options";
import {
  PREVIEWS_DIR,
  previewProblem,
  previewSources,
  readManifest,
  settled,
  writeManifest,
} from "./lib/previews";

const PORT = portFor("previews");

const args = process.argv.slice(2);
const force = args.includes("--force");
const listOnly = args.includes("--list");
const requestedIds = requestedGameIds(args);

const candidates =
  requestedIds.length > 0 ? requestedIds : games.map((game) => game.id);
const regenerate = !listOnly && (force || requestedIds.length > 0);

const manifest = await readManifest();
const targets: string[] = [];
for (const id of candidates) {
  const problem = regenerate ? "demandée" : await previewProblem(id, manifest);
  if (problem) {
    targets.push(id);
    if (!regenerate) console.log(`   ${id} : ${problem}`);
  }
}

if (targets.length === 0) {
  console.log("✅ Toutes les previews sont à jour");
  process.exit(0);
}
if (listOnly) {
  console.log(
    `❌ ${targets.length} à refaire : bun run previews ${targets.join(" ")}`,
  );
  process.exit(1);
}

await mkdir(PREVIEWS_DIR, { recursive: true });

// Les jeux sont ouverts sur le serveur de l'application : en file://, ils ne
// chargeraient pas leurs polices
const server = await startServer(PORT);
const browser = await launchBrowser();

try {
  const page = await browser.newPage();
  await page.setViewport(DESKTOP_VIEWPORT);

  for (const id of targets) {
    console.log(`📸 ${id}...`);
    // Les empreintes d'avant la photo : un fichier modifié pendant qu'elle se
    // prend laisse la preview périmée, plutôt que l'inverse
    const sources = await previewSources(id);
    await page.goto(server.base + gamePath(id), { waitUntil: "networkidle0" });

    // Polices et animations d'entrée, puis le temps qu'un jeu se mette en
    // place sur ses minuteries (le mémoire retourne ses cartes après les
    // avoir montrées) : aucun état de la page ne le signale pour tous les jeux
    await settled(page);
    await sleep(2000);

    await page.screenshot({
      path: join(PREVIEWS_DIR, previewFileName(id)) as `${string}.png`,
      type: "png",
    });
    manifest[id] = sources;
  }
} finally {
  await browser.close();
  server.stop();
  // Les jeux qui ont quitté le catalogue n'y ont plus d'empreinte
  for (const id of Object.keys(manifest)) {
    if (!games.some((game) => game.id === id)) delete manifest[id];
  }
  await writeManifest(manifest);
}

console.log(
  `✅ ${targets.length} preview${targets.length > 1 ? "s" : ""} générée${targets.length > 1 ? "s" : ""}`,
);
