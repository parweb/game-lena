import { useEffect, useRef } from "react";
import { useUser } from "../context/UserContext";
import {
  playVictorySound,
  playSparkleSound,
  playBoingSound,
} from "../utils/sounds";
import { recordPointsEarned } from "../store/challengeStore";

// Standardized message protocol for games
export interface GameMessage {
  type: "GAME_EVENT";
  event:
    | "GAME_STARTED"
    | "GAME_COMPLETED"
    | "LEVEL_COMPLETED"
    | "ACHIEVEMENT_UNLOCKED"
    | "ACTION_PERFORMED"
    | "ITEM_COLLECTED";
  points?: number;
  data?: {
    level?: number;
    achievement?: string;
    action?: string;
    item?: string;
    [key: string]: any;
  };
}

// Points configuration for different events
const POINTS_CONFIG: Record<string, number> = {
  GAME_STARTED: 5,
  GAME_COMPLETED: 50,
  LEVEL_COMPLETED: 20,
  ACHIEVEMENT_UNLOCKED: 30,
  ACTION_PERFORMED: 2,
  ITEM_COLLECTED: 10,
};

// Max points per single event to prevent abuse
const MAX_POINTS_PER_EVENT = 100;

// Minimum interval between same event type (ms)
const RATE_LIMIT_MS = 500;

// Valid event types
const VALID_EVENTS = new Set(Object.keys(POINTS_CONFIG));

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

      const message = event.data;

      // Validate message structure
      if (!message || message.type !== "GAME_EVENT" || !message.event) {
        return;
      }

      // Validate event type
      if (!VALID_EVENTS.has(message.event)) {
        return;
      }

      // Rate limiting per event type
      const now = Date.now();
      const lastTime = lastEventTimes.current.get(message.event) ?? 0;
      if (now - lastTime < RATE_LIMIT_MS) {
        return;
      }
      lastEventTimes.current.set(message.event, now);

      // Calculate and clamp points
      const rawPoints = message.points ?? POINTS_CONFIG[message.event] ?? 0;
      const points = Math.min(Math.max(0, rawPoints), MAX_POINTS_PER_EVENT);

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
