// ============================================
// STORE D'HISTORIQUE DES JEUX JOUÉS
// ============================================
// Enregistre chaque partie jouée par utilisateur
// Format: { userId: GamePlayRecord[] }, de la plus ancienne à la plus récente,
// limité à 100 parties par utilisateur

import { createStore, isRecord } from "../../lib/createStore";
import { STORAGE_KEYS } from "../../lib/storageKeys";

export const MAX_PLAYS_PER_USER = 100;

export interface GamePlayRecord {
  gameId: string;
  timestamp: number;
  pointsEarned: number;
}

export interface GameStatsSummary {
  totalGamesPlayed: number;
  uniqueGames: number;
  favoriteGameId: string | null;
}

type HistoryByUser = Record<string, GamePlayRecord[]>;

export const historyStore = createStore<HistoryByUser>({
  key: STORAGE_KEYS.history,
  fallback: () => ({}),
  validate: isRecord,
});

// Enregistrer une partie jouée
export function recordGamePlay(userId: string, gameId: string): void {
  const record: GamePlayRecord = {
    gameId,
    timestamp: Date.now(),
    pointsEarned: 0,
  };

  historyStore.update((history) => ({
    ...history,
    // Garder les plus récentes
    [userId]: [...(history[userId] ?? []), record].slice(-MAX_PLAYS_PER_USER),
  }));
}

// Ajouter des points à la dernière partie d'un utilisateur sur un jeu
export function addPointsToLastPlay(
  userId: string,
  gameId: string,
  points: number,
): void {
  const plays = historyStore.get()[userId] ?? [];
  const index = plays.findLastIndex((play) => play.gameId === gameId);
  if (index < 0) return;

  const play = plays[index]!;
  historyStore.update((history) => ({
    ...history,
    [userId]: plays.with(index, {
      ...play,
      pointsEarned: play.pointsEarned + points,
    }),
  }));
}

// Retourner l'historique d'un utilisateur, trié par date desc
export function getGameHistory(userId: string): GamePlayRecord[] {
  return (historyStore.get()[userId] ?? []).toReversed();
}

// Calculer les statistiques d'un historique
export function computeGameStats(plays: GamePlayRecord[]): GameStatsSummary {
  // Compter les occurrences de chaque jeu, en partant du plus récent
  const gameCounts = new Map<string, number>();
  for (const play of plays.toReversed()) {
    gameCounts.set(play.gameId, (gameCounts.get(play.gameId) || 0) + 1);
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
    uniqueGames: gameCounts.size,
    favoriteGameId,
  };
}

// Retourner les statistiques d'un utilisateur
export function getGameStats(userId: string): GameStatsSummary {
  return computeGameStats(historyStore.get()[userId] ?? []);
}

// Oublier l'historique d'un utilisateur supprimé
export function deleteGameHistory(userId: string): void {
  historyStore.update(({ [userId]: _deleted, ...remaining }) => remaining);
}
