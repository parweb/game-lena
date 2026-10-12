import { useEffect, useRef } from "react";
import { useUser } from "../context/UserContext";
import {
  playVictorySound,
  playSparkleSound,
  playBoingSound,
} from "../utils/sounds";
import { recordPointsEarned } from "../store/challengeStore";
import { EVENT_POINTS, parseGameMessage } from "../../shared/protocol";

// Minimum interval between same event type (ms)
const RATE_LIMIT_MS = 500;

export function useGameMessages() {
  const { addPoints, selectedUser } = useUser();
  const lastEventTimes = useRef(new Map<string, number>());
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

      // Rate limiting per event type
      const now = Date.now();
      const lastTime = lastEventTimes.current.get(message.event) ?? 0;
      if (now - lastTime < RATE_LIMIT_MS) {
        return;
      }
      lastEventTimes.current.set(message.event, now);

      // The shell decides what an event is worth, whatever the game sends
      const points = EVENT_POINTS[message.event];

      if (points > 0) {
        // Add points with reason
        const reason =
          message.data?.achievement || message.data?.action || message.event;
        addPoints(points, reason);

        // Enregistrer les points pour les defis hebdomadaires
        const user = selectedUserRef.current;
        if (user?.id) {
          recordPointsEarned(user.id, points);
        }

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
  }, [addPoints]);
}
