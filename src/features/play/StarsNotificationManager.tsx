import { useCallback, useEffect, useState } from "react";
import { StarsNotification } from "./StarsNotification";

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

      // Une étoile seule se voit dans le jeu, là où l'enfant vient de réussir
      // (le kit la montre). La notification est pour les moments qui en
      // donnent plusieurs : un niveau, une partie finie, un défi.
      if (stars > 1) {
        const notification: Notification = {
          id: `${Date.now()}-${Math.random()}`,
          stars,
          reason,
        };

        setNotifications((prev) => {
          const next = [...prev, notification];
          // Plafonner à 5 notifications max (drop des plus anciennes)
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
