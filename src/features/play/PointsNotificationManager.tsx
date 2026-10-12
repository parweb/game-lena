import { useCallback, useEffect, useState } from "react";
import { PointsNotification } from "./PointsNotification";

interface Notification {
  id: string;
  points: number;
  reason?: string;
}

export function PointsNotificationManager() {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    const handlePointsEarned = (event: CustomEvent) => {
      const { points, reason } = event.detail;

      if (points > 0) {
        const notification: Notification = {
          id: `${Date.now()}-${Math.random()}`,
          points,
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

    window.addEventListener(
      "pointsEarned",
      handlePointsEarned as EventListener,
    );

    return () => {
      window.removeEventListener(
        "pointsEarned",
        handlePointsEarned as EventListener,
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
          style={{
            position: "fixed",
            top: `${6 + index * 7}rem`,
            right: "2rem",
            zIndex: 50,
            // Affichée par-dessus le jeu : elle ne doit pas lui prendre ses appuis
            pointerEvents: "none",
          }}
        >
          <PointsNotification
            id={notification.id}
            points={notification.points}
            reason={notification.reason}
            onComplete={removeNotification}
          />
        </div>
      ))}
    </>
  );
}
