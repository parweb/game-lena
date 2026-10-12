// ============================================
// CONTRAT ENTRE LE SHELL ET LES JEUX
// ============================================
// Les jeux signalent ce qui s'est passé (via games/game-api.js),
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
