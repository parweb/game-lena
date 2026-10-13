// ============================================
// MIGRATION DES DONNÉES ENREGISTRÉES
// ============================================
// Appelée une fois au démarrage, avant toute lecture des stores.
// Chaque migration fait passer le stockage à la version suivante.

import { normalizeGameId } from "../../shared/catalog";
import { MAX_PLAYS_PER_USER } from "../features/progress/gameHistoryStore";
import { invalidateAllStores } from "./createStore";
import { LEGACY_STORAGE_KEYS, STORAGE_KEYS } from "./storageKeys";

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

function keysStartingWith(prefix: string): string[] {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(prefix)) keys.push(key);
  }
  return keys;
}

const unique = (ids: string[]) => [...new Set(ids)];

// v2 : les défis passent d'une clé par joueur à une seule clé
function mergeChallengeKeys(): void {
  const prefix = LEGACY_STORAGE_KEYS.challengeProgressPrefix;
  const legacyKeys = keysStartingWith(prefix);
  if (legacyKeys.length === 0) return;

  const challenges: Record<string, unknown> = {};
  for (const key of legacyKeys) {
    const data = readJson(key) as { gamesPlayed?: unknown } | null;
    if (!data || !Array.isArray(data.gamesPlayed)) continue;
    challenges[key.slice(prefix.length)] = {
      ...data,
      gamesPlayed: unique(data.gamesPlayed.map(normalizeGameId)),
    };
  }

  localStorage.setItem(STORAGE_KEYS.challenges, JSON.stringify(challenges));
  legacyKeys.forEach((key) => localStorage.removeItem(key));
}

// v3 : l'historique passe d'un tableau commun (plafonné tous joueurs
// confondus) à une liste par joueur
function splitHistoryByUser(): void {
  const legacy = readJson(LEGACY_STORAGE_KEYS.gameHistory);
  if (!Array.isArray(legacy)) return;

  const history: Record<string, unknown[]> = {};
  const records = legacy
    .filter(
      (r) => r && typeof r.userId === "string" && typeof r.gameId === "string",
    )
    .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  for (const { userId, gameId, timestamp, pointsEarned } of records) {
    (history[userId] ??= []).push({
      gameId: normalizeGameId(gameId),
      timestamp: timestamp || 0,
      pointsEarned: pointsEarned || 0,
    });
  }
  for (const userId of Object.keys(history)) {
    history[userId] = history[userId]!.slice(-MAX_PLAYS_PER_USER);
  }

  localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
  localStorage.removeItem(LEGACY_STORAGE_KEYS.gameHistory);
}

// Le même objet, un champ renommé à la même place. Si le nouveau nom est déjà
// là (migration reprise après une interruption), l'ancien est simplement retiré.
function renameField(record: unknown, from: string, to: string): unknown {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    return record;
  }
  if (!(from in record)) return record;
  const entries = Object.entries(record);
  return Object.fromEntries(
    to in record
      ? entries.filter(([key]) => key !== from)
      : entries.map(([key, value]) => [key === from ? to : key, value]),
  );
}

// Réécrire chaque valeur d'un objet enregistré (un par joueur)
function rewriteEach(key: string, change: (value: unknown) => unknown): void {
  const stored = readJson(key);
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) return;
  localStorage.setItem(
    key,
    JSON.stringify(
      Object.fromEntries(
        Object.entries(stored).map(([id, value]) => [id, change(value)]),
      ),
    ),
  );
}

// v4 : les points s'appellent des étoiles, dans les données comme à l'écran.
// Seuls les noms changent : chaque joueur garde le nombre qu'il avait.
function renamePointsToStars(): void {
  rewriteEach(STORAGE_KEYS.users, (user) =>
    renameField(user, "points", "stars"),
  );
  rewriteEach(STORAGE_KEYS.challenges, (week) =>
    renameField(week, "pointsEarned", "starsEarned"),
  );
  rewriteEach(STORAGE_KEYS.history, (plays) =>
    Array.isArray(plays)
      ? plays.map((play) => renameField(play, "pointsEarned", "starsEarned"))
      : plays,
  );
  // Les records des jeux : game-lena-game:<jeu>:<joueur>:bestPoints
  for (const key of keysStartingWith(STORAGE_KEYS.gameDataPrefix)) {
    if (!key.endsWith(":bestPoints")) continue;
    const renamed = key.slice(0, -"bestPoints".length) + "bestStars";
    if (localStorage.getItem(renamed) === null) {
      localStorage.setItem(renamed, localStorage.getItem(key)!);
    }
    localStorage.removeItem(key);
  }
}

// MIGRATIONS[n] fait passer de la version n + 1 à la version n + 2
const MIGRATIONS = [
  mergeChallengeKeys,
  splitHistoryByUser,
  renamePointsToStars,
];

export function migrateStorage(): void {
  try {
    const stored = Number(localStorage.getItem(STORAGE_KEYS.schemaVersion));
    const version = stored >= 1 ? stored : 1;
    const target = MIGRATIONS.length + 1;
    if (version >= target) return;

    MIGRATIONS.slice(version - 1).forEach((migrate) => migrate());
    localStorage.setItem(STORAGE_KEYS.schemaVersion, String(target));
    invalidateAllStores();
  } catch (error) {
    // Les anciennes clés restent en place : la migration sera retentée
    console.error("Migration du stockage impossible:", error);
  }
}
