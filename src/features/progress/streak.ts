import { previousDateKey } from "../../lib/dates";

// Série de jours consécutifs d'un joueur après une partie jouée `today`
export function nextStreak(
  lastPlayDate: string | undefined,
  streakDays: number | undefined,
  today: string,
): number {
  if (lastPlayDate === today) {
    // Déjà joué aujourd'hui, pas de changement
    return streakDays || 1;
  }
  if (lastPlayDate === previousDateKey(today)) {
    // Joué hier → streak + 1
    return (streakDays || 1) + 1;
  }
  // Pas joué hier → reset à 1
  return 1;
}

// Nombre de jours consécutifs joués en remontant depuis `today`
export function countConsecutiveDays(
  playDays: string[],
  today: string,
): number {
  const days = new Set(playDays);
  // Tolérance : la série tient encore si le dernier jour joué est hier
  let day = days.has(today) ? today : previousDateKey(today);
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day = previousDateKey(day);
  }
  return streak;
}
