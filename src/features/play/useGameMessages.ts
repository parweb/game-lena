import { useEffect, useRef } from "react";
import { useSelectedUser } from "../players/useUsers";
import {
  playVictorySound,
  playSparkleSound,
  playBoingSound,
} from "../../lib/sounds";
import { awardPoints } from "../progress/progress";
import { newRun, parseGameMessage, scoreEvent } from "../../../shared/protocol";

export function useGameMessages(gameId: string) {
  const selectedUser = useSelectedUser();
  // Manche en cours : elle repart de zéro à chaque ouverture du jeu
  const run = useRef(newRun());
  const selectedUserRef = useRef(selectedUser);
  selectedUserRef.current = selectedUser;

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Security: Only accept messages from same origin
      if (event.origin !== window.location.origin) {
        return;
      }

      // Validate message structure and event type
      const message = parseGameMessage(event.data);
      if (!message) {
        return;
      }

      // The shell decides what an event is worth, whatever the game sends
      const scored = scoreEvent(run.current, message);
      run.current = scored.run;
      const points = scored.points;
      const user = selectedUserRef.current;

      if (points > 0 && user) {
        // Add points with reason
        const reason =
          message.data?.achievement || message.data?.action || message.event;
        awardPoints(user.id, points, { reason, gameId });

        // Play sound based on event type
        switch (message.event) {
          case "GAME_COMPLETED":
          case "ACHIEVEMENT_UNLOCKED":
            playVictorySound();
            break;
          case "LEVEL_COMPLETED":
            playBoingSound();
            break;
          case "ITEM_COLLECTED":
          case "ACTION_PERFORMED":
            playSparkleSound();
            break;
          default:
            playSparkleSound();
        }
      }

      // Log for debugging
      console.log(
        "🎮 Game Event:",
        message.event,
        `+${points} points`,
        message.data,
      );
    };

    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [gameId]);
}
