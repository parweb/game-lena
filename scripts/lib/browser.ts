// Outils communs aux scripts qui pilotent Chrome headless
import puppeteer, { KnownDevices } from "puppeteer-core";
import type { Browser, Frame, Page } from "puppeteer-core";
import { join } from "path";

export const ROOT = join(import.meta.dir, "..", "..");

const CHROME_PATH =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

export const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export function launchBrowser(): Promise<Browser> {
  return puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    // Plusieurs pages sont vérifiées en même temps : aucune ne doit être
    // ralentie parce qu'elle n'est pas au premier plan
    args: [
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
    ],
  });
}

/**
 * Exécuter `tasks` en parallèle, `jobs` à la fois, et rendre leurs résultats
 * dans l'ordre des tâches.
 */
export async function runPool<T>(
  tasks: (() => Promise<T>)[],
  jobs: number,
): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const index = next++;
      results[index] = await tasks[index]!();
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(jobs, tasks.length) }, worker),
  );
  return results;
}

// Lancer un serveur de l'application sur un port à part
export async function startServer(
  port: number,
  { production = false } = {},
): Promise<{ base: string; stop: () => void }> {
  const base = `http://localhost:${port}`;
  // Le même exécutable que ce script : « bun » seul peut désigner autre chose dans le PATH
  const server = Bun.spawn([process.execPath, "server/index.ts"], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(port),
      NODE_ENV: production ? "production" : "development",
    },
    stdout: "ignore",
    stderr: "ignore",
  });

  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      if ((await fetch(`${base}/manifest.json`)).ok) {
        return { base, stop: () => server.kill() };
      }
    } catch {
      // pas encore prêt
    }
    await sleep(250);
  }

  server.kill();
  throw new Error("Le serveur n'a pas démarré");
}

// ---------- Tablette émulée ----------

export const TABLET = KnownDevices["iPad landscape"];
export const TABLET_PORTRAIT = KnownDevices["iPad"];

/**
 * Appui tactile réel au centre de l'élément désigné, comme un doigt :
 * attend la fin d'une transition de vue, amène l'élément à l'écran, puis
 * touche l'écran à cet endroit. Retourne un problème si l'élément est
 * recouvert par un autre ou hors de l'écran, null sinon.
 */
export async function tapElement(
  page: Page,
  frame: Page | Frame,
  selector: string,
): Promise<string | null> {
  // Pendant une transition de vue, la page ne reçoit pas les appuis
  await page.waitForFunction(
    () =>
      !document
        .getAnimations()
        .some((animation) =>
          (
            animation.effect as KeyframeEffect | null
          )?.pseudoElement?.startsWith("::view-transition"),
        ),
    { timeout: 5000 },
  );
  const handle = await frame.waitForSelector(selector, { timeout: 5000 });
  if (!handle) return `${selector} introuvable`;
  // Laisser se terminer les animations d'entrée de l'élément et de ses parents :
  // tant qu'ils tournent ou grossissent, il n'est pas là où il sera
  await handle.evaluate(async (element) => {
    for (let node: Element | null = element; node; node = node.parentElement) {
      await Promise.all(
        node
          .getAnimations()
          .filter(
            (animation) =>
              animation.effect?.getComputedTiming().iterations !== Infinity,
          )
          .map((animation) => animation.finished.catch(() => {})),
      );
    }
  });
  const covered = await handle.evaluate((element) => {
    element.scrollIntoView({ block: "center", inline: "center" });
    const rect = element.getBoundingClientRect();
    const top = element.ownerDocument.elementFromPoint(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
    );
    if (!top || top === element || element.contains(top)) return null;
    return `${top.tagName.toLowerCase()}${top.id ? `#${top.id}` : ""}.${String(top.className).split(" ")[0]}`;
  });
  const box = await handle.boundingBox();
  if (!box) return `${selector} sans surface à toucher`;

  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const viewport = page.viewport()!;
  await page.touchscreen.tap(x, y);

  if (covered) return `${selector} recouvert par ${covered}`;
  if (x < 0 || y < 0 || x > viewport.width || y > viewport.height) {
    return `${selector} hors de l'écran`;
  }
  return null;
}
