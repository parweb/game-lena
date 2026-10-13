import { useEffect, useState, useRef } from "react";

interface PointsNotificationProps {
  id: string;
  points: number;
  reason?: string;
  onComplete: (id: string) => void;
}

export function PointsNotification({
  id,
  points,
  reason,
  onComplete,
}: PointsNotificationProps) {
  const [isVisible, setIsVisible] = useState(true);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      // Wait for exit animation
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
            ne lit pas « +3 ». Au-delà de cinq, leur nombre. */}
        <p
          className="text-5xl font-black text-sun animate-bounce-playful"
          aria-label={`${points} étoile${points > 1 ? "s" : ""}`}
        >
          {points <= 5 ? "⭐".repeat(points) : `⭐ × ${points}`}
        </p>
        {reason && (
          <p className="text-lg font-bold text-gray-600 mt-1">{reason}</p>
        )}
      </div>
    </div>
  );
}
