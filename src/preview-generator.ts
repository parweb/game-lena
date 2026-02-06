import puppeteer from "puppeteer-core";
import { join } from "path";
import { pathToFileURL } from "url";
import { existsSync } from "fs";
import { mkdir, readFile } from "fs/promises";

const CHROME_PATH =
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const CACHE_DIR = join(process.cwd(), "public", "previews");

// Mapping of game IDs to their file paths
const gameFiles: Record<string, string> = {
  "koala-basic": "games/jeu-koala-biquette.html",
  "koala-advanced": "games/jeu-koala-biquette-advanced.html",
  "falling-cube": "games/failling-cube.html",
  "trackpad-carnival": "games/jeu-trackpad-carnaval.html",
  "memoire": "games/jeu-memoire.html",
  "calcul-mental": "games/jeu-calcul-mental.html",
  "mots-melanges": "games/jeu-mots-melanges.html",
  "suite-logique": "games/jeu-suite-logique.html",
  "attrape-couleurs": "games/jeu-attrape-couleurs.html",
  "piano-animaux": "games/jeu-piano-animaux.html",
};

export async function generatePreview(gameId: string): Promise<Buffer> {
  const cacheFile = join(CACHE_DIR, `${gameId}.png`);

  // Check if cached version exists
  if (existsSync(cacheFile)) {
    console.log(`✅ Using cached preview for ${gameId}`);
    return await readFile(cacheFile);
  }

  // Generate new preview
  console.log(`📸 Generating preview for ${gameId}...`);

  const gameFile = gameFiles[gameId];
  if (!gameFile) {
    throw new Error(`Unknown game ID: ${gameId}`);
  }

  // Ensure cache directory exists
  await mkdir(CACHE_DIR, { recursive: true });

  const filePath = join(process.cwd(), gameFile);
  const fileUrl = pathToFileURL(filePath).href;

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });

    await page.goto(fileUrl, {
      waitUntil: "networkidle0",
    });

    // Wait for animations to settle
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Take screenshot and save to cache
    const screenshot = await page.screenshot({
      path: cacheFile,
      type: "png",
    });

    await page.close();

    console.log(`✅ Generated and cached preview for ${gameId}`);

    return screenshot as Buffer;
  } finally {
    await browser.close();
  }
}
