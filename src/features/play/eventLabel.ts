import type { GameMessage } from "../../../shared/protocol";

/**
 * Texte de la notification d'étoiles : ce que l'enfant a réussi, dit par le
 * jeu, sinon une phrase selon l'événement.
 */
export function eventLabel({ event, data }: GameMessage): string {
  switch (event) {
    case "ACTION_PERFORMED":
      return data?.action || "Bien joué";
    case "LEVEL_COMPLETED":
      return "Niveau terminé";
    case "GAME_COMPLETED":
      return "Bravo, tu as fini !";
    case "GAME_STARTED":
      return "Lancement du jeu";
  }
}
