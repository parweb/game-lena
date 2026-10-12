#!/usr/bin/env bun
// Ouvre chaque jeu du catalogue dans Chrome headless et vérifie qu'il démarre :
// pas d'erreur JavaScript, kit chargé, début de manche signalé à l'application.
//
//   bun run check-games [ids de jeux...]
import type { Browser } from "puppeteer-core";
import { games } from "../shared/catalog";
import { launchBrowser, sleep, startServer } from "./lib/browser";

const PORT = 10197;
const START_BUTTONS =
  ".btn-play, #startBtn, .big-btn, #startScreen button, #start-screen button, #titleScreen button";

const requested = process.argv.slice(2);
const ids = requested.length > 0 ? requested : games.map((game) => game.id);

async function checkGame(
  browser: Browser,
  base: string,
  id: string,
): Promise<string[]> {
  const problems: string[] = [];
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  page.on("pageerror", (error) =>
    problems.push(`erreur JavaScript : ${error}`),
  );

  // Ouvert seul, le jeu est sa propre fenêtre parente : ses messages lui reviennent
  await page.evaluateOnNewDocument(() => {
    const events: string[] = [];
    Object.assign(window, { __gameEvents: events });
    window.addEventListener("message", (event) => {
      if (event.data?.type === "GAME_EVENT") events.push(event.data.event);
    });
  });

  await page.goto(`${base}/games/${id}.html`, { waitUntil: "networkidle0" });
  await page.mouse.move(400, 300);
  await page.mouse.move(600, 400);
  await page.evaluate((selector) => {
    document.querySelector<HTMLElement>(selector)?.click();
  }, START_BUTTONS);
  await sleep(1200);

  const state = await page.evaluate(() => ({
    api: typeof (window as any).GameAPI,
    kit: typeof (window as any).GameKit,
    events: (window as any).__gameEvents as string[],
  }));
  if (state.api !== "object") problems.push("GameAPI absent");
  if (state.kit !== "object") problems.push("GameKit absent");
  if (!state.events.includes("GAME_STARTED")) {
    problems.push(
      `GAME_STARTED non envoyé (reçu : ${state.events.join(", ") || "rien"})`,
    );
  }

  await context.close();
  return problems;
}

const server = await startServer(PORT);
const browser = await launchBrowser();
let failures = 0;
try {
  for (const id of ids) {
    const problems = await checkGame(browser, server.base, id);
    if (problems.length > 0) failures++;
    console.log(
      problems.length === 0 ? `✅ ${id}` : `❌ ${id} : ${problems.join(" ; ")}`,
    );
  }
} finally {
  await browser.close();
  server.stop();
}

console.log(
  failures === 0
    ? `\n✅ ${ids.length} jeux démarrent`
    : `\n❌ ${failures} jeu(x) en échec sur ${ids.length}`,
);
process.exit(failures === 0 ? 0 : 1);
