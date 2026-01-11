import puppeteer from 'puppeteer-core';
import { mkdir } from 'fs/promises';
import { join } from 'path';
import { pathToFileURL } from 'url';

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PREVIEW_DIR = join(process.cwd(), 'public', 'previews');

const games = [
  { id: 'koala-basic', filePath: join(process.cwd(), 'games', 'jeu-koala-biquette.html') },
  { id: 'koala-advanced', filePath: join(process.cwd(), 'games', 'jeu-koala-biquette-advanced.html') }
];

async function generatePreviews() {
  console.log('🎨 Generating game previews...');

  // Create previews directory
  await mkdir(PREVIEW_DIR, { recursive: true });

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  for (const game of games) {
    console.log(`📸 Capturing ${game.id}...`);

    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });

    // Navigate to game (using file:// protocol)
    const fileUrl = pathToFileURL(game.filePath).href;
    await page.goto(fileUrl, {
      waitUntil: 'networkidle0'
    });

    // Wait a bit for animations to settle
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Take screenshot
    const screenshotPath = join(PREVIEW_DIR, `${game.id}.png`);
    await page.screenshot({
      path: screenshotPath,
      type: 'png'
    });

    console.log(`✅ Saved ${game.id}.png`);
    await page.close();
  }

  await browser.close();
  console.log('🎉 All previews generated!');
}

generatePreviews().catch(console.error);
