#!/usr/bin/env bun
// Les étoiles, jeu par jeu : un pilote joue une manche parfaite (en
// temps accéléré), ses événements sont payés par le vrai barème, et l'on vérifie
// que
//   - tout ce que le jeu signale est payé (aucun garde-fou atteint) ;
//   - la manche se termine par une victoire payée ;
//   - elle rapporte ce qui est prévu pour ce jeu (scripts/perfect-runs.ts) ;
//   - si le jeu affiche des étoiles (un élément [data-kit="stars"], ou celui
//     que désigne `score`), ce sont celles de l'application ;
//   - « Rejouer » ouvre une nouvelle manche : l'application repart de zéro ;
//   - la même manche jouée autrement (`poor`) rapporte ce qui est prévu : rien,
//     une partie seulement, ou autant quand le jeu laisse essayer jusqu'à réussir.
//
//   bun run check-stars [ids de jeux...]
//
// Un id absent du catalogue est refusé, comme une manche parfaite mal écrite
// dans scripts/perfect-runs.ts. CHECK_JOBS : jeux joués à la fois ;
// CHECK_SPEED : accélération du temps ; CHECK_PROFILE=1 : où passe le temps.
import type { Browser, Page } from "puppeteer-core";
import { games } from "../shared/catalog";
import {
  EVENT_STARS,
  gameStars,
  newRun,
  parseGameMessage,
  scoreEvent,
} from "../shared/protocol";
import type { GameEventName } from "../shared/protocol";
import {
  launchBrowser,
  openIsolatedPage,
  runPool,
  sleep,
  startServer,
} from "./lib/browser";
import { PROFILE, portFor, requestedGameIds } from "./lib/options";
import { perfectRunProblems } from "./lib/perfect-runs-check";
import { PERFECT_RUNS } from "./perfect-runs";
import type { Driver } from "./perfect-runs";

const PORT = portFor("check-stars");
// Le temps du jeu passe tant de fois plus vite que le temps réel
const SPEED = Number(process.env.CHECK_SPEED) || 20;
const JOBS = Number(process.env.CHECK_JOBS) || 3;

interface Paid {
  event: GameEventName;
  stars: number;
}

// Ce que l'application ferait d'un jeu : payer ses événements au barème
interface Bank {
  run: ReturnType<typeof newRun>;
  paid: Paid[];
}

async function openPage(browser: Browser, bank: () => Bank): Promise<Page> {
  const page = await openIsolatedPage(browser);

  await page.exposeFunction("__appScore", (raw: unknown) => {
    const message = parseGameMessage(raw);
    if (!message) return 0;
    const scored = scoreEvent(bank().run, message);
    bank().run = scored.run;
    bank().paid.push({ event: message.event, stars: scored.stars });
    return scored.stars;
  });

  await page.evaluateOnNewDocument(
    (speed: number, starsType: string) => {
      // --- Temps accéléré : installé avant le kit, qui s'appuie dessus ---
      const realSetTimeout = window.setTimeout.bind(window);
      const realSetInterval = window.setInterval.bind(window);
      const realNow = performance.now.bind(performance);
      const realDateNow = Date.now.bind(Date);
      const startNow = realNow();
      const startDate = realDateNow();
      window.setTimeout = ((
        handler: TimerHandler,
        delay?: number,
        ...args: unknown[]
      ) =>
        realSetTimeout(
          handler,
          (Number(delay) || 0) / speed,
          ...args,
        )) as typeof window.setTimeout;
      window.setInterval = ((
        handler: TimerHandler,
        delay?: number,
        ...args: unknown[]
      ) =>
        realSetInterval(
          handler,
          Math.max(1, (Number(delay) || 0) / speed),
          ...args,
        )) as typeof window.setInterval;
      performance.now = () => startNow + (realNow() - startNow) * speed;
      Date.now = () =>
        Math.round(startDate + (realDateNow() - startDate) * speed);
      // Une image toutes les 4 ms : un jeu animé avance aussi vite que possible
      const frames = new Map<number, number>();
      let frameId = 0;
      window.requestAnimationFrame = (callback) => {
        const id = ++frameId;
        frames.set(
          id,
          realSetTimeout(() => {
            frames.delete(id);
            callback(performance.now());
          }, 4),
        );
        return id;
      };
      window.cancelAnimationFrame = (id) => {
        clearTimeout(frames.get(id));
        frames.delete(id);
      };
      // Les animations CSS ne font pas attendre non plus
      document.addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style");
        style.textContent =
          "*,*::before,*::after{animation-duration:1ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:1ms!important;transition-delay:0s!important}";
        document.head.appendChild(style);
      });

      // --- L'application : chaque événement est payé au barème, et le jeu en est informé ---
      window.addEventListener("message", (event) => {
        if (event.data?.type !== "GAME_EVENT") return;
        (window as any).__appScore(event.data).then((stars: number) => {
          if (stars > 0) {
            window.postMessage({ type: starsType, stars }, location.origin);
          }
        });
      });

      // --- De quoi écrire un pilote ---
      const wait = (ms: number) =>
        new Promise<void>((resolve) => window.setTimeout(resolve, ms));
      const until = async (
        test: () => unknown,
        what: string,
        timeout = 60000,
      ) => {
        const started = performance.now();
        while (!test()) {
          if (performance.now() - started > timeout) {
            throw new Error("attendu en vain : " + what);
          }
          await wait(40);
        }
      };
      // Le bilan que le kit montre en fin de niveau ou de partie
      const result = async (what = "bilan") => {
        const shown = () => document.querySelector("#kit-result.open");
        await until(shown, what);
        return shown();
      };
      (window as any).__play = { wait, until, result };
    },
    SPEED,
    gameStars(0).type,
  );
  return page;
}

// Un pilote part dans la page du jeu par son texte : il y retrouve les
// variables du jeu, et reçoit les outils posés à l'ouverture de la page
const inPage = (driver: Driver) => `(${driver.toString()})(window.__play)`;

interface Result {
  id: string;
  problems: string[];
  counts: Partial<Record<GameEventName, number>>;
  stars: number;
  shown?: string;
  // Le jeu a un bouton « Rejouer » en fin de manche, et il a été essayé
  replayed: boolean;
  seconds: number;
}

async function checkStars(
  page: Page,
  base: string,
  id: string,
  bank: Bank,
): Promise<Result> {
  const started = Date.now();
  const problems: string[] = [];
  const perfect = PERFECT_RUNS[id]!;
  // CHECK_PROFILE=1 : où passe le temps de la vérification, étape par étape
  const phases: string[] = [];
  let phaseStart = Date.now();
  const mark = (label: string) => {
    phases.push(`${label} ${Date.now() - phaseStart}`);
    phaseStart = Date.now();
  };
  const onError = (error: unknown) => {
    problems.push(`erreur JavaScript : ${error}`);
  };
  page.on("pageerror", onError);

  await page.goto(`${base}/games/${id}.html`, { waitUntil: "load" });
  try {
    await Promise.race([
      page.evaluate(inPage(perfect.play)),
      sleep(60000).then(() => {
        throw new Error("manche non terminée en 60 s");
      }),
    ]);
  } catch (error) {
    problems.push(`pilote interrompu : ${String(error).split("\n")[0]}`);
  }
  // Les derniers événements finissent d'être payés
  await sleep(200);
  mark("manche parfaite");

  const paid = bank.paid;
  const counts: Partial<Record<GameEventName, number>> = {};
  for (const { event } of paid) counts[event] = (counts[event] ?? 0) + 1;
  const stars = paid.reduce((sum, entry) => sum + entry.stars, 0);

  // Tout ce que le jeu signale est payé
  const unpaid = paid.filter(
    (entry) => entry.event !== "GAME_STARTED" && entry.stars === 0,
  );
  if (unpaid.length > 0) {
    const names = [...new Set(unpaid.map((entry) => entry.event))].join(", ");
    problems.push(
      `${unpaid.length} événement(s) signalé(s) mais non payé(s) : ${names}`,
    );
  }
  // La manche se termine par une victoire payée
  if (
    !paid.some((entry) => entry.event === "GAME_COMPLETED" && entry.stars > 0)
  ) {
    problems.push("la manche ne se termine pas par une victoire payée");
  }
  // Elle fait gagner ce qui est prévu pour ce jeu : tant de réussites, tant de niveaux
  const [min, max] = Array.isArray(perfect.successes)
    ? perfect.successes
    : [perfect.successes, perfect.successes];
  const successes = counts.ACTION_PERFORMED ?? 0;
  const levels = counts.LEVEL_COMPLETED ?? 0;
  if (successes < min || successes > max) {
    problems.push(
      `${successes} réussites dans la manche, ${min === max ? min : `${min} à ${max}`} attendues`,
    );
  }
  if (levels !== perfect.levels) {
    problems.push(
      `${levels} niveaux dans la manche, ${perfect.levels} attendus`,
    );
  }
  // Si le jeu affiche des étoiles, ce sont celles de l'application : dans
  // la barre du kit dès qu'il en a une, et là où `score` le dit
  let shown: string | undefined;
  const kitStars = '[data-kit="stars"]';
  const scoreSelectors = [
    ...new Set([
      ...(perfect.score ? [perfect.score] : []),
      ...((await page.$(kitStars)) ? [kitStars] : []),
    ]),
  ];
  for (const selector of scoreSelectors) {
    // Le dernier crédit met un instant à revenir au jeu : on attend qu'il
    // s'affiche plutôt qu'un délai fixe, trop court sur une machine chargée
    let number = NaN;
    for (let attempt = 0; attempt < 60 && number !== stars; attempt++) {
      if (attempt > 0) await sleep(50);
      shown = await page.evaluate(
        (selector) =>
          document.querySelector(selector)?.textContent ?? "(absent)",
        selector,
      );
      number = Number(shown.replace(/[^\d]/g, ""));
    }
    if (number !== stars) {
      problems.push(
        `le jeu affiche « ${shown?.trim()} » (${selector}) pour ${stars} étoiles créditées`,
      );
    }
  }
  mark("score affiché");

  // Rejouer ouvre une nouvelle manche : après le bouton de fin de partie, s'il
  // y en a un, l'application n'a plus rien en compte (sinon un niveau déjà
  // payé ne le serait plus en le rejouant). On prend le bouton qu'un doigt
  // atteindrait, pas un bouton resté dessous (« manche suivante » du morpion,
  // par exemple).
  const tryReplay = async (
    labels: string,
    midRun = false,
  ): Promise<boolean> => {
    // Une manche entamée (une étoile vient d'y être payée) : seul un début de
    // manche signalé par le jeu remet alors l'application à zéro
    if (midRun) {
      await page.evaluate(() => (window as any).GameKit.star("Manche entamée"));
      await sleep(50);
    }
    const before = bank.paid.length;
    const pressed = await page.evaluate((labels) => {
      const button = Array.from(document.querySelectorAll("button")).find(
        (candidate) => {
          if (!new RegExp(labels, "i").test(candidate.innerText)) return false;
          const rect = candidate.getBoundingClientRect();
          if (rect.width === 0) return false;
          const top = document.elementFromPoint(
            rect.left + rect.width / 2,
            rect.top + rect.height / 2,
          );
          return top !== null && candidate.contains(top);
        },
      );
      button?.click();
      return Boolean(button);
    }, labels);
    if (!pressed) return false;
    // Un jeu peut attendre le premier geste pour repartir : on le fait
    await page.mouse.move(640, 360);
    await page.mouse.move(660, 380);
    await sleep(300);
    // Une manche entamée ne repart de zéro que si le jeu signale un début de
    // manche. On cherche ce signal plutôt que l'état d'arrivée : sur une
    // machine chargée, le jeu relancé a pu gagner une étoile entre-temps.
    const startedAgain = bank.paid
      .slice(before)
      .some((entry) => entry.event === "GAME_STARTED");
    const untouched = JSON.stringify(bank.run) === JSON.stringify(newRun());
    if (!startedAgain && !untouched) {
      problems.push("« Rejouer » n'ouvre pas de nouvelle manche");
    }
    return true;
  };
  let replayed = await tryReplay("rejouer|recommencer", true);
  mark("rejouer");

  // Jouée autrement (mauvaises réponses, essais au hasard), la manche rapporte
  // ce que dit `poor` : rien, une partie seulement, ou autant qu'une manche
  // parfaite quand le jeu laisse essayer jusqu'à réussir
  if (perfect.poor) {
    const from = bank.paid.length;
    bank.run = newRun();
    await page.goto(`${base}/games/${id}.html`, { waitUntil: "load" });
    try {
      await Promise.race([
        page.evaluate(inPage(perfect.poor.play)),
        sleep(60000).then(() => {
          throw new Error("manche non terminée en 60 s");
        }),
      ]);
    } catch (error) {
      problems.push(
        `mauvais joueur interrompu : ${String(error).split("\n")[0]}`,
      );
    }
    await sleep(200);
    const earned = bank.paid
      .slice(from)
      .reduce((sum, entry) => sum + entry.stars, 0);
    const expected =
      (perfect.poor.successes ?? 0) * EVENT_STARS.ACTION_PERFORMED +
      (perfect.poor.levels ?? 0) * EVENT_STARS.LEVEL_COMPLETED +
      (perfect.poor.win ? EVENT_STARS.GAME_COMPLETED : 0);
    if (earned !== expected) {
      const events = [
        ...new Set(
          bank.paid
            .slice(from)
            .filter((entry) => entry.stars > 0)
            .map((entry) => entry.event),
        ),
      ].join(", ");
      problems.push(
        `jouée autrement, la manche rapporte ${earned} étoiles (${events}) au lieu de ${expected}`,
      );
    }
  }

  // Après une défaite aussi, « Rejouer » ouvre une nouvelle manche (un jeu
  // sans fin n'a d'ailleurs ce bouton qu'à ce moment-là). « Recommencer » un
  // niveau raté, lui, continue la manche.
  if (perfect.poor && (await tryReplay("rejouer"))) replayed = true;
  mark("manche jouée autrement");

  page.off("pageerror", onError);
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${base}/manifest.json`);
  if (PROFILE) console.log(`⏱  ${id} : ${phases.join(" · ")} ms`);
  return {
    id,
    problems,
    counts,
    stars,
    shown,
    replayed,
    seconds: (Date.now() - started) / 1000,
  };
}

const requested = requestedGameIds(process.argv.slice(2));
const wanted = requested.length > 0 ? requested : games.map((game) => game.id);
const ids = wanted.filter((id) => PERFECT_RUNS[id]);
const missing = wanted.filter((id) => !PERFECT_RUNS[id]);

// Une manche parfaite mal écrite (clé inconnue, mauvais type, jeu absent du
// catalogue) est refusée avant de lancer quoi que ce soit
const invalid = perfectRunProblems(PERFECT_RUNS).filter(
  (problem) => !problem.startsWith("sans manche parfaite"),
);
if (invalid.length > 0) {
  console.error(
    `❌ scripts/perfect-runs.ts :\n${invalid.map((p) => "   " + p).join("\n")}`,
  );
  process.exit(1);
}

// Une page par vérification en cours : elle est gardée d'un jeu à l'autre (en
// ouvrir une coûte cher), avec la banque où l'application paie ses événements
interface Slot {
  page: Page;
  bank: Bank;
}
const idle: Slot[] = [];
async function takeSlot(browser: Browser): Promise<Slot> {
  const reused = idle.pop();
  if (reused) return reused;
  const slot: Slot = { page: undefined!, bank: { run: newRun(), paid: [] } };
  slot.page = await openPage(browser, () => slot.bank);
  return slot;
}

const started = Date.now();
const server = await startServer(PORT);
const browser = await launchBrowser();
let results: Result[];
try {
  results = await runPool(
    ids.map((id) => async () => {
      const slot = await takeSlot(browser);
      slot.bank = { run: newRun(), paid: [] };
      const result = await checkStars(
        slot.page,
        server.base,
        id,
        slot.bank,
      ).catch((error) => ({
        id,
        problems: [`vérification interrompue : ${error}`],
        counts: {},
        stars: 0,
        replayed: false,
        seconds: 0,
      }));
      idle.push(slot);
      return result;
    }),
    JOBS,
  );
} finally {
  await browser.close();
  server.stop();
}

const pad = (text: string | number, width: number) =>
  String(text).padEnd(width);
console.log(
  `${pad("", 2)} ${pad("jeu", 18)} ${pad("réussites", 10)} ${pad("niveaux", 8)} ${pad("étoiles", 8)} ${pad("rejouer", 8)} ${pad("s", 5)}`,
);
for (const result of results) {
  const { counts } = result;
  console.log(
    `${result.problems.length === 0 ? "✅" : "❌"} ${pad(result.id, 18)} ${pad(counts.ACTION_PERFORMED ?? 0, 10)} ${pad(counts.LEVEL_COMPLETED ?? 0, 8)} ${pad(result.stars, 8)} ${pad(result.replayed ? "oui" : "—", 8)} ${pad(result.seconds.toFixed(1), 5)}${result.problems.length ? "  " + result.problems.join(" ; ") : ""}`,
  );
}
const failures = results.filter((result) => result.problems.length > 0).length;
const seconds = ((Date.now() - started) / 1000).toFixed(1);
if (missing.length > 0) {
  console.log(`\n❌ sans manche parfaite : ${missing.join(", ")}`);
}
console.log(
  failures === 0 && missing.length === 0
    ? `\n✅ ${results.length} manches parfaites entièrement payées, en ${seconds} s`
    : `\n❌ ${failures} jeu(x) en échec, ${missing.length} sans pilote, en ${seconds} s`,
);
process.exit(failures === 0 && missing.length === 0 ? 0 : 1);
