// ============================================
// SYSTEME DE DEFIS HEBDOMADAIRES
// ============================================

export interface Challenge {
  id: string;
  title: string;
  description: string;
  emoji: string;
  type: "play_games" | "earn_points" | "play_streak";
  target: number;
  reward: number;
}

// Liste de tous les defis possibles
const ALL_CHALLENGES: Challenge[] = [
  {
    id: "play-3-games",
    title: "Explorateur",
    description: "Joue 3 jeux differents",
    emoji: "🎮",
    type: "play_games",
    target: 3,
    reward: 50,
  },
  {
    id: "earn-100-points",
    title: "Chasseur de points",
    description: "Gagne 100 points",
    emoji: "💰",
    type: "earn_points",
    target: 100,
    reward: 30,
  },
  {
    id: "streak-3-days",
    title: "Regulier",
    description: "Joue 3 jours de suite",
    emoji: "🔥",
    type: "play_streak",
    target: 3,
    reward: 80,
  },
  {
    id: "play-5-games",
    title: "Grand joueur",
    description: "Joue 5 jeux",
    emoji: "🏆",
    type: "play_games",
    target: 5,
    reward: 60,
  },
  {
    id: "earn-200-points",
    title: "Tresor dore",
    description: "Gagne 200 points",
    emoji: "✨",
    type: "earn_points",
    target: 200,
    reward: 50,
  },
  {
    id: "streak-5-days",
    title: "Super assidu",
    description: "Joue tous les jours pendant 5 jours",
    emoji: "⚡",
    type: "play_streak",
    target: 5,
    reward: 100,
  },
  {
    id: "play-7-games",
    title: "Infatigable",
    description: "Joue 7 jeux differents",
    emoji: "🌟",
    type: "play_games",
    target: 7,
    reward: 80,
  },
  {
    id: "earn-300-points",
    title: "Machine a points",
    description: "Gagne 300 points",
    emoji: "💎",
    type: "earn_points",
    target: 300,
    reward: 70,
  },
];

/**
 * Calcule le numero de semaine ISO pour une date donnee.
 * La semaine ISO commence le lundi et la premiere semaine
 * de l'annee est celle qui contient le premier jeudi.
 */
export function getISOWeekNumber(date: Date = new Date()): number {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  // Regler au jeudi le plus proche : jour courant + 4 - numero du jour (lundi=1, dimanche=7)
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  // Debut de l'annee
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  // Calcul du numero de semaine
  const weekNum = Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
  );
  return weekNum;
}

/**
 * Selectionne 3 defis pour la semaine en cours de maniere deterministe.
 * Utilise le numero de semaine ISO + l'annee comme graine.
 */
export function getWeeklyChallenges(date: Date = new Date()): Challenge[] {
  const weekNum = getISOWeekNumber(date);
  const year = date.getFullYear();
  // Graine deterministe basee sur l'annee et la semaine
  const seed = year * 100 + weekNum;

  // Algorithme de selection pseudo-aleatoire deterministe (LCG simplifie)
  let state = seed;
  function nextRandom(): number {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return state;
  }

  // Melanger les indices de maniere deterministe (Fisher-Yates avec notre PRNG)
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
 * Calcule la progression d'un defi pour un utilisateur donne.
 * Lit les donnees depuis le challengeStore.
 */
export function getChallengeProgress(
  challengeData: {
    gamesPlayed: string[];
    pointsEarned: number;
    playDays: string[];
  },
  challenge: Challenge,
): number {
  switch (challenge.type) {
    case "play_games":
      return challengeData.gamesPlayed.length;
    case "earn_points":
      return challengeData.pointsEarned;
    case "play_streak":
      return getConsecutiveDays(challengeData.playDays);
    default:
      return 0;
  }
}

/**
 * Calcule le nombre de jours consecutifs depuis aujourd'hui en remontant.
 */
function getConsecutiveDays(playDays: string[]): number {
  if (playDays.length === 0) return 0;

  // Trier les dates et supprimer les doublons
  const uniqueDays = [...new Set(playDays)].sort().reverse();

  const today = new Date();
  const todayStr = today.toISOString().split("T")[0]!;

  // Verifier si le joueur a joue aujourd'hui ou hier (pour la tolerance)
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split("T")[0]!;

  let streak = 0;
  let checkDate: string;

  if (uniqueDays[0] === todayStr) {
    checkDate = todayStr;
  } else if (uniqueDays[0] === yesterdayStr) {
    checkDate = yesterdayStr;
  } else {
    return 0;
  }

  for (const day of uniqueDays) {
    if (day === checkDate) {
      streak++;
      const prev = new Date(checkDate);
      prev.setDate(prev.getDate() - 1);
      checkDate = prev.toISOString().split("T")[0]!;
    } else if (day < checkDate) {
      break;
    }
  }

  return streak;
}
