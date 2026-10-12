import type { GameMessage } from "../../../shared/protocol";

/**
 * Texte de la notification de points : le libellé que le jeu donne à son
 * action, son objet ou son succès, sinon une phrase selon l'événement.
 */
export function eventLabel({ event, data }: GameMessage): string {
  switch (event) {
    case "ACTION_PERFORMED":
      return data?.action || "Bien joué";
    case "ITEM_COLLECTED":
      return data?.item || "Objet attrapé";
    case "ACHIEVEMENT_UNLOCKED":
      return data?.achievement || "Succès débloqué";
    case "LEVEL_COMPLETED":
      return "Niveau terminé";
    case "GAME_COMPLETED":
      return "Jeu terminé";
    case "GAME_STARTED":
      return "Lancement du jeu";
  }
}
