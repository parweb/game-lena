import { useState, useCallback, useRef, useEffect } from "react";
import {
  playClickSound,
  playSparkleSound,
  playChirpSound,
} from "../utils/sounds";
import { useModalBehavior } from "../hooks/useModalBehavior";
import { STORAGE_KEYS } from "../lib/storageKeys";

export function isOnboardingDone(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.onboardingDone) === "true";
  } catch {
    return false;
  }
}

function markOnboardingDone(): void {
  try {
    localStorage.setItem(STORAGE_KEYS.onboardingDone, "true");
  } catch {
    // ignore
  }
}

interface OnboardingStep {
  emoji: string;
  title: string;
  description: string;
  decorations: string[];
}

const steps: OnboardingStep[] = [
  {
    emoji: "\uD83C\uDFAE",
    title: "Bienvenue sur Game L\u00e9na!",
    description:
      "Plein de mini-jeux rigolos pour apprendre en s'amusant! Maths, m\u00e9moire, rapidit\u00e9... il y en a pour tous les go\u00fbts!",
    decorations: [
      "\uD83C\uDF88",
      "\uD83C\uDF1F",
      "\uD83C\uDFA8",
      "\uD83C\uDF89",
    ],
  },
  {
    emoji: "\uD83D\uDC64",
    title: "Choisis ton joueur!",
    description:
      "Clique sur ton avatar pour commencer \u00e0 jouer. Tu peux aussi cr\u00e9er un nouveau joueur!",
    decorations: ["\uD83D\uDC67", "\uD83D\uDC66", "\uD83D\uDC76", "\u2728"],
  },
  {
    emoji: "\u2B50",
    title: "Gagne des points!",
    description:
      "Chaque jeu te rapporte des points et des badges. Plus tu joues, plus tu montes en niveau!",
    decorations: [
      "\uD83C\uDFC6",
      "\uD83E\uDD47",
      "\uD83D\uDCAA",
      "\uD83C\uDF1F",
    ],
  },
  {
    emoji: "\uD83C\uDF89",
    title: "Amuse-toi bien!",
    description:
      "C'est parti pour l'aventure! Choisis un jeu et montre ce que tu sais faire!",
    decorations: [
      "\uD83C\uDF88",
      "\uD83C\uDFAA",
      "\uD83C\uDF08",
      "\uD83C\uDF80",
    ],
  },
];

interface OnboardingOverlayProps {
  onComplete: () => void;
}

export function OnboardingOverlay({ onComplete }: OnboardingOverlayProps) {
  const modalRef = useModalBehavior(onComplete);
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const [isAnimating, setIsAnimating] = useState(false);
  const goToTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Nettoyer le timeout au unmount
  useEffect(() => {
    return () => clearTimeout(goToTimerRef.current);
  }, []);

  const isLastStep = currentStep === steps.length - 1;
  const step = steps[currentStep]!;

  const finish = useCallback(() => {
    playChirpSound();
    markOnboardingDone();
    onComplete();
  }, [onComplete]);

  const goTo = useCallback(
    (nextIndex: number, dir: "next" | "prev") => {
      if (isAnimating) return;
      dir === "next" ? playClickSound() : playClickSound();
      setDirection(dir);
      setIsAnimating(true);
      // Let the exit animation run, then switch step
      goToTimerRef.current = setTimeout(() => {
        setCurrentStep(nextIndex);
        setIsAnimating(false);
      }, 250);
    },
    [isAnimating],
  );

  const handleNext = () => {
    if (isLastStep) {
      finish();
    } else {
      goTo(currentStep + 1, "next");
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      goTo(currentStep - 1, "prev");
    }
  };

  const handleSkip = () => {
    playSparkleSound();
    finish();
  };

  // Build the animation class depending on whether we're mid-transition or just landed
  const slideClass = isAnimating
    ? direction === "next"
      ? "onboarding-slide-out-left"
      : "onboarding-slide-out-right"
    : direction === "next"
      ? "onboarding-slide-in-right"
      : "onboarding-slide-in-left";

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      tabIndex={-1}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[#2D1B4E]/60 backdrop-blur-md"
        style={{ animation: "onboarding-fade-in 0.4s ease-out" }}
      />

      {/* Floating decorations */}
      {step.decorations.map((deco, i) => (
        <div
          key={`${currentStep}-${i}`}
          className="absolute text-5xl pointer-events-none opacity-40"
          style={{
            left: `${15 + i * 22}%`,
            top: `${10 + (i % 2) * 65}%`,
            animation: `onboarding-float ${3 + i * 0.5}s ease-in-out infinite`,
            animationDelay: `${i * 0.3}s`,
          }}
        >
          {deco}
        </div>
      ))}

      {/* Card */}
      <div
        className={`relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl border-6 border-[#C06FF0] overflow-hidden ${slideClass}`}
        style={{
          boxShadow:
            "0 8px 0 rgba(0,0,0,0.1), 0 25px 60px rgba(192,111,240,0.35)",
        }}
      >
        {/* Gradient header band */}
        <div className="h-3 bg-gradient-to-r from-[#FF6B9D] via-[#C06FF0] to-[#6BA3FF]" />

        {/* Skip button */}
        <button
          onClick={handleSkip}
          className="absolute top-6 right-6 text-sm font-bold text-[#C06FF0]/60 hover:text-[#C06FF0] transition-colors z-10"
          style={{ fontFamily: "Baloo 2, cursive" }}
        >
          Passer &raquo;
        </button>

        {/* Content */}
        <div className="px-8 pt-10 pb-6 text-center">
          {/* Big emoji */}
          <div
            className="text-[6rem] leading-none mb-4"
            style={{
              animation: "onboarding-bounce-emoji 2s ease-in-out infinite",
            }}
          >
            {step.emoji}
          </div>

          {/* Title */}
          <h2
            id="onboarding-title"
            className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B9D] via-[#C06FF0] to-[#6BA3FF] mb-4"
            style={{ fontFamily: "Fredoka, cursive" }}
          >
            {step.title}
          </h2>

          {/* Description */}
          <p
            className="text-xl md:text-2xl text-[#2D1B4E]/80 leading-relaxed mb-8 max-w-md mx-auto"
            style={{ fontFamily: "Baloo 2, cursive" }}
          >
            {step.description}
          </p>

          {/* Dots */}
          <div className="flex justify-center gap-3 mb-8">
            {steps.map((_, i) => (
              <div
                key={i}
                className="rounded-full transition-all duration-300"
                style={{
                  width: i === currentStep ? "2.5rem" : "0.75rem",
                  height: "0.75rem",
                  background:
                    i === currentStep
                      ? "linear-gradient(90deg, #FF6B9D, #C06FF0)"
                      : "#E0D4F5",
                }}
              />
            ))}
          </div>

          {/* Navigation buttons */}
          <div className="flex items-center justify-center gap-4">
            {currentStep > 0 && (
              <button
                onClick={handlePrev}
                className="px-6 py-3 rounded-full text-xl font-black border-4 border-[#C06FF0] text-[#C06FF0] bg-white hover:bg-[#F5EDFF] active:scale-95 transition-all"
                style={{ fontFamily: "Fredoka, cursive" }}
              >
                &larr; Pr&eacute;c&eacute;dent
              </button>
            )}

            <button
              onClick={handleNext}
              className="px-8 py-3 rounded-full text-xl font-black text-white shadow-lg hover:shadow-xl active:scale-95 transition-all"
              style={{
                fontFamily: "Fredoka, cursive",
                background: "linear-gradient(135deg, #C06FF0, #FF6B9D)",
              }}
            >
              {isLastStep ? "C'est parti! \uD83D\uDE80" : "Suivant \u2192"}
            </button>
          </div>
        </div>

        {/* Gradient footer band */}
        <div className="h-3 bg-gradient-to-r from-[#6BA3FF] via-[#C06FF0] to-[#FF6B9D]" />
      </div>

      {/* Inline keyframes */}
      <style>{`
        @keyframes onboarding-fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes onboarding-bounce-emoji {
          0%, 100% {
            transform: translateY(0) scale(1);
          }
          50% {
            transform: translateY(-12px) scale(1.08);
          }
        }

        @keyframes onboarding-float {
          0%, 100% {
            transform: translateY(0) rotate(0deg);
          }
          50% {
            transform: translateY(-18px) rotate(8deg);
          }
        }

        @keyframes onboarding-slide-in-from-right {
          from {
            opacity: 0;
            transform: translateX(60px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }

        @keyframes onboarding-slide-in-from-left {
          from {
            opacity: 0;
            transform: translateX(-60px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }

        @keyframes onboarding-slide-out-to-left {
          from {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
          to {
            opacity: 0;
            transform: translateX(-60px) scale(0.95);
          }
        }

        @keyframes onboarding-slide-out-to-right {
          from {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
          to {
            opacity: 0;
            transform: translateX(60px) scale(0.95);
          }
        }

        .onboarding-slide-in-right {
          animation: onboarding-slide-in-from-right 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .onboarding-slide-in-left {
          animation: onboarding-slide-in-from-left 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .onboarding-slide-out-left {
          animation: onboarding-slide-out-to-left 0.25s ease-in forwards;
        }

        .onboarding-slide-out-right {
          animation: onboarding-slide-out-to-right 0.25s ease-in forwards;
        }
      `}</style>
    </div>
  );
}
