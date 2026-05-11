export interface Badge {
  id: string;
  label: string;
  emoji: string;
  color: string;
  minPoints: number;
}

export const BADGES: Badge[] = [
  {
    id: "bronze",
    label: "Bronze",
    emoji: "🥉",
    color: "#CD7F32",
    minPoints: 0,
  },
  {
    id: "argent",
    label: "Argent",
    emoji: "🥈",
    color: "#C0C0C0",
    minPoints: 100,
  },
  { id: "or", label: "Or", emoji: "🥇", color: "#FFD700", minPoints: 500 },
  {
    id: "diamant",
    label: "Diamant",
    emoji: "💎",
    color: "#B9F2FF",
    minPoints: 1000,
  },
];

export function getBadge(points: number): Badge {
  for (let i = BADGES.length - 1; i >= 0; i--) {
    if (points >= BADGES[i]!.minPoints) {
      return BADGES[i]!;
    }
  }
  return BADGES[0]!;
}

export function getNextBadge(points: number): Badge | null {
  const current = getBadge(points);
  const currentIndex = BADGES.indexOf(current);
  if (currentIndex < BADGES.length - 1) {
    return BADGES[currentIndex + 1]!;
  }
  return null;
}

export function getProgressToNextBadge(points: number): number {
  const current = getBadge(points);
  const next = getNextBadge(points);
  if (!next) return 100;
  const range = next.minPoints - current.minPoints;
  const progress = points - current.minPoints;
  return Math.round((progress / range) * 100);
}
