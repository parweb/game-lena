// Conventions que tous les jeux respectent : ce que le kit fournit,
// un jeu ne le refait pas de son côté.
import { test, expect, describe } from "bun:test";
import { join } from "path";
import { games, gameFileName } from "../shared/catalog";
import { STORAGE_KEYS } from "../src/lib/storageKeys";
import {
  GAME_COMMANDS,
  MAX_STARS_PER_LEVEL,
  gameCommand,
  gameStars,
} from "../shared/protocol";

const gamesDir = join(import.meta.dir, "..", "games");

const sources = await Promise.all(
  games.map(async (game) => ({
    id: game.id,
    html: await Bun.file(join(gamesDir, gameFileName(game.id))).text(),
  })),
);

// Jeux dont le source contient le motif
function offenders(pattern: RegExp): string[] {
  return sources.filter(({ html }) => pattern.test(html)).map(({ id }) => id);
}

describe("conventions des jeux", () => {
  test("chaque jeu charge le kit", () => {
    const missing = sources
      .filter(
        ({ html }) => !html.includes('<script src="_kit/kit.js"></script>'),
      )
      .map(({ id }) => id);
    expect(missing).toEqual([]);
  });

  test("aucun jeu ne dépend d'un serveur extérieur", () => {
    expect(offenders(/https?:\/\/(?!www\.w3\.org)/)).toEqual([]);
  });

  test("chaque jeu parle à l'application par GameKit, sans détour", () => {
    // L'ancienne API à deux objets (GameAPI et GameKit) n'existe plus, et les
    // appels au kit sont toujours sûrs : ni enveloppe, ni garde
    expect(offenders(/\bGameAPI\b/)).toEqual([]);
    expect(offenders(/safeGameEvent|typeof GameKit|window\.GameKit/)).toEqual(
      [],
    );
  });

  test("chaque jeu se déclare au kit, qui tient la partie", () => {
    expect(
      sources
        .filter(({ html }) => html.split("GameKit.game({").length !== 2)
        .map(({ id }) => id),
    ).toEqual([]);
    // Aucun n'ouvre sa manche ni ne la ferme lui-même…
    expect(offenders(/GameKit\.(?:start|win)\b/)).toEqual([]);
    // … ni ne numérote ses paliers…
    expect(offenders(/GameKit\.levelDone\([^)]/)).toEqual([]);
    // … ni ne dit au bilan où l'on en est et ce que font ses boutons
    expect(offenders(/^\s*(?:level|of|next|replay):/m)).toEqual([]);
    expect(offenders(/^\s*retry: (?!false\b)/m)).toEqual([]);
  });

  test("aucun jeu ne recopie les confettis du kit", () => {
    // Ni fonction qui les lance, ni morceaux de papier dessinés en CSS : trois
    // jeux en avaient sous un autre nom (spawnConfetti, .confetti)
    expect(offenders(/function \w*confetti/i)).toEqual([]);
    expect(offenders(/^\s*\.confetti\b[^{};]*\{/m)).toEqual([]);
    // Ni canvas : celui des confettis est créé par le kit
    expect(offenders(/confettiCanvas/)).toEqual([]);
  });

  test("aucun jeu ne montre lui-même sa barre de score", () => {
    // Le jeu démarre à l'ouverture : la barre du gabarit est là d'emblée
    expect(offenders(/hud(?:El)?\.style\.display = "(?:flex|none)"/)).toEqual(
      [],
    );
  });

  test("aucun jeu ne chronomètre l'enfant", () => {
    // Un chronomètre sous les yeux d'un enfant de 3 à 6 ans, c'est une
    // pression : aucun jeu n'en affiche, ni ne compte les secondes
    expect(offenders(/GameKit\.timer\b|data-kit="time"/)).toEqual([]);
    expect(offenders(/[sS]econds\+\+/)).toEqual([]);
  });

  test("aucun jeu ne réécrit les petits outils du kit", () => {
    // GameKit.shuffle et GameKit.formatTime
    expect(offenders(/function (?:shuffle|formatTime)\(/)).toEqual([]);
    // Un tri au hasard n'est pas un mélange : il favorise certains ordres
    expect(
      offenders(/sort\(\s*\(\)\s*=>\s*(?:0\.5\s*-\s*)?Math\.random\(\)/),
    ).toEqual([]);
  });

  test("les jeux à écrans sont bâtis sur le gabarit", () => {
    // Trois jeux n'en sont pas : deux dessinés dans un canvas de taille fixe,
    // et le carnaval du trackpad, qui a sa propre scène
    const off = sources
      .filter(({ html }) => !html.includes('href="_kit/template.css"'))
      .map(({ id }) => id);
    expect(off.sort()).toEqual([
      "falling-cube",
      "koala-biquette",
      "trackpad-carnival",
    ]);
  });

  test("aucun jeu ne crée son contexte audio ni ne contourne la sortie du kit", () => {
    expect(offenders(/new \(?\s*(?:window\.)?(?:webkit)?AudioContext/)).toEqual(
      [],
    );
    expect(offenders(/\.destination\b/)).toEqual([]);
  });

  test("les sons d'un jeu sont ceux du kit, ou des notes du kit", () => {
    // GameKit.audio.success(), error(), level(), win(), et tone() ou notes()
    // pour ce qui n'est qu'au jeu. Seul le piano règle ses propres
    // oscillateurs : c'est son instrument
    expect(
      offenders(/createOscillator|GameKit\.audio\.(?:context|output)/),
    ).toEqual(["piano-animaux"]);
  });

  test("chaque jeu a son aide, que seul le kit ouvre", () => {
    const missing = sources
      .filter(({ html }) => html.split('<div id="help"').length !== 2)
      .map(({ id }) => id);
    expect(missing).toEqual([]);
    // Ni écran de démarrage, ni bouton qui lance la partie
    expect(
      offenders(/id="(?:startScreen|start-screen|titleScreen|startBtn)"/),
    ).toEqual([]);
    expect(offenders(/GameKit\.help\b/)).toEqual([]);
  });

  test("un jeu qui passe par le bilan du kit n'a plus de panneau de fin à lui", () => {
    // Un reste de l'ancien panneau (une garde au clavier, par exemple) ne
    // casse rien tant qu'on ne passe pas dessus : il est cherché ici
    const leftovers = sources
      .filter(({ html }) => /GameKit\.(?:levelEnd|gameEnd|result)\(/.test(html))
      .filter(({ html }) =>
        /levelOverlay|levelCompleteOverlay|resultOverlay|overlayButtons|overlayTitle|btn-next/.test(
          html,
        ),
      )
      .map(({ id }) => id);
    expect(leftovers).toEqual([]);
  });

  test("chaque jeu charge la feuille du kit", () => {
    // La remise à zéro, l'aide, la pause, le bilan et l'étoile gagnée
    const missing = sources
      .filter(({ html }) => !html.includes('href="_kit/kit.css"'))
      .map(({ id }) => id);
    expect(missing).toEqual([]);
  });

  test("la mauvaise réponse tremble comme dans le kit", () => {
    // kit-shake, dans la feuille du kit. Deux jeux gardent un tremblement à
    // eux, parce qu'il fait autre chose : un
    // tremblement qui penche (calcul mental, mots mélangés)
    expect(offenders(/@keyframes \w*(?:shake|Shake)\w*/).sort()).toEqual([
      "calcul-mental",
      "mots-melanges",
    ]);
  });

  test("la bonne réponse saute comme dans le kit, sauf cinq jeux", () => {
    // kit-pop, dans la feuille du kit. Cinq jeux gardent un saut à eux, qui
    // fait autre chose : un bouton large au saut discret (quiz), une lettre qui
    // éclate (attrape-mots), une poubelle qui s'illumine (tri sélectif), une
    // carte qui rebondit (calcul mental, suite logique).
    expect(
      offenders(
        /@keyframes (?:correctPop|correctPulse|bounce|bounce-correct)\b/,
      ).sort(),
    ).toEqual([
      "attrape-mots",
      "calcul-mental",
      "quiz-animaux",
      "suite-logique",
      "tri-selectif",
    ]);
  });

  test("une mauvaise réponse qui tremble ou rougit fait aussi son son d'erreur", () => {
    const silent = sources
      .filter(
        ({ html }) =>
          /classList\.add\([^)]*(?:wrong|flash-red)|"wrong-flash"/.test(html) &&
          !html.includes("GameKit.audio.error()"),
      )
      .map(({ id }) => id);
    expect(silent).toEqual([]);
  });

  test("chaque animation utilisée par un jeu est définie", async () => {
    // Une animation sans @keyframes ne signale rien : l'élément apparaît
    // simplement sans bouger. C'est arrivé en déplaçant des règles du gabarit.
    const kitCss: Record<string, string> = {};
    for (const file of ["kit.css", "template.css"]) {
      kitCss[file] = await Bun.file(join(gamesDir, "_kit", file)).text();
    }
    const NOT_A_NAME =
      /^(?:none|ease|ease-in|ease-out|ease-in-out|linear|infinite|forwards|backwards|both|alternate|alternate-reverse|normal|reverse|running|paused|step-start|step-end|inherit|initial|unset|important)$/;
    const missing: string[] = [];
    for (const { id, html } of sources) {
      let css = html + kitCss["kit.css"]!;
      if (html.includes('href="_kit/template.css"')) {
        css += kitCss["template.css"]!;
      }
      const defined = new Set(
        Array.from(css.matchAll(/@keyframes\s+([\w-]+)/g), (match) => match[1]),
      );
      // Déclarations CSS et affectations en JavaScript (style.animation = "...")
      const uses = Array.from(
        css.matchAll(/animation(?:-name)?\s*[:=]\s*["'`]?([^;"'`{}]+)/g),
        (match) => match[1]!,
      );
      for (const value of uses) {
        for (const part of value.split(",")) {
          const name = part
            .trim()
            .split(/\s+/)
            .find(
              (token) =>
                /^[a-zA-Z][\w-]*$/.test(token) &&
                !NOT_A_NAME.test(token) &&
                !/^(?:cubic-bezier|steps|var)/.test(token),
            );
          if (name && !defined.has(name)) missing.push(`${id} : ${name}`);
        }
      }
    }
    expect([...new Set(missing)]).toEqual([]);
  });

  test("chaque variante de bouton utilisée par un jeu a son style", async () => {
    // Un bouton « btn btn-replay » dont la règle .btn-replay a disparu garde
    // sa forme mais perd son fond : texte blanc sur rien. C'est arrivé en
    // retirant les styles d'un panneau qui partageait la règle.
    const template = await Bun.file(
      join(gamesDir, "_kit", "template.css"),
    ).text();
    const missing: string[] = [];
    for (const { id, html } of sources) {
      // Les classes posées dans le HTML (class="…") ou par le code (className = "…")
      const used = new Set(
        Array.from(html.matchAll(/class(?:Name\s*)?=\s*"([^"]*)"/g), (match) =>
          match[1]!.split(/\s+/),
        )
          .flat()
          .filter((name) => name.startsWith("btn-")),
      );
      for (const name of used) {
        const rule = new RegExp(`\\.${name}\\b[^{};]*\\{`);
        if (!rule.test(html) && !rule.test(template)) {
          missing.push(`${id} : .${name}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  test("aucun jeu n'a son propre bouton de son ou de plein écran", () => {
    expect(
      offenders(/requestFullscreen|exitFullscreen|fullscreenElement/),
    ).toEqual([]);
    expect(offenders(/id="(?:soundBtn|fullscreenBtn|muteBtn)"/)).toEqual([]);
    expect(offenders(/soundEnabled|soundOn\b|toggleSound/)).toEqual([]);
  });

  test("aucun jeu n'écrit lui-même dans localStorage", () => {
    expect(offenders(/\blocalStorage\b/)).toEqual([]);
  });
});

describe("barème dans les jeux", () => {
  const source = (id: string) => sources.find((game) => game.id === id)!.html;

  test("un jeu qui affiche des étoiles affiche celles de l'application", () => {
    // Une étoile dans la barre de score ou devant un nombre : c'est le compte
    // que tient le kit (un élément data-kit="stars" qu'il remplit, ou
    // GameKit.stars), jamais un compte que le jeu tiendrait de son côté
    const showsStars = sources.filter(
      ({ html }) =>
        /hud-icon">⭐/.test(html) ||
        /textContent\s*=\s*(?:"⭐ " \+|`⭐ \$\{)/.test(html),
    );
    expect(showsStars.length).toBeGreaterThan(5);
    expect(
      showsStars
        .filter(
          ({ html }) =>
            !html.includes('data-kit="stars"') &&
            !html.includes("GameKit.stars"),
        )
        .map(({ id }) => id),
    ).toEqual([]);
  });

  test("aucun jeu ne compte en « points »", () => {
    // Le mot n'a pas de sens à quatre ans et faisait croire à un second
    // compte : un jeu affiche des étoiles, ou rien
    expect(
      offenders(
        // « 12 pts », « 12 points », « Points : 12 », « Score final »
        /\+\s*["`] (?:pts|points)\b|["`>](?:Points|Score) ?:|>\d+ pts<|>Points<|Score final/,
      ),
    ).toEqual([]);
  });

  test("mémoire : retourner une carte ne rapporte rien, seule la paire trouvée compte", () => {
    expect(source("memoire").split("GameKit.star(").length).toBe(2);
    expect(source("memoire")).toContain('GameKit.star("Paire trouvée")');
  });

  test("aucun jeu ne donne une étoile pour une erreur", () => {
    expect(offenders(/GameKit\.star\("(?:erreur|mauvaise|fausse)/i)).toEqual(
      [],
    );
  });

  test("falling-cube : toutes les étoiles d'une vague sont payées", () => {
    // Au-delà du garde-fou, une étoile ne rapporterait rien : le score s'arrêterait
    const stars = Number(
      source("falling-cube").match(/const STARS_PER_WAVE = (\d+);/)?.[1],
    );
    expect(stars).toBeGreaterThan(0);
    expect(stars).toBeLessThanOrEqual(MAX_STARS_PER_LEVEL);
  });

  test("serpent : un fruit mangé est signalé une fois, pas deux", () => {
    expect(source("serpent").split("GameKit.star(").length).toBe(2);
  });
});

describe("kit", () => {
  test("partage les clés de stockage de l'application", async () => {
    const kit = await Bun.file(join(gamesDir, "_kit", "kit.js")).text();
    expect(kit).toContain(`"${STORAGE_KEYS.soundMuted}"`);
    expect(kit).toContain(`"${STORAGE_KEYS.selectedUserId}"`);
    expect(kit).toContain(`"${STORAGE_KEYS.gameDataPrefix}"`);
  });

  test("répond aux demandes de l'application", async () => {
    const kit = await Bun.file(join(gamesDir, "_kit", "kit.js")).text();
    expect(kit).toContain(`"${gameCommand("SHOW_HELP").type}"`);
    for (const command of GAME_COMMANDS) {
      expect(kit).toContain(`"${command}"`);
    }
  });

  test("reçoit les étoiles créditées par l'application", async () => {
    const kit = await Bun.file(join(gamesDir, "_kit", "kit.js")).text();
    expect(kit).toContain(`"${gameStars(0).type}"`);
  });
});

describe("pour des enfants de 3 à 6 ans", () => {
  const titleOf = (id: string) => games.find((game) => game.id === id)!.title;

  test("le titre d'un jeu est le même partout", () => {
    // Le catalogue, l'onglet (<title>) et l'aide (<h1>) disent le même nom
    const differing = sources
      .filter(({ id, html }) => {
        const title = html.match(/<title>([^<]*)<\/title>/)?.[1]?.trim();
        const help = html.match(
          /<div id="help">[\s\S]*?<h1>([^<]*)<\/h1>/,
        )?.[1];
        return title !== titleOf(id) || help?.trim() !== titleOf(id);
      })
      .map(({ id }) => id);
    expect(differing).toEqual([]);
  });

  test("le bilan ne note pas l'enfant et ne compte pas ses erreurs", () => {
    // Finir est toujours fêté : pas d'étoiles vides au bilan, pas de
    // compteur d'erreurs, ni dans la barre de score ni au bilan
    expect(offenders(/^\s*rating:/m)).toEqual([]);
    expect(offenders(/"Erreurs|hud-icon">❌/)).toEqual([]);
  });

  test("se tromper ne fait pas perdre le niveau", () => {
    // Un niveau fini est payé ; rien ne presse l'enfant
    expect(offenders(/^\s*(?:unpaid|lost):/m)).toEqual([]);
    expect(offenders(/Trop lent|Temps écoulé|Perdu !|Oh non/)).toEqual([]);
  });

  test("une réussite s'entend", () => {
    // Chaque jeu qui donne une étoile joue un son quand l'enfant réussit :
    // celui du kit, ou des notes du kit
    const silent = sources
      .filter(({ html }) => html.includes("GameKit.star("))
      .filter(
        ({ html }) => !/GameKit\.audio\.(?:success|tone|notes)\(/.test(html),
      )
      .map(({ id }) => id);
    expect(silent).toEqual([]);
  });

  test("la barre de score d'un jeu du gabarit montre les étoiles du kit", () => {
    const missing = sources
      .filter(({ html }) => html.includes('href="_kit/template.css"'))
      .filter(
        ({ html }) =>
          !/hud-icon">⭐<\/span>\s*<span data-kit="stars"/.test(html),
      )
      .map(({ id }) => id);
    expect(missing).toEqual([]);
  });

  test("l'aide parle au doigt, sans faute de ponctuation, et garde ⭐ aux étoiles", () => {
    const helps = sources.map(({ id, html }) => ({
      id,
      text: (
        html.match(/<div id="help">([\s\S]*?)<\/div>\s*<\/div>/)?.[1] ?? ""
      ).replace(/<[^>]+>|&#?\w+;/g, " "),
    }));
    // On touche l'écran : « Clique » ne parle pas à un enfant sur tablette
    expect(offenders(/\b[Cc]lique[sz]?\b/)).toEqual([]);
    // Une espace avant ! ? ; (« Jouer ! », pas « Jouer! »)
    expect(
      helps
        .filter(({ text }) => /[\p{L}\p{N})»][!?;]/u.test(text))
        .map(({ id }) => id),
    ).toEqual([]);
    // ⭐ est le compte d'étoiles : pas une puce de règle
    expect(
      helps.filter(({ text }) => text.includes("⭐")).map(({ id }) => id),
    ).toEqual([]);
    // L'illustration de l'aide est celle du kit
    expect(offenders(/help-demo/)).toEqual([]);
  });

  test("les gestes sont ceux du pointeur, et la page se zoome", () => {
    // pointer* couvre la souris et le doigt ; touch* en double un geste
    expect(offenders(/addEventListener\(\s*["']touch/)).toEqual([]);
    expect(offenders(/user-scalable/)).toEqual([]);
  });
});
