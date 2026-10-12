#!/usr/bin/env bun
// Génère les previews des jeux du catalogue dans public/previews/<id>.png
//
//   bun run previews              les previews manquantes
//   bun run previews --force      toutes les previews
//   bun run previews memoire ...  celles des jeux demandés
import { mkdir } from "fs/promises";
import { join } from "path";
import { games, findGame, gamePath, previewFileName } from "../shared/catalog";
import { ROOT, launchBrowser, sleep, startServer } from "./lib/browser";

const PORT = Number(process.env.CHECK_PORT) || 10196;
const PREVIEWS_DIR = join(ROOT, "public", "previews");

const args = process.argv.slice(2);
const force = args.includes("--force");
const requestedIds = args.filter((arg) => !arg.startsWith("--"));

const unknownIds = requestedIds.filter((id) => !findGame(id));
if (unknownIds.length > 0) {
  console.error(`❌ Jeux inconnus du catalogue : ${unknownIds.join(", ")}`);
  process.exit(1);
}

const candidates =
  requestedIds.length > 0 ? requestedIds : games.map((game) => game.id);
const regenerate = force || requestedIds.length > 0;

const targets: string[] = [];
for (const id of candidates) {
  const previewFile = join(PREVIEWS_DIR, previewFileName(id));
  if (regenerate || !(await Bun.file(previewFile).exists())) {
    targets.push(id);
  }
}

if (targets.length === 0) {
  console.log("✅ Toutes les previews existent déjà");
  process.exit(0);
}

await mkdir(PREVIEWS_DIR, { recursive: true });

// Les jeux sont ouverts sur le serveur de l'application : en file://, ils ne
// chargeraient pas leurs polices
const server = await startServer(PORT);
const browser = await launchBrowser();

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  for (const id of targets) {
    console.log(`📸 ${id}...`);
    await page.goto(server.base + gamePath(id), { waitUntil: "networkidle0" });

    // Laisser les animations d'entrée se terminer
    await sleep(2000);

    await page.screenshot({
      path: join(PREVIEWS_DIR, previewFileName(id)) as `${string}.png`,
      type: "png",
    });
  }
} finally {
  await browser.close();
  server.stop();
}

console.log(
  `✅ ${targets.length} preview${targets.length > 1 ? "s" : ""} générée${targets.length > 1 ? "s" : ""}`,
);
