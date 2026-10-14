// Les previews des jeux (public/previews/<id>.png) et ce dont elles ont été
// tirées. public/previews/previews.json garde, pour chaque jeu, l'empreinte de
// son fichier et celle du kit (gabarit compris) au moment de la photo : une
// preview dont le jeu ou le kit a changé depuis est périmée. `bun run previews`
// régénère les manquantes et les périmées ; test/previews.test.ts échoue tant
// qu'il en reste.
import type { Page } from "puppeteer-core";
import { join } from "path";
import { gameFileName, previewFileName } from "../../shared/catalog";
import { ROOT } from "./browser";

export const PREVIEWS_DIR = join(ROOT, "public", "previews");
export const PREVIEWS_MANIFEST = join(PREVIEWS_DIR, "previews.json");

const GAMES_DIR = join(ROOT, "games");
// Ce que le kit apporte au rendu de tous les jeux : son code, ses styles, le
// gabarit, les polices
const KIT_FILES = "_kit/*.{js,css}";

export interface PreviewSources {
  game: string;
  kit: string;
}

export type PreviewsManifest = Record<string, PreviewSources>;

async function sha256(paths: string[]): Promise<string> {
  const hasher = new Bun.CryptoHasher("sha256");
  for (const path of paths) {
    hasher.update(path.slice(ROOT.length));
    hasher.update(await Bun.file(path).arrayBuffer());
  }
  return hasher.digest("hex").slice(0, 16);
}

let kitHash: Promise<string> | undefined;

/** Les empreintes du jeu et du kit, tels qu'ils sont sur le disque */
export async function previewSources(id: string): Promise<PreviewSources> {
  kitHash ??= sha256(
    [...new Bun.Glob(KIT_FILES).scanSync(GAMES_DIR)]
      .sort()
      .map((name) => join(GAMES_DIR, name)),
  );
  return {
    game: await sha256([join(GAMES_DIR, gameFileName(id))]),
    kit: await kitHash,
  };
}

export async function readManifest(): Promise<PreviewsManifest> {
  const file = Bun.file(PREVIEWS_MANIFEST);
  return (await file.exists()) ? await file.json() : {};
}

export async function writeManifest(manifest: PreviewsManifest): Promise<void> {
  const sorted = Object.fromEntries(
    Object.keys(manifest)
      .sort()
      .map((id) => [id, manifest[id]!]),
  );
  await Bun.write(PREVIEWS_MANIFEST, JSON.stringify(sorted, null, 2) + "\n");
}

/**
 * Pourquoi la preview de ce jeu est à refaire (absente, jeu ou kit changé
 * depuis la photo), ou null si elle est à jour.
 */
export async function previewProblem(
  id: string,
  manifest: PreviewsManifest,
): Promise<string | null> {
  if (!(await Bun.file(join(PREVIEWS_DIR, previewFileName(id))).exists())) {
    return "absente";
  }
  const taken = manifest[id];
  if (!taken) return "sans empreinte dans previews.json";
  const now = await previewSources(id);
  if (taken.game !== now.game) return "le jeu a changé depuis";
  if (taken.kit !== now.kit) return "le kit a changé depuis";
  return null;
}

/**
 * Attendre que la page d'un jeu soit prête à être photographiée : polices
 * chargées, animations d'entrée terminées (les animations sans fin, elles,
 * continuent), puis deux images dessinées. Cela ne suffit pas seul : certains
 * jeux changent encore d'état sur une minuterie (le mémoire montre ses cartes,
 * puis les retourne) ; previews.ts attend en plus un délai fixe.
 */
export async function settled(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.effect?.getComputedTiming().iterations !== Infinity,
        )
        .map((animation) => animation.finished.catch(() => {})),
    );
    for (let frame = 0; frame < 2; frame++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  });
}
