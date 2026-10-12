// Dates en heure locale : un « jour » de jeu est celui de l'enfant, pas le jour UTC

// Clé de jour au format YYYY-MM-DD
export function dateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Clé du jour précédent
export function previousDateKey(key: string): string {
  const [year, month, day] = key.split("-").map(Number);
  return dateKey(new Date(year!, month! - 1, day! - 1));
}

/**
 * Semaine ISO d'une date : elle commence le lundi et la semaine 1
 * est celle qui contient le premier jeudi de l'année.
 * L'année retournée est celle de la semaine, qui diffère de l'année
 * civile autour du 1er janvier.
 */
export function getISOWeek(date: Date = new Date()): {
  week: number;
  year: number;
} {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  // Régler au jeudi de la même semaine (lundi=1, dimanche=7)
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const year = d.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const week = Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
  );
  return { week, year };
}
