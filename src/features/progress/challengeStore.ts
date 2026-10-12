// ============================================
// STORE DES DEFIS HEBDOMADAIRES
// ============================================
// Stocke la progression des defis de chaque utilisateur
// Format: { userId: ChallengeData }

import { createStore, isRecord } from "../../lib/createStore";
import { STORAGE_KEYS } from "../../lib/storageKeys";
import { dateKey, getISOWeek } from "../../lib/dates";

export interface ChallengeData {
  weekNumber: number;
  year: number;
  gamesPlayed: string[]; // IDs uniques des jeux joues cette semaine
  pointsEarned: number; // Points gagnes cette semaine
  playDays: string[]; // Dates (YYYY-MM-DD) ou le joueur a joue cette semaine
  claimedRewards: string[]; // IDs des defis dont la recompense a ete reclamee
}

type ChallengesByUser = Record<string, ChallengeData>;

export const challengesStore = createStore<ChallengesByUser>({
  key: STORAGE_KEYS.challenges,
  fallback: () => ({}),
  validate: isRecord,
});

/**
 * Progression d'un utilisateur pour la semaine en cours.
 * Celle d'une semaine passee est ignoree : la semaine repart de zero.
 */
export function currentWeekData(
  challenges: ChallengesByUser,
  userId: string,
): ChallengeData {
  const { week, year } = getISOWeek();
  const data = challenges[userId];

  if (!data || data.weekNumber !== week || data.year !== year) {
    return {
      weekNumber: week,
      year,
      gamesPlayed: [],
      pointsEarned: 0,
      playDays: [],
      claimedRewards: [],
    };
  }

  return data;
}

export function getChallengeData(userId: string): ChallengeData {
  return currentWeekData(challengesStore.get(), userId);
}

function updateChallengeData(
  userId: string,
  change: (data: ChallengeData) => ChallengeData,
): void {
  challengesStore.update((challenges) => ({
    ...challenges,
    [userId]: change(currentWeekData(challenges, userId)),
  }));
}

// Ajouter la date du jour si pas deja presente
function withToday(playDays: string[]): string[] {
  const todayStr = dateKey();
  return playDays.includes(todayStr) ? playDays : [...playDays, todayStr];
}

/**
 * Enregistre qu'un jeu a ete joue (ajoute l'ID si pas deja present).
 * Met aussi a jour la liste des jours joues.
 */
export function recordGamePlayed(userId: string, gameId: string): void {
  updateChallengeData(userId, (data) => ({
    ...data,
    gamesPlayed: data.gamesPlayed.includes(gameId)
      ? data.gamesPlayed
      : [...data.gamesPlayed, gameId],
    playDays: withToday(data.playDays),
  }));
}

/**
 * Enregistre des points gagnes cette semaine.
 */
export function recordPointsEarned(userId: string, points: number): void {
  updateChallengeData(userId, (data) => ({
    ...data,
    pointsEarned: data.pointsEarned + points,
    playDays: withToday(data.playDays),
  }));
}

/**
 * Marque la recompense d'un defi comme reclamee.
 * Retourne false si elle l'etait deja.
 */
export function claimChallengeReward(
  userId: string,
  challengeId: string,
): boolean {
  if (getChallengeData(userId).claimedRewards.includes(challengeId)) {
    return false; // Deja reclame
  }

  updateChallengeData(userId, (data) => ({
    ...data,
    claimedRewards: [...data.claimedRewards, challengeId],
  }));
  return true;
}

// Oublier la progression d'un utilisateur supprime
export function deleteChallengeData(userId: string): void {
  challengesStore.update(({ [userId]: _deleted, ...remaining }) => remaining);
}
