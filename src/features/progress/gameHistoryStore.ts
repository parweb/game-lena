// ============================================
// STORE D'HISTORIQUE DES JEUX JOUÉS
// ============================================
// Enregistre chaque partie jouée par utilisateur
// Format : { userId: GamePlayRecord[] }, de la plus ancienne à la plus récente,
// limité à 100 parties par utilisateur

import {
  createStore,
  isCount,
  isRecord,
  readField,
} from "../../lib/createStore";
import { STORAGE_KEYS } from "../../lib/storageKeys";
import { normalizeGameId } from "../../../shared/catalog";

export const MAX_PLAYS_PER_USER = 100;

export interface GamePlayRecord {
  gameId: string;
  timestamp: number;
  starsEarned: number;
}

export interface GameStatsSummary {
  totalGamesPlayed: number;
  // L'historique est plein : il y a eu plus de parties qu'il n'en retient
  totalIsCapped: boolean;
  uniqueGames: number;
  favoriteGameId: string | null;
}

type HistoryByUser = Record<string, GamePlayRecord[]>;

// Une partie réparée ; null si elle ne dit pas à quel jeu
function repairPlay(
  value: unknown,
  damaged: () => void,
): GamePlayRecord | null {
  if (!isRecord(value) || typeof value.gameId !== "string") return null;
  return {
    ...value,
    gameId: value.gameId,
    timestamp: readField(value.timestamp, isCount, 0, damaged),
    starsEarned: readField(value.starsEarned, isCount, 0, damaged),
  };
}

// Garder les parties lisibles de chaque joueur, ignorer les autres
export function repairHistory(
  value: unknown,
  damaged: () => void = () => {},
): HistoryByUser | null {
  if (!isRecord(value)) return null;
  const repaired: HistoryByUser = {};
  for (const [userId, plays] of Object.entries(value)) {
    if (!Array.isArray(plays)) {
      damaged();
      continue;
    }
    repaired[userId] = [];
    for (const raw of plays) {
      const play = repairPlay(raw, damaged);
      if (play) repaired[userId].push(play);
      else damaged();
    }
  }
  return repaired;
}

export const historyStore = createStore<HistoryByUser>({
  key: STORAGE_KEYS.history,
  fallback: () => ({}),
  validate: isRecord,
  repair: repairHistory,
});

// Enregistrer une partie jouée
export function recordGamePlay(userId: string, gameId: string): void {
  const record: GamePlayRecord = {
    gameId,
    timestamp: Date.now(),
    starsEarned: 0,
  };

  historyStore.update((history) => ({
    ...history,
    // Garder les plus récentes
    [userId]: [...(history[userId] ?? []), record].slice(-MAX_PLAYS_PER_USER),
  }));
}

// Ajouter des étoiles à la dernière partie d'un utilisateur sur un jeu
export function addStarsToLastPlay(
  userId: string,
  gameId: string,
  stars: number,
): void {
  const plays = historyStore.get()[userId] ?? [];
  const index = plays.findLastIndex((play) => play.gameId === gameId);
  if (index < 0) return;

  const play = plays[index]!;
  historyStore.update((history) => ({
    ...history,
    [userId]: plays.with(index, {
      ...play,
      starsEarned: play.starsEarned + stars,
    }),
  }));
}

// Calculer les statistiques d'un historique
export function computeGameStats(plays: GamePlayRecord[]): GameStatsSummary {
  // Compter les parties de chaque jeu, en partant de la plus récente. Un jeu
  // renommé compte sous son id actuel.
  const gameCounts = new Map<string, number>();
  for (const play of plays.toReversed()) {
    const gameId = normalizeGameId(play.gameId);
    gameCounts.set(gameId, (gameCounts.get(gameId) || 0) + 1);
  }

  // Trouver le jeu favori (le plus joué ; à égalité, le plus récent)
  let favoriteGameId: string | null = null;
  let maxCount = 0;
  for (const [gameId, count] of gameCounts) {
    if (count > maxCount) {
      maxCount = count;
      favoriteGameId = gameId;
    }
  }

  return {
    totalGamesPlayed: plays.length,
    totalIsCapped: plays.length >= MAX_PLAYS_PER_USER,
    uniqueGames: gameCounts.size,
    favoriteGameId,
  };
}

// Oublier l'historique d'un utilisateur supprimé
export function deleteGameHistory(userId: string): void {
  historyStore.update(({ [userId]: _deleted, ...remaining }) => remaining);
}

// Garder les parties de tous les joueurs, mais sans leurs étoiles
export function clearHistoryStars(): void {
  historyStore.update((history) =>
    Object.fromEntries(
      Object.entries(history).map(([userId, plays]) => [
        userId,
        plays.map((play) => ({ ...play, starsEarned: 0 })),
      ]),
    ),
  );
}
