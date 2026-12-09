// ============================================
// CONTRAT ENTRE LE SHELL ET LES JEUX
// ============================================
// La plateforme s'adresse à des enfants de 3 à 6 ans : ils ne lisent pas, ou
// à peine, et comptent jusqu'à dix ou vingt. Le système d'étoiles est fait
// pour eux.
//
//   - Une réussite, une étoile. Pas de valeurs à retenir, pas de calcul.
//   - Rien n'est jamais retiré, et se tromper ne coûte rien : on tâtonne, on
//     recommence, et l'étoile arrive quand on y arrive.
//   - Finir compte. Un niveau terminé donne trois étoiles, une partie menée au
//     bout cinq, quel que soit le nombre d'essais.
//
// Les jeux disent ce qui s'est passé (GameKit, dans games/_kit/kit.js), le
// shell décide de ce que ça vaut. Le barème n'existe qu'ici.

export const GAME_EVENTS = [
  // Une manche commence : le kit l'ouvre (GameKit.game, restart, runDone)
  "GAME_STARTED",
  // L'enfant a réussi quelque chose (GameKit.star)
  "ACTION_PERFORMED",
  // Un niveau est terminé (GameKit.levelEnd), un palier franchi (levelDone)
  "LEVEL_COMPLETED",
  // La partie est menée au bout (GameKit.gameEnd, levelEnd au dernier, runDone)
  "GAME_COMPLETED",
] as const;

export type GameEventName = (typeof GAME_EVENTS)[number];

export interface GameEventData {
  level?: number;
  // Ce que l'enfant a réussi, en quelques mots : « Paire trouvée »
  action?: string;
}

export interface GameMessage {
  type: "GAME_EVENT";
  event: GameEventName;
  data?: GameEventData;
}

// Dans l'autre sens, ce que le shell peut demander à un jeu. Le kit y répond
// pour tous les jeux : SHOW_HELP ouvre l'explication du jeu (son élément #help)
// et met le jeu en pause.
export const GAME_COMMANDS = ["SHOW_HELP"] as const;

export type GameCommandName = (typeof GAME_COMMANDS)[number];

export interface GameCommand {
  type: "GAME_COMMAND";
  command: GameCommandName;
}

export function gameCommand(command: GameCommandName): GameCommand {
  return { type: "GAME_COMMAND", command };
}

// Réponse du shell à un événement qu'il vient de payer : les étoiles créditées.
// Un jeu qui affiche des étoiles affiche celles-là (GameKit.onStars), pas un
// compte à lui. La barre du jeu montre ainsi les étoiles de la partie (étoile
// de lancement comprise), l'en-tête de l'application le total du joueur.
export interface GameStarsMessage {
  type: "GAME_STARS";
  stars: number;
}

export function gameStars(stars: number): GameStarsMessage {
  return { type: "GAME_STARS", stars };
}

// ============================================
// BARÈME, EN ÉTOILES
// ============================================

// Une étoile pour être venu jouer, créditée par le shell à l'ouverture d'un jeu
export const START_BONUS = 1;

export const EVENT_STARS: Record<GameEventName, number> = {
  // Commencer ne rapporte rien : l'ouverture du jeu a déjà donné son étoile
  GAME_STARTED: 0,
  ACTION_PERFORMED: 1,
  LEVEL_COMPLETED: 3,
  GAME_COMPLETED: 5,
};

// ============================================
// GARDE-FOUS
// ============================================
// Une manche commence à GAME_STARTED et se termine à GAME_COMPLETED ; un
// niveau se termine à LEVEL_COMPLETED.
//
// Ces plafonds ne règlent pas ce que rapporte un jeu : ils arrêtent un jeu qui
// s'emballerait (une étoile à chaque image, par exemple). Ils sont assez hauts
// pour qu'aucune partie normale ne les atteigne : tout ce qu'un jeu signale
// doit être payé, et check-stars le vérifie en jouant chaque jeu. Un plafond
// atteint en jouant, ce sont des étoiles qui s'arrêtent sans explication.

// Réussites payées dans un niveau, au plus
export const MAX_STARS_PER_LEVEL = 60;
// Niveaux différents payés dans une manche, au plus
export const MAX_LEVELS_PER_RUN = 20;

export interface RunState {
  // Réussites payées depuis le début du niveau en cours
  stars: number;
  // Niveaux déjà payés : les rejouer ne rapporte pas deux fois
  levels: number[];
  // Quelque chose a été payé dans cette manche
  progress: boolean;
}

export function newRun(): RunState {
  return { stars: 0, levels: [], progress: false };
}

// Étoiles que rapporte un événement dans la manche en cours, et manche qui en résulte
export function scoreEvent(
  run: RunState,
  message: GameMessage,
): { stars: number; run: RunState } {
  const { event, data } = message;

  if (event === "GAME_STARTED") {
    return { stars: 0, run: newRun() };
  }

  if (event === "GAME_COMPLETED") {
    // Finir une partie est toujours fêté, quel que soit le nombre d'erreurs.
    // Seule une « partie » où rien ne s'est passé ne rapporte rien : c'est
    // aussi ce qui empêche deux fins de suite d'être payées deux fois.
    return {
      stars: run.progress ? EVENT_STARS.GAME_COMPLETED : 0,
      run: newRun(),
    };
  }

  if (event === "LEVEL_COMPLETED") {
    const level = data?.level;
    const alreadyPaid = level !== undefined && run.levels.includes(level);
    if (alreadyPaid || run.levels.length >= MAX_LEVELS_PER_RUN) {
      return { stars: 0, run };
    }
    return {
      stars: EVENT_STARS.LEVEL_COMPLETED,
      // Le niveau suivant s'ouvre : ses réussites se comptent à neuf
      run: {
        stars: 0,
        levels: [...run.levels, level ?? -run.levels.length - 1],
        progress: true,
      },
    };
  }

  if (run.stars >= MAX_STARS_PER_LEVEL) {
    return { stars: 0, run };
  }
  return {
    stars: EVENT_STARS.ACTION_PERFORMED,
    run: { ...run, stars: run.stars + 1, progress: true },
  };
}

const EVENT_NAMES: ReadonlySet<string> = new Set(GAME_EVENTS);

function parseEventData(raw: unknown): GameEventData | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { level, action } = raw as Record<string, unknown>;
  return {
    level: typeof level === "number" ? level : undefined,
    action: typeof action === "string" ? action : undefined,
  };
}

// Valide un message reçu d'un jeu. Retourne null s'il ne respecte pas le contrat.
export function parseGameMessage(raw: unknown): GameMessage | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { type, event, data } = raw as Record<string, unknown>;
  if (type !== "GAME_EVENT") return null;
  if (typeof event !== "string" || !EVENT_NAMES.has(event)) return null;
  return {
    type,
    event: event as GameEventName,
    data: parseEventData(data),
  };
}
