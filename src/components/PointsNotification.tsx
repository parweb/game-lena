import { useEffect, useState, useRef } from "react";

interface PointsNotificationProps {
  points: number;
  reason?: string;
  onComplete: () => void;
}

export function PointsNotification({
  points,
  reason,
  onComplete,
}: PointsNotificationProps) {
  const [isVisible, setIsVisible] = useState(true);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      fadeTimerRef.current = setTimeout(onComplete, 300); // Wait for exit animation
    }, 2000);

    return () => {
      clearTimeout(timer);
      clearTimeout(fadeTimerRef.current);
    };
  }, [onComplete]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-24 right-8 z-50 transition-all duration-300 ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
      }`}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl px-8 py-6 border-4 border-[#FFD93D] animate-pop-in"
        style={{ fontFamily: "Fredoka, cursive" }}
      >
        <div className="flex items-center gap-4">
          <span className="text-6xl animate-bounce-playful">⭐</span>
          <div>
            <p className="text-4xl font-black text-[#FFD93D]">
              +{points} points!
            </p>
            {reason && (
              <p className="text-lg font-bold text-gray-600 mt-1">{reason}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
