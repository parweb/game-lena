import { useCallback, useEffect, useState } from "react";
import { StarsNotification } from "./StarsNotification";
import { EVENT_STARS, START_BONUS } from "../../../shared/protocol";

// Une réussite et l'étoile de lancement se voient dans le jeu, là où l'enfant
// vient d'agir : le kit les montre. Au-delà, une notification.
const SHOWN_BY_THE_GAME = Math.max(EVENT_STARS.ACTION_PERFORMED, START_BONUS);

interface Notification {
  id: string;
  stars: number;
  reason?: string;
}

export function StarsNotificationManager() {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    const handleStarsEarned = (event: CustomEvent) => {
      const { stars, reason } = event.detail;

      // La notification est pour les moments qui en donnent plusieurs : un
      // niveau, une partie finie, un défi
      if (stars > SHOWN_BY_THE_GAME) {
        const notification: Notification = {
          id: `${Date.now()}-${Math.random()}`,
          stars,
          reason,
        };

        setNotifications((prev) => {
          const next = [...prev, notification];
          // Au plus 5 notifications : les plus anciennes s'en vont
          if (next.length > 5) {
            return next.slice(next.length - 5);
          }
          return next;
        });
      }
    };

    window.addEventListener("starsEarned", handleStarsEarned as EventListener);

    return () => {
      window.removeEventListener(
        "starsEarned",
        handleStarsEarned as EventListener,
      );
    };
  }, []);

  // Identité stable : sinon chaque nouvelle notification relancerait
  // la minuterie de toutes les autres
  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  return (
    <>
      {notifications.map((notification, index) => (
        <div
          key={notification.id}
          // Affichée par-dessus le jeu : elle ne doit pas lui prendre ses appuis
          className="fixed right-8 z-50 pointer-events-none"
          style={{ top: `${6 + index * 8}rem` }}
        >
          <StarsNotification
            id={notification.id}
            stars={notification.stars}
            reason={notification.reason}
            onComplete={removeNotification}
          />
        </div>
      ))}
    </>
  );
}
