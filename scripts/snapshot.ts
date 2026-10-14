#!/usr/bin/env bun
// Photographie le rendu de l'application et des jeux, pour vérifier qu'une
// refonte des styles ne change rien : styles calculés de chaque élément et,
// pour les jeux, liste des règles CSS.
//
//   bun run snapshot save <nom> [--app] [--games] [ids de jeux...]
//   bun run snapshot compare <nom> [--app] [--games] [--styles-only] [--ignore=a,b] [ids de jeux...]
//
// Sans --app ni --games, les deux sont pris. --styles-only ne compare que le rendu,
// pas la liste des règles (quand une refonte réécrit volontairement les règles). Les photos vont dans le dossier
// temporaire du système. --ignore écarte des propriétés dont le changement est voulu
// (box-sizing quand on ajoute une remise à zéro, par exemple), pour ne voir que ses effets.
import type { Browser, Page } from "puppeteer-core";
import { mkdir } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import { games } from "../shared/catalog";
import { getISOWeek, dateKey } from "../src/lib/dates";
import { STORAGE_KEYS } from "../src/lib/storageKeys";
import { launchBrowser, sleep, startServer } from "./lib/browser";
import { DESKTOP_VIEWPORT, portFor, requestedGameIds } from "./lib/options";

type Styles = Record<string, string>;
interface Shot {
  elements: Record<string, Styles>;
  rules: string[];
}

const PORT = portFor("snapshot");
const SNAPSHOT_DIR = join(tmpdir(), "game-lena-snapshots");
const VIEWPORTS = [DESKTOP_VIEWPORT, { width: 480, height: 420 }];

const [mode, name, ...rest] = process.argv.slice(2);
if ((mode !== "save" && mode !== "compare") || !name) {
  console.error(
    "Usage : bun run snapshot <save|compare> <nom> [--app] [--games] [ids...]",
  );
  process.exit(1);
}
const gameIds = requestedGameIds(rest);
const explicit =
  rest.includes("--app") || rest.includes("--games") || gameIds.length > 0;
const withApp = !explicit || rest.includes("--app");
const stylesOnly = rest.includes("--styles-only");
const ignored = new Set(
  rest
    .find((arg) => arg.startsWith("--ignore="))
    ?.slice("--ignore=".length)
    .split(",") ?? [],
);
const withGames = !explicit || rest.includes("--games") || gameIds.length > 0;

// Rendu reproductible : hasard fixé, animations et minuteries gelées sur demande
function makeDeterministic(page: Page) {
  return page.evaluateOnNewDocument(() => {
    let seed = 42;
    Math.random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
  });
}

const FREEZE_CSS =
  "*, *::before, *::after { animation: none !important; transition: none !important; }";

// Photographier une page : ses animations et ses transitions sont gelées pour
// que le rendu ne dépende pas de l'instant. Ce qui anime chaque élément est
// relevé juste avant, sinon la comparaison ne verrait jamais un délai ou une
// durée qui change.
async function freezeAndCapture(page: Page): Promise<Shot> {
  await page.evaluate(() => {
    const MOTION = [
      "animation-name",
      "animation-duration",
      "animation-delay",
      "animation-timing-function",
      "animation-iteration-count",
      "animation-direction",
      "animation-fill-mode",
      "transition-property",
      "transition-duration",
      "transition-delay",
      "transition-timing-function",
    ];
    for (const element of Array.from(document.body.querySelectorAll("*"))) {
      const computed = getComputedStyle(element);
      (element as any).__motion = MOTION.map((property) =>
        computed.getPropertyValue(property),
      ).join(" | ");
    }
  });
  await page.addStyleTag({ content: FREEZE_CSS });
  await sleep(150);
  return capture(page);
}

// Styles calculés de tous les éléments et règles CSS de la page
async function capture(page: Page): Promise<Shot> {
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() => {
    const pathOf = (element: Element): string => {
      const parts: string[] = [];
      for (
        let node: Element | null = element;
        node;
        node = node.parentElement
      ) {
        const siblings = node.parentElement
          ? Array.from(node.parentElement.children)
          : [node];
        parts.unshift(
          `${node.tagName.toLowerCase()}[${siblings.indexOf(node)}]`,
        );
      }
      return parts.join(">");
    };
    // Une même couleur peut être notée lab(), oklab(), color()... : tout ramener en RGBA
    const pixel = document.createElement("canvas").getContext("2d", {
      willReadFrequently: true,
    })!;
    const toRgba = (color: string) => {
      pixel.clearRect(0, 0, 1, 1);
      pixel.fillStyle = color;
      pixel.fillRect(0, 0, 1, 1);
      return `rgba(${Array.from(pixel.getImageData(0, 0, 1, 1).data).join(", ")})`;
    };
    const WIDE_COLOR = /\b(?:ok)?l(?:ab|ch)\([^()]*\)|\bcolor\([^()]*\)/g;
    const stylesOf = (element: Element, pseudo?: string) => {
      const computed = getComputedStyle(element, pseudo);
      const styles: Record<string, string> = {};
      for (let i = 0; i < computed.length; i++) {
        const property = computed[i]!;
        styles[property] = computed
          .getPropertyValue(property)
          .replace(WIDE_COLOR, toRgba);
      }
      return styles;
    };

    const elements: Record<string, Record<string, string>> = {};
    for (const element of Array.from(document.body.querySelectorAll("*"))) {
      if (element.tagName === "SCRIPT" || element.tagName === "STYLE") continue;
      const path = pathOf(element);
      elements[path] = stylesOf(element);
      const motion = (element as any).__motion as string | undefined;
      if (motion !== undefined) elements[path]["(mouvement)"] = motion;
      for (const pseudo of ["::before", "::after"]) {
        const content = getComputedStyle(element, pseudo).content;
        if (content !== "none" && content !== "normal") {
          elements[path + pseudo] = stylesOf(element, pseudo);
        }
      }
    }
    elements["body"] = stylesOf(document.body);

    const rules: string[] = [];
    const walk = (list: CSSRuleList, context: string) => {
      for (const rule of Array.from(list)) {
        if (rule instanceof CSSStyleRule) {
          rules.push(
            `${context}${rule.selectorText} { ${rule.style.cssText} }`,
          );
        } else if (rule instanceof CSSKeyframesRule) {
          rules.push(`${context}${rule.cssText.replace(/\s+/g, " ")}`);
        } else if (rule instanceof CSSMediaRule) {
          walk(rule.cssRules, `${context}@media ${rule.conditionText} | `);
        }
        // @font-face et @import : volontairement ignorés
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        walk(sheet.cssRules, "");
      } catch {
        // feuille d'une autre origine
      }
    }

    return { elements, rules: rules.sort() };
  });
}

// ---------- États de l'application ----------

async function seedStorage(
  page: Page,
  base: string,
  selectedUserId: string | null,
) {
  const { week, year } = getISOWeek();
  await page.goto(`${base}/manifest.json`);
  await page.evaluate(
    (selectedUserId, week, year, today, keys) => {
      const now = Date.now();
      const day = 86400000;
      localStorage.clear();
      localStorage.setItem(keys.schemaVersion, "3");
      localStorage.setItem(keys.onboardingDone, "true");
      localStorage.setItem(
        keys.users,
        JSON.stringify({
          lena: {
            id: "lena",
            name: "LÉNA",
            avatar: "🦄",
            color: "#4169E1",
            stars: 730,
            lastActivity: now,
            streakDays: 3,
            lastPlayDate: today,
          },
          noah: {
            id: "noah",
            name: "NOAH",
            avatar: "🚀",
            color: "#e14141",
            stars: 120,
            lastActivity: now - day,
            streakDays: 1,
            lastPlayDate: today,
          },
          youenn: {
            id: "youenn",
            name: "YOUENN",
            avatar: "🦖",
            color: "#32CD32",
            stars: 0,
          },
          lucca: {
            id: "lucca",
            name: "LUCCA",
            avatar: "🦁",
            color: "#FFD700",
            stars: 1000,
            lastActivity: now - 3 * day,
          },
        }),
      );
      localStorage.setItem(
        keys.challenges,
        JSON.stringify({
          lena: {
            weekNumber: week,
            year,
            gamesPlayed: [
              "memoire",
              "pendu",
              "simon",
              "taquin",
              "ombres",
              "bulles",
              "intrus",
            ],
            starsEarned: 310,
            playDays: [today],
            claimedRewards: ["play-3-games"],
          },
        }),
      );
      localStorage.setItem(
        keys.history,
        JSON.stringify({
          lena: [
            { gameId: "memoire", timestamp: now - day, starsEarned: 45 },
            { gameId: "pendu", timestamp: now - 1000, starsEarned: 25 },
            { gameId: "memoire", timestamp: now, starsEarned: 5 },
          ],
        }),
      );
      if (selectedUserId) {
        localStorage.setItem(keys.selectedUserId, selectedUserId);
      }
    },
    selectedUserId,
    week,
    year,
    dateKey(),
    STORAGE_KEYS,
  );
}

async function clickByText(page: Page, text: string) {
  await page.evaluate((text) => {
    Array.from(document.querySelectorAll<HTMLElement>("button"))
      .find(
        (button) =>
          button.innerText.trim() === text || button.innerText.includes(text),
      )
      ?.click();
  }, text);
}

const APP_STATES: Record<string, (page: Page, base: string) => Promise<void>> =
  {
    "accueil-onboarding": async (page, base) => {
      await page.goto(`${base}/manifest.json`);
      await page.evaluate(() => localStorage.clear());
      await page.goto(`${base}/`, { waitUntil: "networkidle0" });
    },
    accueil: async (page, base) => {
      await seedStorage(page, base, null);
      await page.goto(`${base}/`, { waitUntil: "networkidle0" });
    },
    "accueil-ajout": async (page, base) => {
      await seedStorage(page, base, null);
      await page.goto(`${base}/`, { waitUntil: "networkidle0" });
      await clickByText(page, "NOUVEAU JOUEUR");
      await page.waitForSelector('[aria-labelledby="add-user-title"]');
    },
    profil: async (page, base) => {
      await seedStorage(page, base, null);
      await page.goto(`${base}/edit-profile/lena`, {
        waitUntil: "networkidle0",
      });
    },
    "parents-code": async (page, base) => {
      await seedStorage(page, base, null);
      await page.goto(`${base}/parents`, { waitUntil: "networkidle0" });
    },
    parents: async (page, base) => {
      await seedStorage(page, base, null);
      await page.goto(`${base}/parents`, { waitUntil: "networkidle0" });
      for (const digit of "1234") {
        await clickByText(page, digit);
        await sleep(50);
      }
      await page.waitForFunction(() =>
        document.body.innerText.includes("Statistiques Famille"),
      );
    },
    jeux: async (page, base) => {
      await seedStorage(page, base, "lena");
      await page.goto(`${base}/games`, { waitUntil: "networkidle0" });
    },
    partie: async (page, base) => {
      await seedStorage(page, base, "lena");
      await page.goto(`${base}/play/memoire`, { waitUntil: "networkidle0" });
      // Laisser disparaître la notification du bonus de lancement
      await sleep(3000);
    },
    introuvable: async (page, base) => {
      await seedStorage(page, base, null);
      await page.goto(`${base}/pas-une-page`, { waitUntil: "networkidle0" });
    },
  };

async function shootApp(
  browser: Browser,
  base: string,
): Promise<Record<string, Shot>> {
  const shots: Record<string, Shot> = {};
  for (const viewport of VIEWPORTS) {
    for (const [state, open] of Object.entries(APP_STATES)) {
      const context = await browser.createBrowserContext();
      const page = await context.newPage();
      await page.setViewport(viewport);
      await makeDeterministic(page);
      await open(page, base);
      const shot = await freezeAndCapture(page);
      // Les classes utilitaires changent d'un commit à l'autre : seul le rendu compte
      shots[`app/${state}@${viewport.width}`] = {
        elements: shot.elements,
        rules: [],
      };
      await context.close();
    }
  }
  return shots;
}

// ---------- États des jeux ----------

async function shootGames(
  browser: Browser,
  base: string,
  ids: string[],
): Promise<Record<string, Shot>> {
  const shots: Record<string, Shot> = {};
  for (const id of ids) {
    for (const viewport of VIEWPORTS) {
      const context = await browser.createBrowserContext();
      const page = await context.newPage();
      await page.setViewport(viewport);
      await makeDeterministic(page);
      // Le jeu démarre seul : minuteries gelées dès l'ouverture, seul ce que le
      // démarrage construit est photographié
      await page.evaluateOnNewDocument(() => {
        const noop = () => 0;
        Object.assign(window, {
          requestAnimationFrame: noop,
          setInterval: noop,
          setTimeout: noop,
        });
      });
      await page.goto(`${base}/games/${id}.html`, {
        waitUntil: "networkidle0",
      });
      shots[`games/${id}@${viewport.width}`] = await freezeAndCapture(page);

      // L'aide du jeu, ouverte comme le fait l'application
      const opened = await page.evaluate(() => {
        (window as any).GameKit.help.open();
        return document.querySelector("#help.open") !== null;
      });
      if (opened) {
        await sleep(100);
        const shot = await capture(page);
        shots[`games/${id}@${viewport.width}/aide`] = {
          elements: shot.elements,
          rules: [],
        };
      }
      await context.close();
    }
  }
  return shots;
}

// ---------- Comparaison ----------

const NUMBER = /-?\d+(?:\.\d+)?/g;

// Deux valeurs sont équivalentes si elles ne diffèrent que par des écarts
// de mesure inférieurs au pixel (largeur d'un texte, par exemple)
function sameValue(a: string | undefined, b: string | undefined): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined) return false;
  if (a.replace(NUMBER, "#") !== b.replace(NUMBER, "#")) return false;
  const numbersA = a.match(NUMBER) ?? [];
  const numbersB = b.match(NUMBER) ?? [];
  return numbersA.every(
    (value, i) => Math.abs(Number(value) - Number(numbersB[i])) <= 0.6,
  );
}

function compare(
  before: Record<string, Shot>,
  after: Record<string, Shot>,
): number {
  let differences = 0;
  const report = (line: string) => {
    differences++;
    if (differences <= 40) console.log(line);
  };

  for (const state of Object.keys(after)) {
    const a = before[state];
    const b = after[state]!;
    if (!a) {
      report(`❌ ${state} : absent de la photo de référence`);
      continue;
    }
    for (const path of new Set([
      ...Object.keys(a.elements),
      ...Object.keys(b.elements),
    ])) {
      const stylesA = a.elements[path];
      const stylesB = b.elements[path];
      if (!stylesA || !stylesB) {
        report(
          `❌ ${state} : élément ${stylesA ? "disparu" : "apparu"} ${path}`,
        );
        continue;
      }
      // Les variables CSS ne sont pas du rendu : seul leur effet sur les propriétés compte
      const changed = Object.keys({ ...stylesA, ...stylesB }).filter(
        (property) =>
          !property.startsWith("--") &&
          !ignored.has(property) &&
          !sameValue(stylesA[property], stylesB[property]),
      );
      if (changed.length > 0) {
        const detail = changed
          .slice(0, 4)
          .map(
            (property) =>
              `${property}: ${stylesA[property]} → ${stylesB[property]}`,
          )
          .join(" ; ");
        report(
          `❌ ${state} : ${path}\n     ${detail}${changed.length > 4 ? ` (+${changed.length - 4})` : ""}`,
        );
      }
    }
    if (!stylesOnly && (a.rules.length > 0 || b.rules.length > 0)) {
      const rulesB = new Set(b.rules);
      const rulesA = new Set(a.rules);
      for (const rule of a.rules.filter((rule) => !rulesB.has(rule))) {
        report(`❌ ${state} : règle disparue ${rule.slice(0, 160)}`);
      }
      for (const rule of b.rules.filter((rule) => !rulesA.has(rule))) {
        report(`❌ ${state} : règle apparue ${rule.slice(0, 160)}`);
      }
      if (a.rules.length !== b.rules.length) {
        report(
          `❌ ${state} : ${a.rules.length} règles avant, ${b.rules.length} après`,
        );
      }
    }
  }
  if (differences > 40)
    console.log(`… et ${differences - 40} autres différences`);
  return differences;
}

// ---------- Programme ----------

const server = await startServer(PORT);
const browser = await launchBrowser();
let shots: Record<string, Shot> = {};
try {
  if (withApp) shots = { ...shots, ...(await shootApp(browser, server.base)) };
  if (withGames) {
    const ids = gameIds.length > 0 ? gameIds : games.map((game) => game.id);
    shots = { ...shots, ...(await shootGames(browser, server.base, ids)) };
  }
} finally {
  await browser.close();
  server.stop();
}

await mkdir(SNAPSHOT_DIR, { recursive: true });
const file = join(SNAPSHOT_DIR, `${name}.json`);

if (mode === "save") {
  await Bun.write(file, JSON.stringify(shots));
  console.log(`📸 ${Object.keys(shots).length} états photographiés → ${file}`);
} else {
  const reference = (await Bun.file(file).json()) as Record<string, Shot>;
  const differences = compare(reference, shots);
  console.log(
    differences === 0
      ? `✅ ${Object.keys(shots).length} états identiques à la photo « ${name} »`
      : `❌ ${differences} différence(s) avec la photo « ${name} »`,
  );
  process.exit(differences === 0 ? 0 : 1);
}
