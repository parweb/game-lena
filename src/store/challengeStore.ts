// ============================================
// STORE DES DEFIS HEBDOMADAIRES
// ============================================
// Stocke la progression des defis par utilisateur dans localStorage

import { normalizeGameId } from "../../shared/catalog";
import { dateKey, getISOWeek } from "../utils/dates";
import { STORAGE_KEYS } from "../lib/storageKeys";

export interface ChallengeData {
  weekNumber: number;
  year: number;
  gamesPlayed: string[]; // IDs uniques des jeux joues cette semaine
  pointsEarned: number; // Points gagnes cette semaine
  playDays: string[]; // Dates (YYYY-MM-DD) ou le joueur a joue cette semaine
  claimedRewards: string[]; // IDs des defis dont la recompense a ete reclamee
}

function getStoreKey(userId: string): string {
  return `${STORAGE_KEYS.challengeProgressPrefix}${userId}`;
}

function getCurrentWeekInfo(): { weekNumber: number; year: number } {
  const { week, year } = getISOWeek();
  return { weekNumber: week, year };
}

function createEmptyData(weekNumber: number, year: number): ChallengeData {
  return {
    weekNumber,
    year,
    gamesPlayed: [],
    pointsEarned: 0,
    playDays: [],
    claimedRewards: [],
  };
}

/**
 * Charge les donnees de progression des defis pour un utilisateur.
 * Reset automatique si la semaine a change.
 */
export function getChallengeData(userId: string): ChallengeData {
  const { weekNumber, year } = getCurrentWeekInfo();

  try {
    const stored = localStorage.getItem(getStoreKey(userId));
    if (!stored) {
      return createEmptyData(weekNumber, year);
    }

    const data: ChallengeData = JSON.parse(stored);

    // Reset automatique si la semaine ou l'annee a change
    if (data.weekNumber !== weekNumber || data.year !== year) {
      const empty = createEmptyData(weekNumber, year);
      saveChallengeData(userId, empty);
      return empty;
    }

    data.gamesPlayed = [...new Set(data.gamesPlayed.map(normalizeGameId))];
    return data;
  } catch (error) {
    console.error("Erreur lecture challenge data:", error);
    return createEmptyData(weekNumber, year);
  }
}

/**
 * Sauvegarde les donnees de progression des defis.
 */
function saveChallengeData(userId: string, data: ChallengeData): void {
  try {
    localStorage.setItem(getStoreKey(userId), JSON.stringify(data));
    // Notifier les composants du changement
    window.dispatchEvent(new Event("challengeDataUpdated"));
  } catch (error) {
    console.error("Erreur sauvegarde challenge data:", error);
  }
}

/**
 * Enregistre qu'un jeu a ete joue (ajoute l'ID si pas deja present).
 * Met aussi a jour la liste des jours joues.
 */
export function recordGamePlayed(userId: string, gameId: string): void {
  const data = getChallengeData(userId);

  // Ajouter le jeu si pas deja dans la liste
  if (!data.gamesPlayed.includes(gameId)) {
    data.gamesPlayed.push(gameId);
  }

  // Ajouter la date du jour si pas deja presente
  const todayStr = dateKey();
  if (!data.playDays.includes(todayStr)) {
    data.playDays.push(todayStr);
  }

  saveChallengeData(userId, data);
}

/**
 * Enregistre des points gagnes cette semaine.
 */
export function recordPointsEarned(userId: string, points: number): void {
  const data = getChallengeData(userId);
  data.pointsEarned += points;

  // Ajouter la date du jour si pas deja presente
  const todayStr = dateKey();
  if (!data.playDays.includes(todayStr)) {
    data.playDays.push(todayStr);
  }

  saveChallengeData(userId, data);
}

/**
 * Marque la recompense d'un defi comme reclamee et retourne les points.
 */
export function claimChallengeReward(
  userId: string,
  challengeId: string,
): boolean {
  const data = getChallengeData(userId);

  if (data.claimedRewards.includes(challengeId)) {
    return false; // Deja reclame
  }

  data.claimedRewards.push(challengeId);
  saveChallengeData(userId, data);
  return true;
}
