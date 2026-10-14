import { useEffect, useState, useRef } from "react";
import { EVENT_STARS } from "../../../shared/protocol";

// Au plus ce que rapporte un événement (une partie finie) : ces étoiles-là se
// dessinent une par une. Au-delà (une récompense de défi), leur nombre.
const MOST_STARS_DRAWN = Math.max(...Object.values(EVENT_STARS));

interface StarsNotificationProps {
  id: string;
  stars: number;
  reason?: string;
  onComplete: (id: string) => void;
}

export function StarsNotification({
  id,
  stars,
  reason,
  onComplete,
}: StarsNotificationProps) {
  const [isVisible, setIsVisible] = useState(true);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      // Laisser l'animation de sortie se jouer
      fadeTimerRef.current = setTimeout(() => onComplete(id), 300);
    }, 2000);

    return () => {
      clearTimeout(timer);
      clearTimeout(fadeTimerRef.current);
    };
  }, [id, onComplete]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`transition-all duration-300 ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
      }`}
    >
      <div className="bg-white rounded-3xl shadow-2xl px-8 py-5 border-4 border-sun animate-pop-in font-display text-center">
        {/* Les étoiles gagnées, une par une : à quatre ans on les compte, on
            ne lit pas « +3 ». Au-delà d'une partie finie, leur nombre. */}
        <p
          className="text-5xl font-bold text-sun animate-bounce-playful"
          aria-label={`${stars} étoile${stars > 1 ? "s" : ""}`}
        >
          {stars <= MOST_STARS_DRAWN ? "⭐".repeat(stars) : `⭐ × ${stars}`}
        </p>
        {reason && (
          <p className="text-lg font-bold text-gray-600 mt-1">{reason}</p>
        )}
      </div>
    </div>
  );
}
