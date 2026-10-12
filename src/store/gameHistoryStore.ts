// ============================================
// STORE D'HISTORIQUE DES JEUX JOUÉS
// ============================================
// Enregistre chaque partie jouée par utilisateur
// Stocké dans localStorage, limité à 200 entrées max

import { normalizeGameId } from "../../shared/catalog";
import { STORAGE_KEYS } from "../lib/storageKeys";

const MAX_HISTORY_ENTRIES = 200;

export interface GamePlayRecord {
  userId: string;
  gameId: string;
  timestamp: number;
  pointsEarned: number;
}

// Charger tout l'historique depuis localStorage
function loadHistory(): GamePlayRecord[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.gameHistory);
    if (!stored) return [];
    const records: GamePlayRecord[] = JSON.parse(stored);
    return records.map((record) => ({
      ...record,
      gameId: normalizeGameId(record.gameId),
    }));
  } catch (error) {
    console.error("Erreur lors du chargement de l'historique:", error);
    return [];
  }
}

// Sauvegarder l'historique dans localStorage
function saveHistory(records: GamePlayRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.gameHistory, JSON.stringify(records));
  } catch (error) {
    console.error("Erreur lors de la sauvegarde de l'historique:", error);
  }
}

// Enregistrer une partie jouée
export function recordGamePlay(userId: string, gameId: string): void {
  const history = loadHistory();

  const record: GamePlayRecord = {
    userId,
    gameId,
    timestamp: Date.now(),
    pointsEarned: 0,
  };

  history.push(record);

  // Limiter à MAX_HISTORY_ENTRIES entrées (supprimer les plus anciennes)
  if (history.length > MAX_HISTORY_ENTRIES) {
    history.splice(0, history.length - MAX_HISTORY_ENTRIES);
  }

  saveHistory(history);

  // Notifier les composants qui écoutent les mises à jour
  window.dispatchEvent(new Event("gameHistoryUpdated"));
}

// Ajouter des points à la dernière partie d'un utilisateur sur un jeu
export function addPointsToLastPlay(
  userId: string,
  gameId: string,
  points: number,
): void {
  const history = loadHistory();
  const record = history.findLast(
    (r) => r.userId === userId && r.gameId === gameId,
  );
  if (!record) return;

  record.pointsEarned += points;
  saveHistory(history);

  window.dispatchEvent(new Event("gameHistoryUpdated"));
}

// Retourner l'historique d'un utilisateur, trié par date desc
export function getGameHistory(userId: string): GamePlayRecord[] {
  const history = loadHistory();
  return history
    .filter((record) => record.userId === userId)
    .sort((a, b) => b.timestamp - a.timestamp);
}

// Retourner les statistiques d'un utilisateur
export function getGameStats(userId: string): {
  totalGamesPlayed: number;
  uniqueGames: number;
  favoriteGameId: string | null;
} {
  const userHistory = getGameHistory(userId);

  if (userHistory.length === 0) {
    return { totalGamesPlayed: 0, uniqueGames: 0, favoriteGameId: null };
  }

  // Compter les occurrences de chaque jeu
  const gameCounts = new Map<string, number>();
  for (const record of userHistory) {
    gameCounts.set(record.gameId, (gameCounts.get(record.gameId) || 0) + 1);
  }

  // Trouver le jeu favori (le plus joué)
  let favoriteGameId: string | null = null;
  let maxCount = 0;
  for (const [gameId, count] of gameCounts) {
    if (count > maxCount) {
      maxCount = count;
      favoriteGameId = gameId;
    }
  }

  return {
    totalGamesPlayed: userHistory.length,
    uniqueGames: gameCounts.size,
    favoriteGameId,
  };
}
