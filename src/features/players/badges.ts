export interface Badge {
  id: string;
  label: string;
  emoji: string;
  color: string;
  minStars: number;
}

export const BADGES: Badge[] = [
  {
    id: "bronze",
    label: "Bronze",
    emoji: "🥉",
    color: "#CD7F32",
    minStars: 0,
  },
  {
    id: "argent",
    label: "Argent",
    emoji: "🥈",
    color: "#C0C0C0",
    minStars: 100,
  },
  { id: "or", label: "Or", emoji: "🥇", color: "#FFD700", minStars: 500 },
  {
    id: "diamant",
    label: "Diamant",
    emoji: "💎",
    color: "#B9F2FF",
    minStars: 1000,
  },
];

export function getBadge(stars: number): Badge {
  for (let i = BADGES.length - 1; i >= 0; i--) {
    if (stars >= BADGES[i]!.minStars) {
      return BADGES[i]!;
    }
  }
  return BADGES[0]!;
}

export function getNextBadge(stars: number): Badge | null {
  const current = getBadge(stars);
  const currentIndex = BADGES.indexOf(current);
  if (currentIndex < BADGES.length - 1) {
    return BADGES[currentIndex + 1]!;
  }
  return null;
}

export function getProgressToNextBadge(stars: number): number {
  const current = getBadge(stars);
  const next = getNextBadge(stars);
  if (!next) return 100;
  const range = next.minStars - current.minStars;
  const progress = stars - current.minStars;
  return Math.round((progress / range) * 100);
}
