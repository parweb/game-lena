import { useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { playVictorySound, playSparkleSound, playBoingSound } from '../utils/sounds';

// Standardized message protocol for games
export interface GameMessage {
  type: 'GAME_EVENT';
  event:
    | 'GAME_STARTED'
    | 'GAME_COMPLETED'
    | 'LEVEL_COMPLETED'
    | 'ACHIEVEMENT_UNLOCKED'
    | 'ACTION_PERFORMED'
    | 'ITEM_COLLECTED';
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
const POINTS_CONFIG = {
  GAME_STARTED: 5,
  GAME_COMPLETED: 50,
  LEVEL_COMPLETED: 20,
  ACHIEVEMENT_UNLOCKED: 30,
  ACTION_PERFORMED: 2,
  ITEM_COLLECTED: 10,
};

export function useGameMessages() {
  const { addPoints } = useUser();

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Security: Only accept messages from same origin
      if (event.origin !== window.location.origin) {
        return;
      }

      const message = event.data as GameMessage;

      // Validate message structure
      if (!message || message.type !== 'GAME_EVENT' || !message.event) {
        return;
      }

      // Calculate points
      const points = message.points ?? POINTS_CONFIG[message.event] ?? 0;

      if (points > 0) {
        // Add points with reason
        const reason = message.data?.achievement || message.data?.action || message.event;
        addPoints(points, reason);

        // Play sound based on event type
        switch (message.event) {
          case 'GAME_COMPLETED':
          case 'ACHIEVEMENT_UNLOCKED':
            playVictorySound();
            break;
          case 'LEVEL_COMPLETED':
            playBoingSound();
            break;
          case 'ITEM_COLLECTED':
          case 'ACTION_PERFORMED':
            playSparkleSound();
            break;
          default:
            playSparkleSound();
        }
      }

      // Log for debugging
      console.log('🎮 Game Event:', message.event, `+${points} points`, message.data);
    };

    window.addEventListener('message', handleMessage);

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [addPoints]);
}
