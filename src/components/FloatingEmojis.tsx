import { useMemo } from "react";

interface FloatingEmojisProps {
  emojis: string[];
  // Classe d'opacité Tailwind
  opacityClass: string;
  // En secondes : décalage entre deux emojis, puis durée d'un flottement
  delayStep: number;
  minDuration: number;
  durationRange: number;
}

// Emojis décoratifs qui flottent à des positions aléatoires en fond de page
export function FloatingEmojis({
  emojis,
  opacityClass,
  delayStep,
  minDuration,
  durationRange,
}: FloatingEmojisProps) {
  const positions = useMemo(
    () =>
      emojis.map(() => ({
        left: Math.random() * 100,
        top: Math.random() * 100,
        duration: minDuration + Math.random() * durationRange,
      })),
    [emojis, minDuration, durationRange],
  );

  return (
    <>
      {emojis.map((emoji, i) => (
        <div
          key={i}
          aria-hidden="true"
          className={`absolute text-6xl ${opacityClass} pointer-events-none animate-float-soft`}
          style={{
            left: `${positions[i]?.left ?? 0}%`,
            top: `${positions[i]?.top ?? 0}%`,
            animationDelay: `${i * delayStep}s`,
            animationDuration: `${positions[i]?.duration ?? minDuration}s`,
          }}
        >
          {emoji}
        </div>
      ))}
    </>
  );
}
