// ============================================
// STORE DES DÉFIS HEBDOMADAIRES
// ============================================
// Stocke la progression des défis de chaque utilisateur
// Format : { userId: ChallengeData }

import {
  createStore,
  isCount,
  isRecord,
  readField,
  readStrings,
} from "../../lib/createStore";
import { STORAGE_KEYS } from "../../lib/storageKeys";
import { dateKey, getISOWeek } from "../../lib/dates";

export interface ChallengeData {
  weekNumber: number;
  year: number;
  gamesPlayed: string[]; // Id des jeux différents joués cette semaine
  starsEarned: number; // Étoiles gagnées cette semaine
  playDays: string[]; // Jours (YYYY-MM-DD) où le joueur a joué cette semaine
  claimedRewards: string[]; // Id des défis dont la récompense a été réclamée
}

type ChallengesByUser = Record<string, ChallengeData>;

// La semaine d'un joueur, réparée champ par champ ; null si elle ne dit pas
// de quelle semaine elle est
function repairWeek(value: unknown, damaged: () => void): ChallengeData | null {
  if (!isRecord(value)) return null;
  const { weekNumber, year } = value;
  if (!isCount(weekNumber) || !isCount(year)) return null;
  return {
    ...value,
    weekNumber,
    year,
    gamesPlayed: readStrings(value.gamesPlayed, damaged),
    starsEarned: readField(value.starsEarned, isCount, 0, damaged),
    playDays: readStrings(value.playDays, damaged),
    claimedRewards: readStrings(value.claimedRewards, damaged),
  };
}

// Garder chaque semaine lisible, ignorer les autres
export function repairChallenges(
  value: unknown,
  damaged: () => void = () => {},
): ChallengesByUser | null {
  if (!isRecord(value)) return null;
  const repaired: ChallengesByUser = {};
  for (const [userId, week] of Object.entries(value)) {
    const data = repairWeek(week, damaged);
    if (data) repaired[userId] = data;
    else damaged();
  }
  return repaired;
}

export const challengesStore = createStore<ChallengesByUser>({
  key: STORAGE_KEYS.challenges,
  fallback: () => ({}),
  validate: isRecord,
  repair: repairChallenges,
});

/**
 * Progression d'un utilisateur pour la semaine en cours.
 * Celle d'une semaine passée est ignorée : la semaine repart de zéro.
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
      starsEarned: 0,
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

// Ajouter le jour présent s'il n'y est pas déjà
function withToday(playDays: string[]): string[] {
  const todayStr = dateKey();
  return playDays.includes(todayStr) ? playDays : [...playDays, todayStr];
}

/**
 * Enregistre qu'un jeu a été joué (ajoute son id s'il n'y est pas déjà).
 * Met aussi à jour la liste des jours joués.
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
 * Enregistre des étoiles gagnées cette semaine.
 */
export function recordStarsEarned(userId: string, stars: number): void {
  updateChallengeData(userId, (data) => ({
    ...data,
    starsEarned: data.starsEarned + stars,
    playDays: withToday(data.playDays),
  }));
}

/**
 * Marque la récompense d'un défi comme réclamée.
 * Retourne false si elle l'était déjà.
 */
export function claimChallengeReward(
  userId: string,
  challengeId: string,
): boolean {
  if (getChallengeData(userId).claimedRewards.includes(challengeId)) {
    return false; // Déjà réclamée
  }

  updateChallengeData(userId, (data) => ({
    ...data,
    claimedRewards: [...data.claimedRewards, challengeId],
  }));
  return true;
}

// Oublier la progression d'un utilisateur supprimé
export function deleteChallengeData(userId: string): void {
  challengesStore.update(({ [userId]: _deleted, ...remaining }) => remaining);
}

// Oublier la progression de la semaine de tous les joueurs : étoiles,
// récompenses réclamées, jeux et jours joués
export function resetAllChallenges(): void {
  challengesStore.set({});
}
