import { nextDateKey, previousDateKey } from "../../lib/dates";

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

// Série à afficher aujourd'hui : celle qui est enregistrée tient encore si le
// dernier jour joué est aujourd'hui ou hier, sinon elle est rompue (0)
export function currentStreak(
  lastPlayDate: string | undefined,
  streakDays: number | undefined,
  today: string,
): number {
  if (lastPlayDate === today || lastPlayDate === previousDateKey(today)) {
    return streakDays ?? 0;
  }
  return 0;
}

// Plus longue suite de jours consécutifs parmi `playDays`
export function longestRun(playDays: string[]): number {
  const days = new Set(playDays);
  let longest = 0;
  for (const day of days) {
    // Ne compter qu'à partir du premier jour d'une suite
    if (days.has(previousDateKey(day))) continue;
    let length = 0;
    let current = day;
    while (days.has(current)) {
      length++;
      current = nextDateKey(current);
    }
    longest = Math.max(longest, length);
  }
  return longest;
}
