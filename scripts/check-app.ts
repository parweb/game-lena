#!/usr/bin/env bun
// Rejoue le parcours complet de l'application dans Chrome headless,
// sur un serveur lancé pour l'occasion (les données du navigateur sont vierges).
//
//   bun run check-app                serveur de développement
//   bun run check-app --production   serveur en mode production
//   bun run check-app --tablet       tablette émulée : écran d'iPad, vrais appuis tactiles
import type { Browser, Frame, Page } from "puppeteer-core";
import { games } from "../shared/catalog";
import { EVENT_POINTS, START_BONUS } from "../shared/protocol";
import { getISOWeek } from "../src/lib/dates";
import {
  TABLET,
  launchBrowser,
  sleep,
  startServer,
  tapElement,
} from "./lib/browser";

const PORT = Number(process.env.CHECK_PORT) || 10199;
const production = process.argv.includes("--production");
const tablet = process.argv.includes("--tablet");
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

function waitForPath(page: Page, path: string) {
  return page.waitForFunction(
    (path) => location.pathname === path,
    { timeout: 5000 },
    path,
  );
}

const stored = (page: Page, key: string) =>
  page.evaluate((key) => localStorage.getItem(key), key);

async function points(page: Page, userId: string): Promise<number> {
  const users = JSON.parse((await stored(page, "game-lena-users")) ?? "{}");
  return users[userId]?.points ?? 0;
}

// Les points du joueur dès qu'ils atteignent la valeur attendue, sinon ceux
// qu'il a au bout de l'attente : on n'attend pas plus qu'il ne faut
async function pointsWhen(
  page: Page,
  userId: string,
  expected: number,
): Promise<number> {
  for (let attempt = 0; attempt < 60; attempt++) {
    if ((await points(page, userId)) === expected) return expected;
    await sleep(50);
  }
  return points(page, userId);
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
async function runWithLegacyData(browser: Browser): Promise<void> {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const { week, year } = getISOWeek();

  // Page sans code applicatif, pour écrire le stockage avant le premier chargement
  await page.goto(`${BASE}/manifest.json`);
  await page.evaluate(
    (week, year) => {
      localStorage.setItem(
        "game-lena-users",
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
      localStorage.setItem("game-lena-selected-user-id", "lena");
      localStorage.setItem("game-lena-onboarding-done", "true");
      localStorage.setItem(
        "game-lena-game-history",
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
        "game-lena-challenge-progress-lena",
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
  );

  await page.goto(`${BASE}/games`, { waitUntil: "networkidle0" });
  await page.waitForSelector('button[aria-label^="Jouer à "]');
  check(
    "anciennes données : points conservés",
    await page.evaluate(() => document.body.innerText.includes("⭐ 730")),
    true,
  );
  const challenges = JSON.parse(
    (await stored(page, "game-lena-challenges")) ?? "{}",
  );
  check("anciennes données : défis repris", challenges.lena?.pointsEarned, 60);
  check(
    "anciennes données : id de jeu traduit",
    JSON.stringify(challenges.lena?.gamesPlayed),
    '["koala-biquette"]',
  );
  check(
    "anciennes données : ancienne clé retirée",
    await stored(page, "game-lena-challenge-progress-lena"),
    null,
  );

  const history = JSON.parse((await stored(page, "game-lena-history")) ?? "{}");
  check("anciennes données : historique par joueur", history.lena?.length, 3);
  check(
    "anciennes données : statistiques affichées",
    await page.evaluate(
      () =>
        document.body.innerText.includes("3 parties") &&
        document.body.innerText.includes("Le Pendu"),
    ),
    true,
  );
  check(
    "anciennes données : ancien historique retiré",
    await stored(page, "game-lena-game-history"),
    null,
  );

  await context.close();
}

async function run(page: Page): Promise<void> {
  // Première visite : onboarding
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
    await stored(page, "game-lena-onboarding-done"),
    "true",
  );

  // Choix du joueur
  check("joueurs par défaut", await playerCards(page), 4);
  await clickSelector(page, 'button[aria-label="Choisir LÉNA"]');
  await waitForPath(page, "/games");
  check(
    "joueur sélectionné",
    await stored(page, "game-lena-selected-user-id"),
    "lena",
  );

  // Liste des jeux
  const gameCards = 'button[aria-label^="Jouer à "]';
  await page.waitForSelector(gameCards);
  const cardCount = () => page.$$eval(gameCards, (els) => els.length);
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

  // Partie : bonus de lancement, puis événements du jeu
  await clickSelector(page, 'button[aria-label="Jouer à Jeu de Mémoire"]');
  await waitForPath(page, "/play/memoire");
  const frame = await gameFrame(page, "memoire");
  let expected = START_BONUS;
  check(
    "bonus de lancement",
    await pointsWhen(page, "lena", expected),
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
  expected += EVENT_POINTS.GAME_STARTED;
  check(
    "démarrage du jeu sans second bonus",
    await points(page, "lena"),
    expected,
  );

  // L'application dit au jeu ce que chaque événement lui a rapporté
  await frame.evaluate(() => {
    const game = window as any;
    game.pointsRecus = 0;
    game.GameKit.onStars((earned: number) => {
      game.pointsRecus += earned;
    });
  });
  await frame.evaluate(() => (window as any).GameKit.levelDone(1));
  expected += EVENT_POINTS.LEVEL_COMPLETED;
  check("niveau terminé", await pointsWhen(page, "lena", expected), expected);
  check(
    "le jeu reçoit les points crédités",
    await frame.evaluate(() => (window as any).pointsRecus),
    EVENT_POINTS.LEVEL_COMPLETED,
  );
  check(
    "notification de points",
    await page.evaluate(
      (text) => document.body.innerText.includes(text),
      "⭐".repeat(EVENT_POINTS.LEVEL_COMPLETED),
    ),
    true,
  );
  check(
    "notification en français",
    await page.evaluate(() =>
      document.body.innerText.includes("Niveau terminé"),
    ),
    true,
  );

  await frame.evaluate(() =>
    window.parent.postMessage(
      {
        type: "GAME_EVENT",
        event: "LEVEL_COMPLETED",
        data: { level: 2 },
        points: 9999,
      },
      location.origin,
    ),
  );
  expected += EVENT_POINTS.LEVEL_COMPLETED;
  check(
    "points annoncés par un jeu ignorés",
    await pointsWhen(page, "lena", expected),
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
  expected += 2 * EVENT_POINTS.ACTION_PERFORMED;
  check(
    "événements rapprochés tous payés",
    await pointsWhen(page, "lena", expected),
    expected,
  );

  // Un niveau déjà payé ne rapporte pas deux fois
  await frame.evaluate(() => (window as any).GameKit.levelDone(1));
  await sleep(300);
  check("niveau rejoué non repayé", await points(page, "lena"), expected);
  const weekly = JSON.parse(
    (await stored(page, "game-lena-challenges")) ?? "{}",
  );
  check("défis de la semaine alimentés", weekly.lena?.pointsEarned, expected);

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

  // Un vrai geste : clic de souris, ou appui en mode tablette (le plein écran l'exige)
  const press = async (selector: string) => {
    if (tablet) {
      const problem = await tapElement(page, page, selector);
      if (problem) tapProblems.push(problem);
    } else {
      await page.click(selector);
    }
  };

  // Le bouton d'aide ouvre l'explication du jeu, qui attend derrière ; son bouton la referme
  const helpState = () =>
    frame.evaluate(() => ({
      open:
        getComputedStyle(document.getElementById("help")!).display !== "none",
      paused: document.documentElement.classList.contains("kit-paused"),
    }));
  await press('button[aria-label="Aide"]');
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
    await press('button[aria-label="Aide"]');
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

  await frame.evaluate(() => ((window as any).partieEnCours = true));
  await press('button[aria-label="Plein écran"]');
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
  await frame.evaluate(() => (window as any).GameKit.levelDone(3));
  await sleep(300);
  expected += EVENT_POINTS.LEVEL_COMPLETED;
  check(
    "plein écran : les points gagnés restent affichés",
    await page.evaluate(() => {
      const toast = document.querySelector('[role="status"]');
      return toast !== null && document.fullscreenElement!.contains(toast);
    }),
    true,
  );
  await press('button[aria-label="Quitter le plein écran"]');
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

  // En plein écran, on ne quitte le jeu que par le retour du navigateur : le plein écran s'arrête avec lui
  await press('button[aria-label="Plein écran"]');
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
  await page.goForward();
  await waitForPath(page, "/play/memoire");
  await gameFrame(page, "memoire");
  expected += START_BONUS;
  check("jeu relancé", await pointsWhen(page, "lena", expected), expected);

  // Retour à la liste : le total suit
  await clickText(page, "Retour");
  await waitForPath(page, "/games");
  await page.waitForSelector(gameCards);
  check(
    "total affiché dans la liste",
    await page.evaluate(
      (text) => document.body.innerText.includes(text),
      `⭐ ${expected}`,
    ),
    true,
  );

  // Son
  await clickSelector(page, 'button[aria-label="Couper le son"]');
  await page.waitForSelector('button[aria-label="Activer le son"]');
  check(
    "son coupé mémorisé",
    await stored(page, "game-lena-sound-muted"),
    "true",
  );
  await clickSelector(page, 'button[aria-label="Activer le son"]');
  await page.waitForSelector('button[aria-label="Couper le son"]');
  check("son réactivé", await stored(page, "game-lena-sound-muted"), "false");

  // Espace parents
  await page.goto(`${BASE}/parents`, { waitUntil: "networkidle0" });
  for (const digit of "1234") {
    await clickText(page, digit, { exact: true });
  }
  await page.waitForFunction(
    () => document.body.innerText.includes("Statistiques Famille"),
    { timeout: 5000 },
  );
  check(
    "total famille",
    await page.evaluate(
      (text) => document.body.innerText.includes(text),
      `⭐ ${expected}`,
    ),
    true,
  );
  await clickText(page, "initialiser toutes les étoiles");
  await clickText(page, "Confirmer", { exact: true });
  await sleep(200);
  check("remise à zéro des points", await points(page, "lena"), 0);

  // Changer le code de l'espace parents : saisie, confirmation, puis l'ancien est refusé
  const typeCode = async (code: string) => {
    for (const digit of code) {
      await clickText(page, digit, { exact: true });
    }
  };
  const waitForText = (text: string) =>
    page.waitForFunction(
      (text) => document.body.innerText.includes(text),
      { timeout: 5000 },
      text,
    );
  await clickText(page, "Changer le code");
  await waitForText("Choisissez un code");
  await typeCode("4321");
  await waitForText("une seconde fois");
  await typeCode("4321");
  await waitForText("Code modifié");
  check(
    "code parental changé",
    await stored(page, "game-lena-parental-pin"),
    "4321",
  );

  await page.goto(`${BASE}/parents`, { waitUntil: "networkidle0" });
  await typeCode("1234");
  await waitForText("Code incorrect");
  check(
    "ancien code refusé",
    await page.evaluate(
      () => !document.body.innerText.includes("Statistiques Famille"),
    ),
    true,
  );
  await sleep(1000);
  await typeCode("4321");
  await waitForText("Statistiques Famille");
  check("nouveau code accepté", true, true);

  // Créer, modifier puis supprimer un joueur
  await page.goto(`${BASE}/games`, { waitUntil: "networkidle0" });
  await clickText(page, "Retour");
  await waitForPath(page, "/");
  check(
    "retour à l'accueil désélectionne",
    await stored(page, "game-lena-selected-user-id"),
    null,
  );

  await clickText(page, "NOUVEAU JOUEUR");
  await page.waitForSelector('[aria-labelledby="add-user-title"] input');
  await page.type('[aria-labelledby="add-user-title"] input', "mila");
  await clickText(page, "Créer");
  await page.waitForSelector('button[aria-label="Choisir MILA"]');
  check("joueur ajouté", await playerCards(page), 5);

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
  check("profil renommé", await playerCards(page), 5);

  await openProfileEditor(page, "ZOÉ");
  await clickText(page, "Supprimer le joueur");
  await clickText(page, "Oui, supprimer");
  await waitForPath(page, "/");
  await page.waitForFunction(
    () => !document.querySelector('button[aria-label="Choisir ZOÉ"]'),
    { timeout: 5000 },
  );
  check("joueur supprimé", await playerCards(page), 4);

  await clickSelector(page, 'button[aria-label="Choisir LÉNA"]');
  await waitForPath(page, "/games");

  // Un jeu qui affiche un score affiche les points de l'application : dans Cube
  // qui tombe, le nombre du jeu et celui de l'en-tête montent ensemble, et ne
  // s'arrêtent pas de monter d'une vague d'étoiles à la suivante
  const beforeLaunch = await points(page, "lena");
  await page.goto(`${BASE}/play/falling-cube`, { waitUntil: "networkidle0" });
  const cube = await gameFrame(page, "falling-cube");
  await cube.waitForFunction("typeof catchStar === 'function'");
  const beforeCube = await pointsWhen(page, "lena", beforeLaunch + START_BONUS);
  await cube.evaluate(
    "for (let i = 0; i < STARS_PER_WAVE + 3; i++) catchStar();",
  );
  const wave = 18 * EVENT_POINTS.ACTION_PERFORMED + EVENT_POINTS.GAME_COMPLETED;
  const earnedInCube =
    (await pointsWhen(page, "lena", beforeCube + wave)) - beforeCube;
  // Le dernier message de points finit d'arriver au jeu
  await sleep(100);
  check(
    "cube : chaque étoile payée, la vague aussi",
    earnedInCube,
    18 * EVENT_POINTS.ACTION_PERFORMED + EVENT_POINTS.GAME_COMPLETED,
  );
  check(
    "cube : le score du jeu est celui de l'application",
    await cube.evaluate(() => document.getElementById("score")!.textContent),
    `⭐ ${earnedInCube}`,
  );

  // Ancien lien d'un jeu renommé
  await page.goto(`${BASE}/play/koala-basic`, { waitUntil: "networkidle0" });
  const koala = await gameFrame(page, "koala-biquette");
  check(
    "ancien lien /play/koala-basic",
    koala.url(),
    `${BASE}/games/koala-biquette.html`,
  );

  // Jeu inconnu : page introuvable, sans redirection en chaîne
  await page.goto(`${BASE}/play/pas-un-jeu`, { waitUntil: "networkidle0" });
  check(
    "jeu inconnu → page introuvable",
    await page.evaluate(() => document.body.innerText.includes("Oups !")),
    true,
  );
  await page.goto(`${BASE}/play/koala-basic`, { waitUntil: "networkidle0" });
  await gameFrame(page, "koala-biquette");

  // Changer de joueur depuis un jeu ramène à ce jeu
  await clickText(page, "LÉNA");
  await waitForPath(page, "/");
  await clickSelector(page, 'button[aria-label="Choisir NOAH"]');
  await waitForPath(page, "/play/koala-basic");
  check(
    "retour au jeu après changement de joueur",
    await stored(page, "game-lena-selected-user-id"),
    "noah",
  );
  check(
    "chemin de retour consommé",
    await stored(page, "game-lena-return-path"),
    null,
  );
}

const server = await startServer(PORT, { production });
BASE = server.base;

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

  await run(page);
  await runWithLegacyData(browser);
  // Le service worker s'installe et met les jeux en cache d'avance
  const offline = await page.evaluate(async () => {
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
    /^game-lena-[0-9a-f]{12}$/.test(offline.name ?? ""),
    true,
  );
  check("jeux précachés pour le hors-ligne", offline.game && offline.kit, true);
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
  if (tapProblems.length > 0) {
    console.error("   appuis en échec :", tapProblems.join(" | "));
  }
} finally {
  await browser?.close();
  server.stop();
}

console.log(
  failures === 0 ? "\n✅ Parcours complet OK" : `\n❌ ${failures} échec(s)`,
);
process.exit(failures === 0 ? 0 : 1);
