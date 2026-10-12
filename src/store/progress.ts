import type { User } from "../types";
import { START_BONUS } from "../../shared/protocol";
import { addPointsToUser } from "../features/players/usersStore";
import { recordGamePlayed, recordPointsEarned } from "./challengeStore";
import { addPointsToLastPlay, recordGamePlay } from "./gameHistoryStore";

// ============================================
// PROGRESSION DES JOUEURS
// ============================================
// Seul point d'entrée pour créditer des points : il met à jour
// les stores concernés (joueurs, défis, historique) et notifie l'interface

interface AwardOptions {
  reason?: string;
  // Jeu où les points ont été gagnés : ils comptent alors pour les défis de la semaine
  gameId?: string;
}

// Créditer des points à un joueur
export function awardPoints(
  userId: string,
  points: number,
  { reason, gameId }: AwardOptions = {},
): User | null {
  if (points <= 0) return null;

  const user = addPointsToUser(userId, points);
  if (!user) return null;

  if (gameId) {
    recordPointsEarned(userId, points);
    addPointsToLastPlay(userId, gameId, points);
  }

  // Dispatch event pour les notifications
  window.dispatchEvent(
    new CustomEvent("pointsEarned", {
      detail: { points, reason, totalPoints: user.points },
    }),
  );

  return user;
}

// Ouvrir une partie : l'enregistrer et créditer le bonus de lancement
export function startGameSession(userId: string, gameId: string): void {
  recordGamePlay(userId, gameId);
  recordGamePlayed(userId, gameId);
  awardPoints(userId, START_BONUS, { reason: "Lancement du jeu", gameId });
}
