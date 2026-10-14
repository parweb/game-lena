#!/usr/bin/env bun
// Rejoue le parcours complet de l'application dans Chrome headless,
// sur un serveur lancé pour l'occasion (les données du navigateur sont vierges).
// Le parcours est une suite d'étapes nommées : une étape qui s'interrompt est
// signalée, et les suivantes repartent d'un état connu.
//
//   bun run check-app                serveur de développement
//   bun run check-app --production   serveur en mode production
//   bun run check-app --tablet       tablette émulée : écran d'iPad, vrais appuis tactiles
//   CHECK_PROFILE=1 bun run check-app   le temps passé dans chaque étape
import type { Browser, Frame, Page } from "puppeteer-core";
import { games } from "../shared/catalog";
import { EVENT_STARS, START_BONUS } from "../shared/protocol";
import { getISOWeek } from "../src/lib/dates";
import { LEGACY_STORAGE_KEYS, STORAGE_KEYS } from "../src/lib/storageKeys";
import {
  TABLET,
  launchBrowser,
  sleep,
  startServer,
  tapElement,
} from "./lib/browser";
import { PROFILE, portFor } from "./lib/options";

const production = process.argv.includes("--production");
const tablet = process.argv.includes("--tablet");
// Chaque mode a son port : on peut les lancer en même temps
const PORT = portFor(
  production
    ? "check-app --production"
    : tablet
      ? "check-app --tablet"
      : "check-app",
);
// Éléments qu'un doigt n'a pas pu toucher normalement (mode tablette)
const tapProblems: string[] = [];
let BASE = "";

let failures = 0;

function check(label: string, actual: unknown, expected: unknown): void {
  const ok = actual === expected;
  if (!ok) failures++;
  const detail = ok ? "" : ` (attendu ${JSON.stringify(expected)})`;
  console.log(
    `${ok ? "✅" : "❌"} ${label}: ${JSON.stringify(actual)}${detail}`,
  );
}

// Activer l'élément marqué : clic simulé, ou appui tactile réel en mode tablette
const MARK = "data-check-target";
async function activateMarked(page: Page): Promise<void> {
  if (tablet) {
    const problem = await tapElement(page, page, `[${MARK}]`);
    if (problem) tapProblems.push(problem);
  } else {
    await page.$eval(`[${MARK}]`, (el) => (el as HTMLElement).click());
  }
  await page.evaluate((mark) => {
    document.querySelector(`[${mark}]`)?.removeAttribute(mark);
  }, MARK);
}

// Cliquer le premier élément dont le texte contient (ou vaut exactement) `text`
async function clickText(
  page: Page,
  text: string,
  { exact = false, selector = "button" } = {},
): Promise<void> {
  await page.waitForFunction(
    (text, exact, selector) =>
      Array.from(document.querySelectorAll<HTMLElement>(selector)).some((el) =>
        exact ? el.innerText.trim() === text : el.innerText.includes(text),
      ),
    { timeout: 5000 },
    text,
    exact,
    selector,
  );
  await page.evaluate(
    (text, exact, selector, mark) => {
      const element = Array.from(
        document.querySelectorAll<HTMLElement>(selector),
      ).find((el) =>
        exact ? el.innerText.trim() === text : el.innerText.includes(text),
      );
      element?.setAttribute(mark, "");
    },
    text,
    exact,
    selector,
    MARK,
  );
  await activateMarked(page);
}

async function clickSelector(page: Page, selector: string): Promise<void> {
  await page.waitForSelector(selector, { timeout: 5000 });
  await page.$eval(selector, (el, mark) => el.setAttribute(mark, ""), MARK);
  await activateMarked(page);
}

// L'application change de page par une transition de vue, pendant laquelle
// la page ne reçoit aucun clic (une demi-seconde) : on attend qu'elle soit finie
async function waitForPath(page: Page, path: string): Promise<void> {
  await page.waitForFunction(
    (path) => location.pathname === path,
    { timeout: 5000 },
    path,
  );
  await page.evaluate(async () => {
    await Promise.allSettled(
      document
        .getAnimations()
        .filter((animation) =>
          (
            animation.effect as KeyframeEffect | null
          )?.pseudoElement?.startsWith("::view-transition"),
        )
        .map((animation) => animation.finished),
    );
  });
}

const stored = (page: Page, key: string) =>
  page.evaluate((key) => localStorage.getItem(key), key);

async function starsOf(page: Page, userId: string): Promise<number> {
  const users = JSON.parse((await stored(page, STORAGE_KEYS.users)) ?? "{}");
  return users[userId]?.stars ?? 0;
}

// Les étoiles du joueur dès qu'elles atteignent la valeur attendue, sinon celles
// qu'il a au bout de l'attente : on n'attend pas plus qu'il ne faut
async function starsWhen(
  page: Page,
  userId: string,
  expected: number,
): Promise<number> {
  for (let attempt = 0; attempt < 60; attempt++) {
    if ((await starsOf(page, userId)) === expected) return expected;
    await sleep(50);
  }
  return starsOf(page, userId);
}

async function gameFrame(page: Page, gameId: string): Promise<Frame> {
  const url = `${BASE}/games/${gameId}.html`;
  for (let attempt = 0; attempt < 40; attempt++) {
    const frame = page.frames().find((f) => f.url() === url);
    if (frame) return frame;
    await sleep(125);
  }
  throw new Error(`Jeu non chargé : ${url}`);
}

const playerCards = (page: Page) =>
  page.$$eval('button[aria-label^="Choisir "]', (els) => els.length);

async function openProfileEditor(page: Page, name: string): Promise<void> {
  await page.waitForSelector(`button[aria-label="Choisir ${name}"]`);
  await page.evaluate(
    (name, mark) => {
      const card = document.querySelector(
        `button[aria-label="Choisir ${name}"]`,
      );
      card?.parentElement
        ?.querySelector<HTMLElement>('button[title="Modifier le profil"]')
        ?.setAttribute(mark, "");
    },
    name,
    MARK,
  );
  await activateMarked(page);
  await page.waitForFunction(
    () => location.pathname.startsWith("/edit-profile/"),
    { timeout: 5000 },
  );
}

// Un navigateur qui contient les données d'une version précédente
async function legacyData(browser: Browser): Promise<void> {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const { week, year } = getISOWeek();

  // Page sans code applicatif, pour écrire le stockage avant le premier chargement
  await page.goto(`${BASE}/manifest.json`);
  await page.evaluate(
    (week, year, keys, legacy) => {
      localStorage.setItem(
        keys.users,
        JSON.stringify({
          lena: {
            id: "lena",
            name: "LÉNA",
            avatar: "🦄",
            color: "#4169E1",
            points: 730,
          },
          noah: {
            id: "noah",
            name: "NOAH",
            avatar: "🚀",
            color: "#e14141",
            points: 12,
          },
        }),
      );
      localStorage.setItem(keys.selectedUserId, "lena");
      localStorage.setItem(keys.onboardingDone, "true");
      localStorage.setItem(
        legacy.gameHistory,
        JSON.stringify([
          { userId: "lena", gameId: "pendu", timestamp: 1, pointsEarned: 5 },
          { userId: "noah", gameId: "memoire", timestamp: 2, pointsEarned: 5 },
          {
            userId: "lena",
            gameId: "koala-basic",
            timestamp: 3,
            pointsEarned: 5,
          },
          { userId: "lena", gameId: "pendu", timestamp: 4, pointsEarned: 5 },
        ]),
      );
      localStorage.setItem(
        legacy.challengeProgressPrefix + "lena",
        JSON.stringify({
          weekNumber: week,
          year,
          gamesPlayed: ["koala-basic"],
          pointsEarned: 60,
          playDays: [],
          claimedRewards: [],
        }),
      );
    },
    week,
    year,
    STORAGE_KEYS,
    LEGACY_STORAGE_KEYS,
  );

  await page.goto(`${BASE}/games`, { waitUntil: "networkidle0" });
  await page.waitForSelector('button[aria-label^="Jouer à "]');
  check(
    "anciennes données : points conservés",
    await page.evaluate(() => document.body.innerText.includes("⭐ 730")),
    true,
  );
  const challenges = JSON.parse(
    (await stored(page, STORAGE_KEYS.challenges)) ?? "{}",
  );
  check("anciennes données : défis repris", challenges.lena?.starsEarned, 60);
  const users = JSON.parse((await stored(page, STORAGE_KEYS.users)) ?? "{}");
  check(
    "anciennes données : les points sont devenus des étoiles",
    JSON.stringify([users.lena?.stars, users.lena?.points, users.noah?.stars]),
    "[730,null,12]",
  );
  check(
    "anciennes données : id de jeu traduit",
    JSON.stringify(challenges.lena?.gamesPlayed),
    '["koala-biquette"]',
  );
  check(
    "anciennes données : ancienne clé retirée",
    await stored(page, LEGACY_STORAGE_KEYS.challengeProgressPrefix + "lena"),
    null,
  );

  const history = JSON.parse(
    (await stored(page, STORAGE_KEYS.history)) ?? "{}",
  );
  check("anciennes données : historique par joueur", history.lena?.length, 3);
  check(
    "anciennes données : statistiques affichées",
    await page.evaluate(
      () =>
        document.body.innerText.includes("3 parties") &&
        document.body.innerText.includes("Le pendu"),
    ),
    true,
  );
  check(
    "anciennes données : ancien historique retiré",
    await stored(page, LEGACY_STORAGE_KEYS.gameHistory),
    null,
  );

  await context.close();
}

// ============================================
// LES ÉTAPES DU PARCOURS
// ============================================
// Chaque étape vérifie une chose et part d'un état connu : si la précédente
// s'interrompt, elle rouvre la page dont elle a besoin au lieu d'échouer à sa
// suite. Les étoiles se comptent par rapport au début de l'étape, jamais par
// un total tenu d'un bout à l'autre du parcours.

// Aller à une page de l'application avec LÉNA pour joueuse et l'accueil déjà vu
async function visit(page: Page, path: string): Promise<void> {
  await page.evaluate((keys) => {
    localStorage.setItem(keys.onboardingDone, "true");
    localStorage.setItem(keys.selectedUserId, "lena");
  }, STORAGE_KEYS);
  // Chaque étape attend ensuite ce dont elle a besoin : inutile d'attendre
  // ici que le réseau se taise (une demi-seconde de silence à chaque visite)
  await page.goto(`${BASE}${path}`, { waitUntil: "load" });
}

const currentPath = (page: Page) => new URL(page.url()).pathname;

// Le jeu de mémoire ouvert dans l'application : rouvert seulement si l'étape
// précédente l'a quitté
async function memoire(page: Page): Promise<Frame> {
  if (currentPath(page) !== "/play/memoire") {
    await visit(page, "/play/memoire");
  }
  const frame = await gameFrame(page, "memoire");
  await frame.waitForSelector("#gameArea", { visible: true });
  return frame;
}

// Le jeu annonce un niveau terminé, par son numéro. Le kit numérote seul les
// paliers : pour rejouer le même, on parle le contrat directement.
const levelCompleted = (frame: Frame, level: number) =>
  frame.evaluate((level) => {
    window.parent.postMessage(
      { type: "GAME_EVENT", event: "LEVEL_COMPLETED", data: { level } },
      window.location.origin,
    );
  }, level);

// Un vrai geste : clic de souris, ou appui en mode tablette (le plein écran l'exige)
async function press(page: Page, selector: string): Promise<void> {
  if (tablet) {
    const problem = await tapElement(page, page, selector);
    if (problem) tapProblems.push(problem);
  } else {
    await page.click(selector);
  }
}

const GAME_CARDS = 'button[aria-label^="Jouer à "]';

const waitForText = (page: Page, text: string) =>
  page.waitForFunction(
    (text) => document.body.innerText.includes(text),
    { timeout: 5000 },
    text,
  );

const shows = (page: Page, text: string) =>
  page.evaluate((text) => document.body.innerText.includes(text), text);

async function typeCode(page: Page, code: string): Promise<void> {
  for (const digit of code) {
    await clickText(page, digit, { exact: true });
  }
}

// Première visite : l'accueil, puis le choix du joueur. Seule étape qui part
// d'un navigateur vierge : elle passe en premier.
async function firstVisit(page: Page): Promise<void> {
  await page.goto(`${BASE}/`, { waitUntil: "networkidle0" });
  const onboarding = '[aria-labelledby="onboarding-title"]';
  check(
    "onboarding à la première visite",
    (await page.$(onboarding)) !== null,
    true,
  );
  await clickText(page, "Passer");
  await page.waitForFunction(
    (selector) => !document.querySelector(selector),
    { timeout: 5000 },
    onboarding,
  );
  check(
    "onboarding mémorisé",
    await stored(page, STORAGE_KEYS.onboardingDone),
    "true",
  );

  check("joueurs par défaut", await playerCards(page), 4);
  await clickSelector(page, 'button[aria-label="Choisir LÉNA"]');
  await waitForPath(page, "/games");
  check(
    "joueur sélectionné",
    await stored(page, STORAGE_KEYS.selectedUserId),
    "lena",
  );
}

async function gameList(page: Page): Promise<void> {
  if (currentPath(page) !== "/games") await visit(page, "/games");
  await page.waitForSelector(GAME_CARDS);
  const cardCount = () => page.$$eval(GAME_CARDS, (els) => els.length);
  check("jeux du catalogue affichés", await cardCount(), games.length);
  await page.waitForFunction(
    () =>
      Array.from(
        document.querySelectorAll<HTMLImageElement>('img[src^="/previews/"]'),
      ).every((img) => img.complete),
    { timeout: 10000 },
  );
  const previews = await page.$$eval(
    'img[src^="/previews/"]',
    (imgs) =>
      (imgs as HTMLImageElement[]).filter((img) => img.naturalWidth > 0).length,
  );
  check("previews chargées", previews, games.length);
  await clickText(page, "Facile");
  await sleep(200);
  check(
    "filtre Facile",
    await cardCount(),
    games.filter((game) => game.difficulty === "easy").length,
  );
  await clickText(page, "Tous");
}

// Une partie : le bonus de lancement, puis ce que rapporte chaque événement
async function stars(page: Page): Promise<void> {
  if (currentPath(page) !== "/games") await visit(page, "/games");
  await page.waitForSelector(GAME_CARDS);
  let expected = (await starsOf(page, "lena")) + START_BONUS;
  await clickSelector(page, 'button[aria-label="Jouer à Jeu de mémoire"]');
  await waitForPath(page, "/play/memoire");
  const frame = await gameFrame(page, "memoire");
  check(
    "bonus de lancement",
    await starsWhen(page, "lena", expected),
    expected,
  );

  // Le jeu s'ouvre directement sur la partie : pas d'écran de démarrage, l'aide reste fermée
  await frame.waitForSelector("#gameArea", { visible: true });
  await sleep(300);
  check(
    "le jeu s'ouvre sur la partie, aide fermée",
    await frame.evaluate(() => {
      const help = document.getElementById("help");
      return help !== null && getComputedStyle(help).display === "none";
    }),
    true,
  );
  expected += EVENT_STARS.GAME_STARTED;
  check(
    "démarrage du jeu sans second bonus",
    await starsOf(page, "lena"),
    expected,
  );

  // L'application dit au jeu ce que chaque événement lui a rapporté
  await frame.evaluate(() => {
    const game = window as any;
    game.starsReceived = 0;
    game.GameKit.onStars((earned: number) => {
      game.starsReceived += earned;
    });
  });
  await levelCompleted(frame, 1);
  expected += EVENT_STARS.LEVEL_COMPLETED;
  check("niveau terminé", await starsWhen(page, "lena", expected), expected);
  check(
    "le jeu reçoit les étoiles créditées",
    await frame.evaluate(() => (window as any).starsReceived),
    EVENT_STARS.LEVEL_COMPLETED,
  );
  check(
    "notification d'étoiles",
    await shows(page, "⭐".repeat(EVENT_STARS.LEVEL_COMPLETED)),
    true,
  );
  check("notification en français", await shows(page, "Niveau terminé"), true);

  await frame.evaluate(() =>
    window.parent.postMessage(
      {
        type: "GAME_EVENT",
        event: "LEVEL_COMPLETED",
        data: { level: 2 },
        stars: 9999,
      },
      location.origin,
    ),
  );
  expected += EVENT_STARS.LEVEL_COMPLETED;
  check(
    "points annoncés par un jeu ignorés",
    await starsWhen(page, "lena", expected),
    expected,
  );
  const toastTops = await page.$$eval('[role="status"]', (toasts) =>
    toasts.map((toast) => Math.round(toast.getBoundingClientRect().top)),
  );
  check("plusieurs notifications affichées", toastTops.length >= 2, true);
  check(
    "notifications empilées, pas superposées",
    new Set(toastTops).size,
    toastTops.length,
  );

  // Deux réussites coup sur coup comptent toutes les deux, et chacune montre
  // son étoile dans le jeu, sans notification de l'application
  await page.waitForSelector('[role="status"]', { hidden: true });
  await frame.evaluate(() => {
    (window as any).GameKit.star("étoile");
    (window as any).GameKit.star("étoile");
  });
  await frame.waitForSelector(".kit-star");
  check(
    "une étoile gagnée se montre dans le jeu",
    await frame.$$eval(".kit-star", (stars) => stars.length),
    2,
  );
  check(
    "pas de notification pour une étoile seule",
    await page.$$eval('[role="status"]', (toasts) => toasts.length),
    0,
  );
  expected += 2 * EVENT_STARS.ACTION_PERFORMED;
  check(
    "événements rapprochés tous payés",
    await starsWhen(page, "lena", expected),
    expected,
  );

  // Un niveau déjà payé ne rapporte pas deux fois
  await levelCompleted(frame, 1);
  await sleep(300);
  check("niveau rejoué non repayé", await starsOf(page, "lena"), expected);
  const weekly = JSON.parse(
    (await stored(page, STORAGE_KEYS.challenges)) ?? "{}",
  );
  check("défis de la semaine alimentés", weekly.lena?.starsEarned, expected);
}

// Ce que l'application pose autour du jeu : ses boutons, et rien par-dessus lui
async function aroundTheGame(page: Page): Promise<void> {
  const frame = await memoire(page);

  // Le bouton son de l'application coupe aussi le son du jeu en cours
  const gameVolume = () =>
    frame.evaluate(() => (window as any).GameKit.audio.output.gain.value);
  check("son du jeu actif", await gameVolume(), 1);
  await clickSelector(page, 'button[aria-label="Couper le son"]');
  await page.waitForSelector('button[aria-label="Activer le son"]');
  await sleep(200);
  check("son du jeu coupé par l'application", await gameVolume(), 0);
  await clickSelector(page, 'button[aria-label="Activer le son"]');
  await page.waitForSelector('button[aria-label="Couper le son"]');
  await sleep(200);
  check("son du jeu rétabli", await gameVolume(), 1);

  // Rien de l'application ne prend les appuis du jeu : ses coins et son centre lui appartiennent
  const covering = await page.evaluate(() => {
    const iframe = document.querySelector("iframe")!;
    const rect = iframe.getBoundingClientRect();
    const inset = 40;
    const points: [number, number][] = [
      [rect.left + inset, rect.top + inset],
      [rect.right - inset, rect.top + inset],
      [rect.left + inset, rect.bottom - inset],
      [rect.right - inset, rect.bottom - inset],
      [rect.left + rect.width / 2, rect.top + rect.height / 2],
    ];
    return points
      .map(([x, y]) => document.elementFromPoint(x, y))
      .filter((element) => element !== iframe)
      .map((element) => element?.textContent?.trim() || element?.tagName)
      .join(" ");
  });
  check("rien ne prend les appuis du jeu", covering, "");

  // Aide, son et plein écran : dans l'en-tête du jeu, une seule fois, pour tous les jeux
  check(
    "aide, son et plein écran dans l'en-tête",
    await page.evaluate(() => {
      const inHeader = (label: string) =>
        document.querySelectorAll(`header button[aria-label="${label}"]`)
          .length === 1 &&
        document.querySelectorAll(`button[aria-label="${label}"]`).length === 1;
      return (
        inHeader("Aide") && inHeader("Couper le son") && inHeader("Plein écran")
      );
    }),
    true,
  );

  // Tout l'en-tête tient dans la largeur de l'écran, aucun bouton n'en sort
  const headerFits = () =>
    page.evaluate(() => {
      const header = document.querySelector("header")!;
      return (
        header.scrollWidth <= header.clientWidth &&
        Array.from(header.querySelectorAll("button")).every((button) => {
          const rect = button.getBoundingClientRect();
          return rect.left >= 0 && rect.right <= window.innerWidth;
        })
      );
    });
  check("en-tête du jeu : tout tient à l'écran", await headerFits(), true);
  const viewport = page.viewport()!;
  await page.setViewport({ ...viewport, width: 768, height: 1024 });
  await sleep(300);
  check("en-tête du jeu : tout tient en portrait", await headerFits(), true);
  await page.setViewport(viewport);
  await sleep(300);
}

// Le bouton d'aide ouvre l'explication du jeu, qui attend derrière
async function help(page: Page): Promise<void> {
  const frame = await memoire(page);
  const helpState = () =>
    frame.evaluate(() => ({
      open:
        getComputedStyle(document.getElementById("help")!).display !== "none",
      paused: document.documentElement.classList.contains("kit-paused"),
    }));
  await press(page, 'button[aria-label="Aide"]');
  await frame.waitForSelector("#help.open");
  const helpOpened = await helpState();
  check("aide du jeu ouverte depuis l'en-tête", helpOpened.open, true);
  check("jeu en pause pendant l'aide", helpOpened.paused, true);
  if (tablet) {
    const problem = await tapElement(page, frame, "#help button");
    if (problem) tapProblems.push(problem);
  } else {
    await frame.$eval("#help button", (el) => (el as HTMLElement).click());
  }
  await sleep(300);
  const helpClosed = await helpState();
  check(
    "aide refermée, le jeu reprend",
    !helpClosed.open && !helpClosed.paused,
    true,
  );

  // Au clavier : le bouton d'aide est dans l'application, mais c'est l'aide
  // qui reçoit Échap, et le jeu qui garde ensuite les touches
  if (!tablet) {
    await press(page, 'button[aria-label="Aide"]');
    await frame.waitForSelector("#help.open");
    await page.keyboard.press("Escape");
    await sleep(300);
    const afterEscape = await helpState();
    check(
      "Échap referme l'aide ouverte depuis l'en-tête",
      !afterEscape.open && !afterEscape.paused,
      true,
    );
    check(
      "le clavier est au jeu après l'aide",
      await frame.evaluate(() => document.hasFocus()),
      true,
    );
  }
}

async function fullscreen(page: Page): Promise<void> {
  const frame = await memoire(page);
  await frame.evaluate(() => ((window as any).partieEnCours = true));
  await press(page, 'button[aria-label="Plein écran"]');
  await page.waitForSelector('button[aria-label="Quitter le plein écran"]');
  await sleep(300);
  check(
    "plein écran : seulement le jeu, sur tout l'écran",
    await page.evaluate(() => {
      const rect = document.querySelector("iframe")!.getBoundingClientRect();
      return (
        document.fullscreenElement !== null &&
        document.querySelector("header") === null &&
        Math.round(rect.left) === 0 &&
        Math.round(rect.top) === 0 &&
        Math.round(rect.width) === window.innerWidth &&
        Math.round(rect.height) === window.innerHeight
      );
    }),
    true,
  );
  // Ce que l'application affiche par-dessus le jeu reste visible en plein écran
  await page.waitForSelector('[role="status"]', { hidden: true });
  await levelCompleted(frame, 3);
  await sleep(300);
  check(
    "plein écran : les étoiles gagnées restent affichées",
    await page.evaluate(() => {
      const toast = document.querySelector('[role="status"]');
      return toast !== null && document.fullscreenElement!.contains(toast);
    }),
    true,
  );
  await press(page, 'button[aria-label="Quitter le plein écran"]');
  await page.waitForSelector('button[aria-label="Plein écran"]');
  check(
    "plein écran quitté, en-tête revenu",
    await page.evaluate(
      () =>
        document.fullscreenElement === null &&
        document.querySelector("header") !== null,
    ),
    true,
  );
  check(
    "le plein écran ne recharge pas le jeu",
    await frame.evaluate(() => (window as any).partieEnCours === true),
    true,
  );

  // En plein écran, on ne quitte le jeu que par le retour du navigateur : le
  // plein écran s'arrête avec lui. La liste des jeux doit être la page d'avant.
  await visit(page, "/games");
  await clickSelector(page, 'button[aria-label="Jouer à Jeu de mémoire"]');
  await waitForPath(page, "/play/memoire");
  await memoire(page);
  await press(page, 'button[aria-label="Plein écran"]');
  await page.waitForSelector('button[aria-label="Quitter le plein écran"]');
  await page.goBack();
  await waitForPath(page, "/games");
  await sleep(300);
  check(
    "quitter le jeu quitte le plein écran",
    await page.evaluate(() => document.fullscreenElement === null),
    true,
  );
  // Y revenir relance le jeu, avec son bonus de lancement
  const before = await starsOf(page, "lena");
  await page.goForward();
  await waitForPath(page, "/play/memoire");
  await gameFrame(page, "memoire");
  check(
    "jeu relancé",
    await starsWhen(page, "lena", before + START_BONUS),
    before + START_BONUS,
  );
}

// Retour à la liste : le total suit, et le son se règle aussi d'ici
async function backToList(page: Page): Promise<void> {
  await memoire(page);
  await clickText(page, "Retour");
  await waitForPath(page, "/games");
  await page.waitForSelector(GAME_CARDS);
  check(
    "total affiché dans la liste",
    await shows(page, `⭐ ${await starsOf(page, "lena")}`),
    true,
  );

  await clickSelector(page, 'button[aria-label="Couper le son"]');
  await page.waitForSelector('button[aria-label="Activer le son"]');
  check(
    "son coupé mémorisé",
    await stored(page, STORAGE_KEYS.soundMuted),
    "true",
  );
  await clickSelector(page, 'button[aria-label="Activer le son"]');
  await page.waitForSelector('button[aria-label="Couper le son"]');
  check("son réactivé", await stored(page, STORAGE_KEYS.soundMuted), "false");
}

async function parents(page: Page): Promise<void> {
  await visit(page, "/parents");
  const users = JSON.parse((await stored(page, STORAGE_KEYS.users)) ?? "{}");
  const family = Object.values<{ stars?: number }>(users).reduce(
    (sum, user) => sum + (user.stars ?? 0),
    0,
  );
  await typeCode(page, "1234");
  await waitForText(page, "Statistiques Famille");
  check("total famille", await shows(page, `⭐ ${family}`), true);
  await clickText(page, "initialiser toutes les étoiles");
  await clickText(page, "Confirmer", { exact: true });
  await sleep(200);
  check("remise à zéro des étoiles", await starsOf(page, "lena"), 0);

  // Changer le code : saisie, confirmation, puis l'ancien est refusé
  await clickText(page, "Changer le code");
  await waitForText(page, "Choisissez un code");
  await typeCode(page, "4321");
  await waitForText(page, "une seconde fois");
  await typeCode(page, "4321");
  await waitForText(page, "Code modifié");
  check(
    "code parental changé",
    await stored(page, STORAGE_KEYS.parentalPin),
    "4321",
  );

  await page.goto(`${BASE}/parents`, { waitUntil: "networkidle0" });
  await typeCode(page, "1234");
  await waitForText(page, "Code incorrect");
  check(
    "ancien code refusé",
    !(await shows(page, "Statistiques Famille")),
    true,
  );
  await sleep(1000);
  await typeCode(page, "4321");
  await waitForText(page, "Statistiques Famille");
  check("nouveau code accepté", true, true);
}

// Créer, modifier puis supprimer un joueur
async function players(page: Page): Promise<void> {
  await visit(page, "/games");
  await clickText(page, "Retour");
  await waitForPath(page, "/");
  check(
    "retour à l'accueil désélectionne",
    await stored(page, STORAGE_KEYS.selectedUserId),
    null,
  );
  const before = await playerCards(page);

  await clickText(page, "NOUVEAU JOUEUR");
  await page.waitForSelector('[aria-labelledby="add-user-title"] input');
  await page.type('[aria-labelledby="add-user-title"] input', "mila");
  await clickText(page, "Créer");
  await page.waitForSelector('button[aria-label="Choisir MILA"]');
  check("joueur ajouté", await playerCards(page), before + 1);

  await openProfileEditor(page, "MILA");
  const nameInput = '[aria-labelledby="edit-profile-title"] input';
  await page.waitForSelector(nameInput);
  await page.$eval(nameInput, (el) => {
    (el as HTMLInputElement).focus();
    (el as HTMLInputElement).select();
  });
  await page.keyboard.type("zoé");
  await clickText(page, "Sauvegarder");
  await waitForPath(page, "/");
  await page.waitForSelector('button[aria-label="Choisir ZOÉ"]');
  check("profil renommé", await playerCards(page), before + 1);

  await openProfileEditor(page, "ZOÉ");
  await clickText(page, "Supprimer le joueur");
  await clickText(page, "Oui, supprimer");
  // Supprimer un joueur demande le code parental (changé par l'étape
  // « Espace parents »)
  await typeCode(
    page,
    (await stored(page, STORAGE_KEYS.parentalPin)) ?? "1234",
  );
  await waitForPath(page, "/");
  await page.waitForFunction(
    () => !document.querySelector('button[aria-label="Choisir ZOÉ"]'),
    { timeout: 5000 },
  );
  check("joueur supprimé", await playerCards(page), before);
}

// Un jeu qui affiche un score affiche les étoiles de l'application : dans Cube
// qui tombe, le nombre du jeu (les étoiles de la partie, étoile de lancement
// comprise) et celui de l'en-tête montent ensemble, et ne s'arrêtent pas de
// monter d'une vague d'étoiles à la suivante
async function gameScore(page: Page): Promise<void> {
  const beforeLaunch = await starsOf(page, "lena");
  await visit(page, "/play/falling-cube");
  const cube = await gameFrame(page, "falling-cube");
  await cube.waitForFunction("typeof catchStar === 'function'");
  const beforeCube = await starsWhen(page, "lena", beforeLaunch + START_BONUS);
  await cube.evaluate(
    "for (let i = 0; i < STARS_PER_WAVE + 3; i++) catchStar();",
  );
  const wave = 18 * EVENT_STARS.ACTION_PERFORMED + EVENT_STARS.GAME_COMPLETED;
  const earnedInCube =
    (await starsWhen(page, "lena", beforeCube + wave)) - beforeCube;
  // Le dernier message d'étoiles finit d'arriver au jeu
  await sleep(100);
  check("cube : chaque étoile payée, la vague aussi", earnedInCube, wave);
  check(
    "cube : le score du jeu est celui de l'application",
    await cube.evaluate(() => document.getElementById("score")!.textContent),
    `⭐ ${START_BONUS + earnedInCube}`,
  );
}

async function links(page: Page): Promise<void> {
  // Ancien lien d'un jeu renommé
  await visit(page, "/play/koala-basic");
  const koala = await gameFrame(page, "koala-biquette");
  check(
    "ancien lien /play/koala-basic",
    koala.url(),
    `${BASE}/games/koala-biquette.html`,
  );

  // Jeu inconnu : page introuvable, sans redirection en chaîne
  await page.goto(`${BASE}/play/pas-un-jeu`, { waitUntil: "networkidle0" });
  check("jeu inconnu → page introuvable", await shows(page, "Oups !"), true);
}

// Changer de joueur depuis un jeu ramène à ce jeu
async function switchPlayer(page: Page): Promise<void> {
  await visit(page, "/play/koala-basic");
  await gameFrame(page, "koala-biquette");
  await clickText(page, "LÉNA");
  await waitForPath(page, "/");
  await clickSelector(page, 'button[aria-label="Choisir NOAH"]');
  await waitForPath(page, "/play/koala-basic");
  check(
    "retour au jeu après changement de joueur",
    await stored(page, STORAGE_KEYS.selectedUserId),
    "noah",
  );
  check(
    "chemin de retour consommé",
    await stored(page, STORAGE_KEYS.returnPath),
    null,
  );
}

// Le service worker s'installe et met les jeux en cache d'avance
async function offline(page: Page, browser: Browser): Promise<void> {
  const cache = await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    const [name] = await caches.keys();
    const cache = await caches.open(name!);
    return {
      name,
      game: Boolean(await cache.match("/games/taquin.html")),
      kit: Boolean(await cache.match("/games/_kit/kit.js")),
    };
  });
  check(
    "cache versionné",
    /^game-lena-[0-9a-f]{12}$/.test(cache.name ?? ""),
    true,
  );
  check("jeux précachés pour le hors-ligne", cache.game && cache.kit, true);

  // Un jeu modifié depuis sa mise en cache : en développement la page reçoit
  // celui du disque dès le rechargement, en production celui du cache jusqu'à
  // la version suivante. Le cache reçoit un faux jeu, pour voir lequel arrive.
  const served = await page.evaluate(async () => {
    const [name] = await caches.keys();
    const cache = await caches.open(name!);
    const url = "/games/taquin.html";
    const cached = await cache.match(url);
    await cache.put(url, new Response("ancienne version"));
    const body = await (await fetch(url)).text();
    await cache.put(url, cached!);
    return {
      controlled: navigator.serviceWorker.controller !== null,
      fromCache: body === "ancienne version",
    };
  });
  check("page servie par le service worker", served.controlled, true);
  check(
    production
      ? "en production, un jeu vient du cache"
      : "en développement, un jeu vient du disque",
    served.fromCache,
    production,
  );

  // Sans réseau, l'application se lance quand même, y compris sur une page
  // jamais ouverte : le service worker sert l'application depuis « / » et ses
  // assets depuis le cache, plutôt que la page hors ligne. Le réseau est coupé
  // pour la page ET pour le service worker : setOfflineMode seul laisse ce
  // dernier joindre le serveur, et ne prouverait rien
  const worker = await browser.waitForTarget(
    (target) => target.type() === "service_worker",
  );
  const workerSession = await worker.createCDPSession();
  const network = (offline: boolean) =>
    workerSession.send("Network.emulateNetworkConditions", {
      offline,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    });
  await workerSession.send("Network.enable");
  await network(true);
  await page.setOfflineMode(true);
  try {
    await page.goto(`${BASE}/play/simon`, { waitUntil: "domcontentloaded" });
    const game = await page
      .waitForSelector('iframe[src*="simon"]', { timeout: 10000 })
      .then(() => true)
      .catch(() => false);
    check("hors ligne, une page jamais ouverte montre le jeu", game, true);
  } finally {
    await page.setOfflineMode(false);
    await network(false);
    await workerSession.detach();
  }
}

const STEPS: [string, (page: Page, browser: Browser) => Promise<void>][] = [
  ["Première visite", firstVisit],
  ["Liste des jeux", gameList],
  ["Une partie et ses étoiles", stars],
  ["Autour du jeu", aroundTheGame],
  ["Aide", help],
  ["Plein écran", fullscreen],
  ["Retour à la liste", backToList],
  ["Espace parents", parents],
  ["Joueurs", players],
  ["Score d'un jeu", gameScore],
  ["Liens", links],
  ["Changement de joueur", switchPlayer],
  ["Données d'une version précédente", (_page, browser) => legacyData(browser)],
  ["Hors ligne", offline],
];

// ============================================
// LE PARCOURS
// ============================================

const server = await startServer(PORT, { production });
BASE = server.base;

const interrupted: string[] = [];
let browser;
try {
  browser = await launchBrowser();
  const page = await browser.newPage();
  if (tablet) {
    await page.emulate(TABLET);
  } else {
    await page.setViewport({ width: 1400, height: 900 });
  }
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  // Tout doit venir du serveur de l'application : rien ne dépend d'Internet
  const external = new Set<string>();
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith("http") && url.host !== `localhost:${PORT}`) {
      external.add(url.host);
    }
  });

  for (const [name, step] of STEPS) {
    const started = Date.now();
    console.log(`\n— ${name}`);
    try {
      await step(page, browser);
    } catch (error) {
      // L'étape s'arrête là ; les suivantes repartent d'un état connu
      failures++;
      interrupted.push(name);
      console.log(`❌ étape interrompue : ${String(error).split("\n")[0]}`);
    }
    if (PROFILE) {
      console.log(`⏱  ${((Date.now() - started) / 1000).toFixed(1)} s`);
    }
  }

  console.log("\n— Sur tout le parcours");
  check("erreurs JavaScript", errors.join(" | "), "");
  if (tablet) {
    check("éléments impossibles à toucher", tapProblems.join(" | "), "");
  }
  check("requêtes vers l'extérieur", [...external].join(", "), "");
  check(
    "polices chargées",
    await page.evaluate(
      () =>
        document.fonts.check('16px "Fredoka"') &&
        document.fonts.check('16px "Baloo 2"'),
    ),
    true,
  );
} catch (error) {
  failures++;
  console.error("❌ Parcours interrompu :", error);
} finally {
  await browser?.close();
  server.stop();
}

if (interrupted.length > 0) {
  console.log(`\nÉtapes interrompues : ${interrupted.join(", ")}`);
}
console.log(
  failures === 0 ? "\n✅ Parcours complet OK" : `\n❌ ${failures} échec(s)`,
);
process.exit(failures === 0 ? 0 : 1);
