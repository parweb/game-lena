// Outils communs aux scripts qui pilotent Chrome headless
import puppeteer from "puppeteer-core";
import type { Browser } from "puppeteer-core";
import { join } from "path";

export const ROOT = join(import.meta.dir, "..", "..");

const CHROME_PATH =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

export const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export function launchBrowser(): Promise<Browser> {
  return puppeteer.launch({ executablePath: CHROME_PATH, headless: true });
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
