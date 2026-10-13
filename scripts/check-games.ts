#!/usr/bin/env bun
// Ouvre chaque jeu du catalogue dans Chrome headless et vérifie qu'il démarre :
// pas d'erreur JavaScript, kit chargé, début de manche signalé à l'application,
// aide ouverte à la demande avec le jeu en pause derrière, confettis dessinés,
// un seul contexte audio dont la sortie suit le réglage son, sauvegardes rangées
// par jeu et par joueur.
//
//   bun run check-games [ids de jeux...]
//   bun run check-games --tablet [ids...]     tablette émulée (iPad en paysage), appuis tactiles
//   bun run check-games --portrait [ids...]   la même, tenue en portrait
//   bun run check-games --all [ids...]        les trois, dans le même navigateur
//
// Plusieurs jeux sont vérifiés à la fois (CHECK_JOBS pour en changer le nombre).
// CHECK_PROFILE=1 affiche où passe le temps de chaque vérification.
import type { Browser, Device, Page } from "puppeteer-core";
import { games } from "../shared/catalog";
import {
  EVENT_POINTS,
  gameCommand,
  gamePoints,
  newRun,
  parseGameMessage,
  scoreEvent,
} from "../shared/protocol";
import {
  TABLET,
  TABLET_PORTRAIT,
  launchBrowser,
  runPool,
  sleep,
  startServer,
  tapElement,
} from "./lib/browser";

const PORT = Number(process.env.CHECK_PORT) || 10197;

// Exécute du code dans le jeu (ses variables globales sont accessibles) et retourne
// les événements envoyés à l'application pendant ce temps
async function eventsAfter(page: Page, code: string): Promise<string[]> {
  await page.evaluate(() => {
    (window as any).__gameEvents.length = 0;
  });
  await page.evaluate(code);
  await sleep(150);
  return page.evaluate(() => [...(window as any).__gameEvents]);
}

const count = (events: string[], name: string) =>
  events.filter((event) => event === name).length;

// Un événement de réussite ne part que si le joueur a réussi
async function passOrFail(
  page: Page,
  failing: string,
  passing: string,
  event: string,
): Promise<string[]> {
  const problems: string[] = [];
  if ((await eventsAfter(page, failing)).includes(event)) {
    problems.push(`${event} envoyé sans bonnes réponses`);
  }
  if (!(await eventsAfter(page, passing)).includes(event)) {
    problems.push(`${event} non envoyé malgré de bonnes réponses`);
  }
  return problems;
}

// Un jeu de taille fixe tient dans une petite fenêtre, et un pointeur placé au
// centre de son canvas à l'écran correspond bien au centre du canvas
async function fitsSmallWindow(page: Page): Promise<string[]> {
  const problems: string[] = [];
  await page.setViewport({ width: 480, height: 420 });
  await sleep(300);
  const measure = await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>("#gameCanvas")!;
    const rect = canvas.getBoundingClientRect();
    const center = (window as any).GameKit.pointerPosition(
      {
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
      },
      canvas,
    );
    return {
      fits:
        rect.left >= -1 &&
        rect.top >= -1 &&
        rect.right <= window.innerWidth + 1 &&
        rect.bottom <= window.innerHeight + 1,
      centered:
        Math.abs(center.x - canvas.width / 2) < 2 &&
        Math.abs(center.y - canvas.height / 2) < 2,
    };
  });
  if (!measure.fits) problems.push("le jeu dépasse d'une petite fenêtre");
  if (!measure.centered) problems.push("le pointeur ne tombe pas juste");
  await page.setViewport({ width: 1280, height: 720 });
  await sleep(200);
  return problems;
}

// L'aide : fermée à l'ouverture du jeu, ouverte à la demande de l'application,
// et le jeu attend derrière (animations, minuteries, horloge) jusqu'à sa fermeture
async function checkHelp(page: Page, realTap: boolean): Promise<string[]> {
  const problems: string[] = [];
  const helpShown = () =>
    page.evaluate(() => {
      const help = document.getElementById("help");
      return help !== null && getComputedStyle(help).display !== "none";
    });
  if (await helpShown()) problems.push("aide affichée d'elle-même");

  // Témoins de ce qui tourne dans le jeu : une animation et une minuterie
  await page.evaluate(() => {
    const probe = { frames: 0, ticks: 0 };
    (window as any).__probe = probe;
    const loop = () => {
      probe.frames++;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    setInterval(() => probe.ticks++, 30);
  });
  const sample = () =>
    page.evaluate(() => ({
      ...((window as any).__probe as { frames: number; ticks: number }),
      clock: performance.now(),
      // L'heure réelle : le kit suspend Date.now(), pas new Date()
      real: new Date().getTime(),
      events: ((window as any).__gameEvents as string[]).length,
    }));

  // Ouvert seul, le jeu est sa propre fenêtre parente : la demande lui arrive
  // comme si elle venait de l'application
  await page.evaluate(
    (command) => window.postMessage(command, location.origin),
    gameCommand("SHOW_HELP"),
  );
  await page.waitForSelector("#help.open", { timeout: 2000 }).catch(() => {});
  const help = await page.evaluate(() => {
    const element = document.getElementById("help");
    if (!element || getComputedStyle(element).display === "none") return null;
    const rect = element.getBoundingClientRect();
    return {
      covers:
        rect.left <= 0 &&
        rect.top <= 0 &&
        rect.right >= window.innerWidth &&
        rect.bottom >= window.innerHeight,
      // Rien du jeu ne passe devant : sondé sur une grille de 5 × 5 points
      onTop: [0.02, 0.25, 0.5, 0.75, 0.98].every((x) =>
        [0.02, 0.25, 0.5, 0.75, 0.98].every(
          (y) =>
            document
              .elementFromPoint(window.innerWidth * x, window.innerHeight * y)
              ?.closest("#help") !== null,
        ),
      ),
      text: element.innerText.trim().length,
      buttons: element.querySelectorAll("button").length,
    };
  });
  if (!help) return [...problems, "aide non ouverte à la demande"];
  if (!help.covers || !help.onTop) {
    problems.push("l'aide ne recouvre pas tout le jeu");
  }
  if (help.text < 30) problems.push("aide sans explication");
  if (help.buttons !== 1) {
    problems.push(`${help.buttons} boutons dans l'aide (un seul attendu)`);
  }

  const before = await sample();
  await sleep(200);
  const during = await sample();
  if (
    during.frames !== before.frames ||
    during.ticks !== before.ticks ||
    during.clock !== before.clock ||
    during.events !== before.events
  ) {
    problems.push("le jeu continue pendant l'aide");
  }

  if (realTap) {
    const problem = await tapElement(page, page, "#help button");
    if (problem) problems.push(problem);
  } else {
    await page.evaluate(() =>
      document.querySelector<HTMLElement>("#help button")?.click(),
    );
  }
  await page
    .waitForSelector("#help.open", { hidden: true, timeout: 2000 })
    .catch(() => {});
  if (await helpShown()) {
    problems.push("aide non refermée par son bouton");
    return problems;
  }
  // Le jeu reprend : animation, minuterie et horloge avancent de nouveau
  const resumed = await page
    .waitForFunction(
      (frames, ticks, clock) => {
        const probe = (window as any).__probe;
        return (
          probe.frames > frames &&
          probe.ticks > ticks &&
          performance.now() > clock
        );
      },
      { timeout: 3000 },
      during.frames,
      during.ticks,
      during.clock,
    )
    .then(() => true)
    .catch(() => false);
  if (!resumed) problems.push("le jeu ne reprend pas après l'aide");
  // Le temps passé dans l'aide ne compte pas pour le jeu : depuis le dernier
  // relevé fait pendant l'aide, son horloge n'a pas avancé plus que l'heure
  // réelle. (Une limite en millisecondes échouait dès que la machine était chargée.)
  const after = await sample();
  if (after.clock - during.clock > after.real - during.real + 20) {
    problems.push("l'horloge du jeu a compté le temps passé dans l'aide");
  }
  return problems;
}

// Vérifications propres à un jeu : chacune retourne la liste de ses problèmes
const SCENARIOS: Record<string, (page: Page) => Promise<string[]>> = {
  "falling-cube": async (page) => {
    const problems: string[] = [];
    const lost = await eventsAfter(page, "gameOver()");
    if (lost.includes("GAME_COMPLETED")) {
      problems.push("perdre signale une victoire");
    }
    // Deux vagues de 15 étoiles : au barème de l'application, chaque étoile est
    // payée et chaque vague terminée aussi. Les points ne s'arrêtent jamais.
    const waves = await eventsAfter(
      page,
      "restart(); for (let i = 0; i < 2 * STARS_PER_WAVE; i++) catchStar();",
    );
    let run = newRun();
    let paid = 0;
    for (const event of waves) {
      const scored = scoreEvent(
        run,
        parseGameMessage({ type: "GAME_EVENT", event })!,
      );
      run = scored.run;
      paid += scored.points;
    }
    const expected =
      2 * (15 * EVENT_POINTS.ACTION_PERFORMED + EVENT_POINTS.GAME_COMPLETED);
    if (paid !== expected) {
      problems.push(`deux vagues paient ${paid} points au lieu de ${expected}`);
    }
    // Le score affiché est celui que l'application crédite, rien d'autre
    await page.evaluate("restart()");
    await page.evaluate(
      (message) => window.postMessage(message, location.origin),
      gamePoints(12),
    );
    await sleep(100);
    const shown = await page.evaluate(
      () => document.getElementById("score")!.textContent,
    );
    if (shown !== "⭐ 12") {
      problems.push(`score affiché « ${shown} » après 12 points crédités`);
    }
    // Le record suit le score pendant la partie, et il est enregistré aussitôt
    const record = await page.evaluate(() => ({
      shown: document.getElementById("highScore")!.textContent,
      saved: (window as any).GameKit.storage.get("bestPoints", 0) as number,
    }));
    if (record.shown !== "Record : 12" || record.saved !== 12) {
      problems.push(
        `record « ${record.shown} », enregistré ${record.saved}, après 12 points`,
      );
    }
    // La vitesse suit le temps écoulé, pas le nombre d'images : 50 ms font
    // 3 pas de jeu, et une longue attente n'en rattrape que 5
    const steps = (await page.evaluate(`
      restart();
      (() => {
        const start = frameCount;
        advance(lastTime + 50);
        const short = frameCount - start;
        advance(lastTime + 3000);
        return [short, frameCount - start - short];
      })()
    `)) as [number, number];
    if (steps[0] !== 3 || steps[1] !== 5) {
      problems.push(
        `pas de jeu : ${steps[0]} en 50 ms, ${steps[1]} après une attente`,
      );
    }
    problems.push(...(await fitsSmallWindow(page)));
    return problems;
  },

  // Serpent : il attend le premier geste pour partir, et rejouer après une
  // défaite ouvre une nouvelle manche
  serpent: async (page) => {
    const problems: string[] = [];
    const restarted = await eventsAfter(page, "restartGame()");
    if (!restarted.includes("GAME_STARTED")) {
      problems.push("nouvelle manche non signalée en rejouant");
    }
    const head = () => page.evaluate("snake[0].x + ',' + snake[0].y");
    const drawn = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>("#gameCanvas")!;
      const { data } = canvas
        .getContext("2d")!
        .getImageData(0, 0, canvas.width, canvas.height);
      return data.some((value) => value > 0);
    });
    if (!drawn) problems.push("plateau vide en attendant le premier geste");
    const initial = await head();
    await sleep(600);
    if ((await head()) !== initial) {
      problems.push("le serpent part avant le premier geste");
    }
    await page.keyboard.press("ArrowRight");
    await sleep(600);
    if ((await head()) === initial) {
      problems.push("le serpent ne part pas au premier geste");
    }
    return problems;
  },
  // Simon : rejouer après une défaite ouvre une nouvelle manche
  simon: async (page) =>
    (await eventsAfter(page, "restartGame()")).includes("GAME_STARTED")
      ? []
      : ["nouvelle manche non signalée en rejouant"],

  // Dessin par points : l'erreur sur un mauvais point s'efface
  "dessin-points": async (page) => {
    await page.evaluate("dotElements[dotElements.length - 1].click()");
    await sleep(700);
    const stuck = await page.evaluate(
      "dotElements[dotElements.length - 1].classList.contains('wrong')",
    );
    return stuck ? ["le point reste marqué en erreur"] : [];
  },

  // Morpion : la cinquième victoire affiche le bilan, « Recommencer » remet à zéro
  morpion: async (page) => {
    const problems: string[] = [];
    await page.evaluate("playerScore = 4; onPlayerWin([0, 1, 2]);");
    await sleep(1500);
    const shown = await page.evaluate(
      "getComputedStyle(document.getElementById('resultOverlay')).display !== 'none'",
    );
    if (!shown) problems.push("bilan non affiché à la cinquième victoire");
    const restarted = await eventsAfter(page, "resetAll()");
    const reset = await page.evaluate(
      "playerScore === 0 && getComputedStyle(document.getElementById('resultOverlay')).display === 'none'",
    );
    if (!reset) problems.push("« Recommencer » ne remet pas les scores à zéro");
    if (!restarted.includes("GAME_STARTED")) {
      problems.push("nouvelle manche non signalée");
    }
    return problems;
  },

  // Attrape-mots : le mot à former est affiché
  "attrape-mots": async (page) => {
    const shown = await page.evaluate(
      `Array.from(document.querySelectorAll(".letter-slot"))
        .map((slot) => slot.textContent)
        .join("") === currentWord.toUpperCase() && currentWord.length > 0`,
    );
    return shown ? [] : ["mot à former non affiché"];
  },

  // Intrus : « Rejouer » réaffiche la grille
  intrus: async (page) => {
    await page.evaluate("endGame(); restartGame();");
    const visible = await page.evaluate(() => {
      const area = document.getElementById("gameArea")!;
      return (
        getComputedStyle(area).display !== "none" &&
        area.querySelectorAll(".emoji-card").length > 0
      );
    });
    return visible ? [] : ["grille invisible après « Rejouer »"];
  },

  // Koala : chaque mot est un niveau, et le cinquième termine une manche
  "koala-biquette": async (page) => {
    const events = await eventsAfter(
      page,
      "for (let i = 0; i < 5; i++) celebrateWin();",
    );
    const levels = count(events, "LEVEL_COMPLETED");
    const completed = count(events, "GAME_COMPLETED");
    const problems =
      levels === 5 && completed === 1
        ? []
        : [`5 mots → ${levels} niveaux et ${completed} fin de manche`];
    problems.push(...(await fitsSmallWindow(page)));
    return problems;
  },

  // Quiz, suites, tri : niveau et victoire ne sont signalés qu'avec au moins
  // la moitié de bonnes réponses
  "quiz-animaux": (page) =>
    passOrFail(
      page,
      "correctCount = 0; showResults();",
      "correctCount = 8; showResults();",
      "GAME_COMPLETED",
    ),
  "suite-logique": (page) =>
    passOrFail(
      page,
      "totalCorrect = 0; totalQuestions = 24; endGame();",
      "totalCorrect = 20; totalQuestions = 24; endGame();",
      "GAME_COMPLETED",
    ),
  "tri-selectif": (page) =>
    passOrFail(
      page,
      "correctCount = 0; onLevelComplete();",
      "correctCount = currentObjects.length; onLevelComplete();",
      "LEVEL_COMPLETED",
    ),
};

const flags = process.argv.slice(2).filter((arg) => arg.startsWith("--"));
const ALL_MODES: { name: string; flag: string; device: Device | null }[] = [
  { name: "bureau", flag: "--desktop", device: null },
  { name: "tablette", flag: "--tablet", device: TABLET },
  { name: "portrait", flag: "--portrait", device: TABLET_PORTRAIT },
];
const chosen = ALL_MODES.filter((mode) => flags.includes(mode.flag));
const modes = flags.includes("--all")
  ? ALL_MODES
  : chosen.length > 0
    ? chosen
    : [ALL_MODES[0]!];
const requested = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const ids = requested.length > 0 ? requested : games.map((game) => game.id);

// Les pages sont gardées d'un jeu à l'autre : en ouvrir une coûte plus cher que
// tout le reste de la vérification. Chacune a son contexte, donc son stockage.
const idlePages = new Map<Device | null, Page[]>();

async function openPage(
  browser: Browser,
  device: Device | null,
): Promise<Page> {
  const idle = idlePages.get(device)?.pop();
  if (idle) return idle;
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  if (device) {
    await page.emulate(device);
  } else {
    await page.setViewport({ width: 1280, height: 720 });
  }
  // Ouvert seul, le jeu est sa propre fenêtre parente : ses messages lui reviennent
  await page.evaluateOnNewDocument(() => {
    const events: string[] = [];
    let audioContexts = 0;
    const NativeAudioContext = window.AudioContext;
    window.AudioContext = class extends NativeAudioContext {
      constructor(options?: AudioContextOptions) {
        super(options);
        audioContexts++;
      }
    };
    Object.assign(window, {
      __gameEvents: events,
      __audioContexts: () => audioContexts,
    });
    window.addEventListener("message", (event) => {
      if (event.data?.type === "GAME_EVENT") events.push(event.data.event);
    });
  });
  return page;
}

// Rendre la page pour le jeu suivant, sans rien garder de celui-ci
async function closePage(
  page: Page,
  device: Device | null,
  base: string,
): Promise<void> {
  await page.evaluate(() => localStorage.clear());
  if (!device) await page.setViewport({ width: 1280, height: 720 });
  // Une page en attente ne doit pas continuer à faire tourner le dernier jeu.
  // Elle reste sur le même site : en changer ferait relancer son processus.
  await page.goto(`${base}/manifest.json`);
  idlePages.set(device, [...(idlePages.get(device) ?? []), page]);
}

async function checkGame(
  browser: Browser,
  base: string,
  id: string,
  device: Device | null,
): Promise<string[]> {
  const problems: string[] = [];
  // CHECK_PROFILE=1 : où passe le temps de la vérification, étape par étape
  const phases: string[] = [];
  let phaseStart = Date.now();
  const mark = (label: string) => {
    phases.push(`${label} ${Date.now() - phaseStart}`);
    phaseStart = Date.now();
  };
  const page = await openPage(browser, device);
  const onError = (error: unknown) => {
    problems.push(`erreur JavaScript : ${error}`);
  };
  page.on("pageerror", onError);
  mark("page");

  await page.goto(`${base}/games/${id}.html`, { waitUntil: "load" });
  await page.mouse.move(400, 300);
  await page.mouse.move(600, 400);
  // Le jeu démarre seul : sur la tablette, un premier appui comme le ferait un doigt
  if (device) await page.touchscreen.tap(400, 300);
  // Attendre ce qu'on vérifie (début de manche signalé, polices en place)
  // plutôt qu'un délai fixe : la plupart des jeux y sont en quelques millisecondes
  await page
    .waitForFunction(
      () => (window as any).__gameEvents.includes("GAME_STARTED"),
      { timeout: 3000 },
    )
    .catch(() => {});
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await sleep(200);
  mark("ouverture");

  if (device) {
    // Sur la tablette, aucun bouton visible ne doit sortir de l'écran
    const clipped = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>("button, [onclick]"))
        .filter((element) => {
          const style = getComputedStyle(element);
          return (
            element.getClientRects().length > 0 &&
            style.visibility !== "hidden" &&
            Number(style.opacity) > 0.05
          );
        })
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          return (
            rect.left < -2 ||
            rect.top < -2 ||
            rect.right > window.innerWidth + 2 ||
            rect.bottom > window.innerHeight + 2
          );
        })
        .map(
          (element) =>
            element.id || element.className || element.innerText.slice(0, 20),
        ),
    );
    if (clipped.length > 0) {
      problems.push(
        `boutons hors de l'écran : ${[...new Set(clipped)].join(", ")}`,
      );
    }
  }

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

  problems.push(...(await checkHelp(page, device !== null)));
  mark("aide");

  // Les confettis du kit se dessinent, que le jeu déclare un canvas ou non
  const confettiPixels = await page.evaluate(async () => {
    (window as any).GameKit.confetti();
    await new Promise((resolve) => setTimeout(resolve, 200));
    const canvas =
      document.querySelector<HTMLCanvasElement>("#confettiCanvas") ??
      Array.from(document.querySelectorAll("canvas")).at(-1)!;
    const { data } = canvas
      .getContext("2d")!
      .getImageData(0, 0, canvas.width, canvas.height);
    let painted = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i]! > 0) painted++;
    return painted;
  });
  if (confettiPixels === 0) problems.push("confettis non dessinés");

  // La sortie audio du kit se coupe et se rétablit avec le réglage de l'application
  const audio = await page.evaluate(() => {
    const { audio } = (window as any).GameKit;
    const setMuted = (muted: boolean) => {
      localStorage.setItem("game-lena-sound-muted", String(muted));
      window.dispatchEvent(
        new StorageEvent("storage", { key: "game-lena-sound-muted" }),
      );
      return audio.output.gain.value as number;
    };
    return {
      initial: audio.output.gain.value as number,
      muted: setMuted(true),
      restored: setMuted(false),
      contexts: (window as any).__audioContexts() as number,
    };
  });
  if (audio.initial !== 1 || audio.muted !== 0 || audio.restored !== 1) {
    problems.push(
      `sortie audio ${audio.initial} → ${audio.muted} → ${audio.restored}`,
    );
  }
  if (audio.contexts > 1) problems.push(`${audio.contexts} contextes audio`);

  // Les sauvegardes du kit sont rangées par jeu et par joueur
  const saved = await page.evaluate(() => {
    const { storage } = (window as any).GameKit;
    storage.set("essai", { n: 7 });
    const key = Object.keys(localStorage).find((k) => k.endsWith(":essai"));
    const value = storage.get("essai", null);
    if (key) localStorage.removeItem(key);
    return { key, value: value?.n, missing: storage.get("absent", "défaut") };
  });
  if (saved.key !== `game-lena-game:${id}:invite:essai`) {
    problems.push(`clé de sauvegarde ${saved.key}`);
  }
  if (saved.value !== 7 || saved.missing !== "défaut") {
    problems.push("sauvegarde non relue");
  }

  mark("kit");
  // Les scénarios pilotent le jeu par son code : ils ne dépendent pas de l'écran
  const scenario = device ? undefined : SCENARIOS[id];
  if (scenario) problems.push(...(await scenario(page)));
  mark("scénario");

  page.off("pageerror", onError);
  await closePage(page, device, base);
  mark("fermeture");
  if (process.env.CHECK_PROFILE) {
    console.log(`⏱  ${id} : ${phases.join(" · ")} ms`);
  }
  return problems;
}

// Trois à la fois : mesuré sur 8 cœurs, c'est le plus rapide (47 s pour les 66
// vérifications, contre 82 s une par une et 63 s à six, où Chrome sature)
const JOBS = Number(process.env.CHECK_JOBS) || 3;
const started = Date.now();
const server = await startServer(PORT);
const browser = await launchBrowser();
let failures = 0;
try {
  const checks = modes.flatMap((mode) => ids.map((id) => ({ mode, id })));
  const results = await runPool(
    checks.map(
      ({ mode, id }) =>
        () =>
          checkGame(browser, server.base, id, mode.device).catch((error) => [
            `vérification interrompue : ${error}`,
          ]),
    ),
    JOBS,
  );
  checks.forEach(({ mode, id }, index) => {
    const problems = results[index]!;
    if (problems.length > 0) failures++;
    const label = modes.length > 1 ? `${id} (${mode.name})` : id;
    console.log(
      problems.length === 0
        ? `✅ ${label}`
        : `❌ ${label} : ${problems.join(" ; ")}`,
    );
  });
} finally {
  await browser.close();
  server.stop();
}

const seconds = ((Date.now() - started) / 1000).toFixed(1);
const total = ids.length * modes.length;
console.log(
  failures === 0
    ? `\n✅ ${total} vérifications de jeux en ${seconds} s`
    : `\n❌ ${failures} en échec sur ${total}, en ${seconds} s`,
);
process.exit(failures === 0 ? 0 : 1);
