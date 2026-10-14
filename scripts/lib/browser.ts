// Outils communs aux scripts qui pilotent Chrome headless
import puppeteer, { KnownDevices } from "puppeteer-core";
import type { Browser, Device, Frame, Page } from "puppeteer-core";
import type { EventEmitter } from "events";
import { join } from "path";
import { DESKTOP_VIEWPORT } from "./options";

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

// Quelqu'un écoute-t-il déjà sur ce port, en IPv4 ou en IPv6 ? (localhost
// peut mener à l'un ou à l'autre, et un serveur qui n'écoute que sur
// 127.0.0.1 n'empêche pas le nôtre de démarrer sur ::)
async function portInUse(port: number): Promise<boolean> {
  const answers = (hostname: string) =>
    new Promise<boolean>((resolve) => {
      Bun.connect({
        hostname,
        port,
        socket: {
          open(socket) {
            socket.end();
            resolve(true);
          },
          data() {},
          error() {
            resolve(false);
          },
          connectError() {
            resolve(false);
          },
        },
      }).catch(() => resolve(false));
    });
  const [v4, v6] = await Promise.all([answers("127.0.0.1"), answers("::1")]);
  return v4 || v6;
}

/**
 * Lancer un serveur de l'application sur un port à part.
 *
 * Un port déjà pris est refusé : sinon on vérifierait sans le savoir le
 * serveur d'un autre (d'une autre version du code, peut-être). S'il s'arrête
 * avant de répondre, sa sortie est rendue dans l'erreur.
 */
export async function startServer(
  port: number,
  { production = false } = {},
): Promise<{ base: string; stop: () => void }> {
  const base = `http://localhost:${port}`;
  if (await portInUse(port)) {
    throw new Error(
      `Le port ${port} est déjà pris : arrêtez ce qui l'occupe, ou choisissez-en un autre avec CHECK_PORT`,
    );
  }
  // Le même exécutable que ce script : « bun » seul peut désigner autre chose dans le PATH
  const server = Bun.spawn([process.execPath, "server/index.ts"], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(port),
      NODE_ENV: production ? "production" : "development",
    },
    stdout: "pipe",
    stderr: "pipe",
  });

  // La sortie du serveur est lue tant qu'il tourne (un tuyau plein le
  // bloquerait) ; on n'en garde que la fin, pour expliquer un arrêt
  let output = "";
  const collect = async (stream: ReadableStream<Uint8Array>) => {
    const decoder = new TextDecoder();
    for await (const chunk of stream) {
      output = (output + decoder.decode(chunk, { stream: true })).slice(-4000);
    }
  };
  void collect(server.stdout).catch(() => {});
  void collect(server.stderr).catch(() => {});
  let exited = false;
  void server.exited.then(() => (exited = true));
  // Un script qui s'arrête, même sur une erreur, n'abandonne pas son serveur
  // (il garderait le port)
  // (bun-types ne déclare sur `process` que ses propres événements : « exit »
  // est celui de Node, hérité d'EventEmitter)
  (process as EventEmitter).on("exit", () => server.kill());

  const failure = (reason: string) =>
    new Error(
      `Le serveur ${reason} (port ${port})` +
        (output.trim() ? ` :\n${output.trim()}` : ""),
    );

  for (let attempt = 0; attempt < 120; attempt++) {
    if (exited) {
      // Laisser arriver la fin de sa sortie
      await sleep(100);
      throw failure(`s'est arrêté au démarrage (code ${server.exitCode})`);
    }
    try {
      // Le port était libre et notre serveur tourne toujours : c'est lui qui répond
      if ((await fetch(`${base}/manifest.json`)).ok && !exited) {
        return { base, stop: () => server.kill() };
      }
    } catch {
      // pas encore prêt
    }
    await sleep(250);
  }

  server.kill();
  throw failure("n'a pas démarré en 30 s");
}

// ---------- Tablette émulée ----------

export const TABLET = KnownDevices["iPad landscape"];
export const TABLET_PORTRAIT = KnownDevices["iPad"];

/**
 * Une page dans son propre contexte (donc son propre stockage), à la taille
 * d'un écran de bureau, ou sur l'appareil émulé donné.
 */
export async function openIsolatedPage(
  browser: Browser,
  device: Device | null = null,
): Promise<Page> {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  if (device) {
    await page.emulate(device);
  } else {
    await page.setViewport(DESKTOP_VIEWPORT);
  }
  return page;
}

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
