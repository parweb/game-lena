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

// MIGRATIONS[n] fait passer de la version n + 1 à la version n + 2
const MIGRATIONS = [mergeChallengeKeys, splitHistoryByUser];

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
