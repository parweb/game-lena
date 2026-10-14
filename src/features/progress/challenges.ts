// ============================================
// SYSTÈME DE DÉFIS HEBDOMADAIRES
// ============================================

import { dateKey, getISOWeek } from "../../lib/dates";
import { countConsecutiveDays, longestRun } from "./streak";

export interface Challenge {
  id: string;
  title: string;
  description: string;
  emoji: string;
  type: "play_games" | "earn_stars" | "play_streak";
  target: number;
  reward: number;
}

// Liste de tous les défis possibles. Cibles et récompenses sont en étoiles : un
// jeu mené au bout en rapporte de 20 à un peu plus de 120 (`bun run
// check-stars` donne le compte de chaque jeu). Les identifiants gardent leur
// ancien nom (« points »), des défis en cours les portent.
const ALL_CHALLENGES: Challenge[] = [
  {
    id: "play-3-games",
    title: "Explorateur",
    description: "Joue 3 jeux différents",
    emoji: "🎮",
    type: "play_games",
    target: 3,
    reward: 5,
  },
  {
    id: "earn-100-points",
    title: "Chasseur d'étoiles",
    description: "Gagne 30 étoiles",
    emoji: "💰",
    type: "earn_stars",
    target: 30,
    reward: 5,
  },
  {
    id: "streak-3-days",
    title: "Régulier",
    description: "Joue 3 jours de suite",
    emoji: "🔥",
    type: "play_streak",
    target: 3,
    reward: 8,
  },
  {
    id: "play-5-games",
    title: "Grand joueur",
    description: "Joue 5 jeux différents",
    emoji: "🏆",
    type: "play_games",
    target: 5,
    reward: 6,
  },
  {
    id: "earn-200-points",
    title: "Trésor doré",
    description: "Gagne 60 étoiles",
    emoji: "✨",
    type: "earn_stars",
    target: 60,
    reward: 6,
  },
  {
    id: "streak-5-days",
    title: "Super assidu",
    description: "Joue tous les jours pendant 5 jours",
    emoji: "⚡",
    type: "play_streak",
    target: 5,
    reward: 10,
  },
  {
    id: "play-7-games",
    title: "Infatigable",
    description: "Joue 7 jeux différents",
    emoji: "🌟",
    type: "play_games",
    target: 7,
    reward: 8,
  },
  {
    id: "earn-300-points",
    title: "Pluie d'étoiles",
    description: "Gagne 100 étoiles",
    emoji: "💎",
    type: "earn_stars",
    target: 100,
    reward: 8,
  },
];

/**
 * Sélectionne 3 défis pour la semaine en cours de manière déterministe.
 * Utilise le numéro de semaine ISO et l'année comme graine.
 */
export function getWeeklyChallenges(date: Date = new Date()): Challenge[] {
  const { week, year } = getISOWeek(date);
  // Graine déterministe fondée sur l'année et la semaine
  const seed = year * 100 + week;

  // Sélection pseudo-aléatoire déterministe (générateur congruentiel simplifié)
  let state = seed;
  function nextRandom(): number {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return state;
  }

  // Mélanger les indices de manière déterministe (Fisher-Yates avec ce générateur)
  const indices = ALL_CHALLENGES.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = nextRandom() % (i + 1);
    [indices[i], indices[j]] = [indices[j]!, indices[i]!];
  }

  // Prendre les 3 premiers
  return [
    ALL_CHALLENGES[indices[0]!]!,
    ALL_CHALLENGES[indices[1]!]!,
    ALL_CHALLENGES[indices[2]!]!,
  ];
}

/**
 * Calcule la progression d'un défi à partir des données de la semaine d'un joueur.
 */
export function getChallengeProgress(
  challengeData: {
    gamesPlayed: string[];
    starsEarned: number;
    playDays: string[];
  },
  challenge: Challenge,
  today: Date = new Date(),
): number {
  switch (challenge.type) {
    case "play_games":
      return challengeData.gamesPlayed.length;
    case "earn_stars":
      return challengeData.starsEarned;
    case "play_streak": {
      // Une série atteinte dans la semaine reste acquise jusqu'à dimanche,
      // même si un jour sans jeu l'a rompue depuis
      const best = longestRun(challengeData.playDays);
      if (best >= challenge.target) return best;
      return countConsecutiveDays(challengeData.playDays, dateKey(today));
    }
    default:
      return 0;
  }
}
