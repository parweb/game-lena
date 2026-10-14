import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { useSelectedUser } from "../players/useUsers";
import { awardStars } from "../progress/progress";
import { eventLabel } from "./eventLabel";
import {
  START_BONUS,
  gameStars,
  newRun,
  parseGameMessage,
  scoreEvent,
} from "../../../shared/protocol";

/**
 * Écoute les événements du jeu affiché dans `iframe` et les paie au barème.
 * Le son des réussites et du bilan est celui du kit, dans le jeu :
 * l'application n'en ajoute pas.
 */
export function useGameMessages(
  gameId: string,
  iframe: RefObject<HTMLIFrameElement | null>,
) {
  const selectedUser = useSelectedUser();
  // Manche en cours : elle repart de zéro à chaque ouverture du jeu
  const run = useRef(newRun());
  // L'étoile de lancement, déjà créditée, n'a pas encore été montrée dans le jeu
  const startBonusShown = useRef(false);
  const selectedUserRef = useRef(selectedUser);
  selectedUserRef.current = selectedUser;

  useEffect(() => {
    // Un autre jeu : une autre manche
    run.current = newRun();
    startBonusShown.current = false;

    const handleMessage = (event: MessageEvent) => {
      // Sécurité : seulement le jeu affiché, servi par la même origine
      const game = iframe.current?.contentWindow;
      if (!game || event.source !== game) return;
      if (event.origin !== window.location.origin) return;

      // Valider la forme du message et le nom de l'événement
      const message = parseGameMessage(event.data);
      if (!message) return;

      // Le kit ouvre la première manche : il montre l'étoile de lancement,
      // créditée à l'ouverture du jeu, dans sa barre comme les autres
      if (message.event === "GAME_STARTED" && !startBonusShown.current) {
        startBonusShown.current = true;
        game.postMessage(gameStars(START_BONUS), window.location.origin);
      }

      // L'application décide de ce que vaut un événement, quoi que le jeu envoie
      const scored = scoreEvent(run.current, message);
      run.current = scored.run;
      const stars = scored.stars;
      const user = selectedUserRef.current;

      if (stars > 0 && user) {
        awardStars(user.id, stars, { reason: eventLabel(message), gameId });

        // Le jeu apprend ce que son événement a rapporté : sa barre montre
        // les étoiles de la partie, l'en-tête de l'application le total du joueur
        game.postMessage(gameStars(stars), window.location.origin);
      }
    };

    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [gameId, iframe]);
}
