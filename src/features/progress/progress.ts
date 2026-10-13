import type { User } from "../../types";
import { START_BONUS } from "../../../shared/protocol";
import { addStarsToUser } from "../players/usersStore";
import { recordGamePlayed, recordStarsEarned } from "./challengeStore";
import { addStarsToLastPlay, recordGamePlay } from "./gameHistoryStore";

// ============================================
// PROGRESSION DES JOUEURS
// ============================================
// Seul point d'entrée pour créditer des étoiles : il met à jour
// les stores concernés (joueurs, défis, historique) et notifie l'interface

interface AwardOptions {
  reason?: string;
  // Jeu où les étoiles ont été gagnées : elles comptent alors pour les défis de la semaine
  gameId?: string;
}

// Créditer des étoiles à un joueur
export function awardStars(
  userId: string,
  stars: number,
  { reason, gameId }: AwardOptions = {},
): User | null {
  if (stars <= 0) return null;

  const user = addStarsToUser(userId, stars);
  if (!user) return null;

  if (gameId) {
    recordStarsEarned(userId, stars);
    addStarsToLastPlay(userId, gameId, stars);
  }

  // Dispatch event pour les notifications
  window.dispatchEvent(
    new CustomEvent("starsEarned", {
      detail: { stars, reason, totalStars: user.stars },
    }),
  );

  return user;
}

// Ouvrir une partie : l'enregistrer et créditer le bonus de lancement
export function startGameSession(userId: string, gameId: string): void {
  recordGamePlay(userId, gameId);
  recordGamePlayed(userId, gameId);
  awardStars(userId, START_BONUS, { reason: "Lancement du jeu", gameId });
}
