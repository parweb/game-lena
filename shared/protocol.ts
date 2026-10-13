// ============================================
// CONTRAT ENTRE LE SHELL ET LES JEUX
// ============================================
// Les jeux signalent ce qui s'est passé (via games/_kit/kit.js),
// le shell décide de ce que ça vaut. Le barème n'existe qu'ici.

export const GAME_EVENTS = [
  "GAME_STARTED",
  "GAME_COMPLETED",
  "LEVEL_COMPLETED",
  "ACHIEVEMENT_UNLOCKED",
  "ACTION_PERFORMED",
  "ITEM_COLLECTED",
] as const;

export type GameEventName = (typeof GAME_EVENTS)[number];

export interface GameEventData {
  level?: number;
  achievement?: string;
  action?: string;
  item?: string;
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

// Réponse du shell à un événement qu'il vient de payer : les points crédités.
// Un jeu qui affiche un score en points affiche ceux-là (GameKit.onPoints), pas
// un compte à lui : c'est le même nombre qui monte dans le jeu et dans l'en-tête.
export interface GamePointsMessage {
  type: "GAME_POINTS";
  points: number;
}

export function gamePoints(points: number): GamePointsMessage {
  return { type: "GAME_POINTS", points };
}

// Bonus crédité une seule fois par le shell à l'ouverture d'un jeu
export const START_BONUS = 5;

// GAME_STARTED ne rapporte rien : le lancement est déjà payé par START_BONUS
export const EVENT_POINTS: Record<GameEventName, number> = {
  GAME_STARTED: 0,
  GAME_COMPLETED: 50,
  LEVEL_COMPLETED: 20,
  ACHIEVEMENT_UNLOCKED: 30,
  ACTION_PERFORMED: 2,
  ITEM_COLLECTED: 10,
};

// ============================================
// GARDE-FOUS : NIVEAUX ET MANCHES
// ============================================
// Une manche commence à GAME_STARTED et se termine à GAME_COMPLETED ; un
// niveau se termine à LEVEL_COMPLETED.
//
// Ces plafonds ne règlent pas ce que rapporte un jeu : ils arrêtent un jeu qui
// s'emballerait (un événement à chaque image, par exemple). Ils sont assez
// hauts pour qu'aucune partie normale ne les atteigne : tout ce qu'un jeu
// signale doit être payé. Un plafond atteint en jouant, ce sont des points qui
// s'arrêtent sans explication pour l'enfant.

// Dans un niveau : petites actions et objets payés, au plus
export const MAX_PAID_PER_LEVEL = {
  ACTION_PERFORMED: 30,
  ITEM_COLLECTED: 10,
} as const;

// Dans une manche : niveaux et succès différents payés, au plus
export const MAX_PAID_PER_RUN = {
  LEVEL_COMPLETED: 10,
  ACHIEVEMENT_UNLOCKED: 2,
} as const;

export interface RunState {
  // Nombre d'événements payés, par type
  paid: Partial<Record<GameEventName, number>>;
  // Niveaux et succès déjà payés : les rejouer ne rapporte pas deux fois
  levels: number[];
  achievements: string[];
}

export function newRun(): RunState {
  return { paid: {}, levels: [], achievements: [] };
}

// Points que rapporte un événement dans la manche en cours, et manche qui en résulte
export function scoreEvent(
  run: RunState,
  message: GameMessage,
): { points: number; run: RunState } {
  const { event, data } = message;

  if (event === "GAME_STARTED") {
    return { points: 0, run: newRun() };
  }

  if (event === "GAME_COMPLETED") {
    // Une fin de partie sans rien avoir gagné avant ne rapporte rien
    const hasProgress = Object.values(run.paid).some((count) => count > 0);
    return { points: hasProgress ? EVENT_POINTS[event] : 0, run: newRun() };
  }

  const count = run.paid[event] ?? 0;
  const level = event === "LEVEL_COMPLETED" ? data?.level : undefined;
  const achievement =
    event === "ACHIEVEMENT_UNLOCKED" ? data?.achievement : undefined;
  const alreadyPaid =
    (level !== undefined && run.levels.includes(level)) ||
    (achievement !== undefined && run.achievements.includes(achievement));

  const cap =
    event === "ACTION_PERFORMED" || event === "ITEM_COLLECTED"
      ? MAX_PAID_PER_LEVEL[event]
      : MAX_PAID_PER_RUN[event];
  if (alreadyPaid || count >= cap) {
    return { points: 0, run };
  }

  const paid = { ...run.paid, [event]: count + 1 };
  if (event === "LEVEL_COMPLETED") {
    // Un niveau payé ouvre le suivant : actions et objets s'y comptent à neuf
    paid.ACTION_PERFORMED = 0;
    paid.ITEM_COLLECTED = 0;
  }

  return {
    points: EVENT_POINTS[event],
    run: {
      paid,
      levels: level === undefined ? run.levels : [...run.levels, level],
      achievements:
        achievement === undefined
          ? run.achievements
          : [...run.achievements, achievement],
    },
  };
}

const EVENT_NAMES: ReadonlySet<string> = new Set(GAME_EVENTS);

function parseEventData(raw: unknown): GameEventData | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { level, achievement, action, item } = raw as Record<string, unknown>;
  return {
    level: typeof level === "number" ? level : undefined,
    achievement: typeof achievement === "string" ? achievement : undefined,
    action: typeof action === "string" ? action : undefined,
    item: typeof item === "string" ? item : undefined,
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
