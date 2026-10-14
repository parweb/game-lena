import { useState, useCallback, useRef, useEffect } from "react";
import {
  playClickSound,
  playSparkleSound,
  playChirpSound,
} from "../../lib/sounds";
import { Modal } from "../../ui/Modal";
import { onboardingDoneStore } from "../../lib/preferences";

interface OnboardingStep {
  emoji: string;
  title: string;
  description: string;
  decorations: string[];
}

const steps: OnboardingStep[] = [
  {
    emoji: "🎮",
    title: "Bienvenue sur Game Léna !",
    description:
      "Plein de mini-jeux rigolos pour apprendre en s'amusant ! Maths, mémoire, rapidité… il y en a pour tous les goûts !",
    decorations: ["🎈", "🌟", "🎨", "🎉"],
  },
  {
    emoji: "👤",
    title: "Choisis ton joueur !",
    description:
      "Clique sur ton avatar pour commencer à jouer. Tu peux aussi créer un nouveau joueur !",
    decorations: ["👧", "👦", "👶", "✨"],
  },
  {
    emoji: "⭐",
    title: "Gagne des étoiles !",
    description:
      "Chaque fois que tu réussis, tu gagnes une étoile. Plus tu en as, plus tu décroches de badges !",
    decorations: ["🏆", "🥇", "💪", "🌟"],
  },
  {
    emoji: "🎉",
    title: "Amuse-toi bien !",
    description:
      "C'est parti pour l'aventure ! Choisis un jeu et montre ce que tu sais faire !",
    decorations: ["🎈", "🎪", "🌈", "🎀"],
  },
];

interface OnboardingOverlayProps {
  onComplete: () => void;
}

export function OnboardingOverlay({ onComplete }: OnboardingOverlayProps) {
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
    onboardingDoneStore.set(true);
    onComplete();
  }, [onComplete]);

  const goTo = useCallback(
    (nextIndex: number, dir: "next" | "prev") => {
      if (isAnimating) return;
      playClickSound();
      setDirection(dir);
      setIsAnimating(true);
      // Laisser l'animation de sortie se jouer, puis changer d'étape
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

  // L'animation dépend du moment : la carte sort, ou vient d'arriver
  const slideClass = isAnimating
    ? direction === "next"
      ? "onboarding-slide-out-left"
      : "onboarding-slide-out-right"
    : direction === "next"
      ? "onboarding-slide-in-right"
      : "onboarding-slide-in-left";

  return (
    <Modal
      labelledBy="onboarding-title"
      // Échap vaut « Passer » : la présentation est vue, elle ne revient pas
      onClose={finish}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
    >
      {/* Fond */}
      <div className="absolute inset-0 bg-foreground/60 backdrop-blur-md animate-fade-in" />

      {/* Décor flottant */}
      {step.decorations.map((deco, i) => (
        <div
          key={`${currentStep}-${i}`}
          className="absolute text-5xl pointer-events-none opacity-40 animate-onboarding-float"
          style={{
            left: `${15 + i * 22}%`,
            top: `${10 + (i % 2) * 65}%`,
            animationDuration: `${3 + i * 0.5}s`,
            animationDelay: `${i * 0.3}s`,
          }}
        >
          {deco}
        </div>
      ))}

      {/* Carte */}
      <div
        className={`relative w-full max-w-lg bg-white rounded-[2.5rem] [box-shadow:0_8px_0_rgba(0,0,0,0.1),0_25px_60px_rgba(192,111,240,0.35)] border-6 border-candy-purple overflow-hidden ${slideClass}`}
      >
        {/* Bandeau du haut */}
        <div className="h-3 bg-gradient-to-r from-candy-pink via-candy-purple to-candy-blue" />

        {/* Passer */}
        <button
          onClick={handleSkip}
          className="absolute top-6 right-6 text-sm font-bold text-candy-purple/60 hover:text-candy-purple transition-colors z-10 font-body"
        >
          Passer »
        </button>

        {/* Contenu */}
        <div className="px-8 pt-10 pb-6 text-center">
          {/* Grand emoji */}
          <div className="text-[6rem] leading-none mb-4 animate-onboarding-bounce">
            {step.emoji}
          </div>

          {/* Titre */}
          <h2
            id="onboarding-title"
            className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-candy-pink via-candy-purple to-candy-blue mb-4 font-display"
          >
            {step.title}
          </h2>

          {/* Description */}
          <p className="text-xl md:text-2xl text-foreground/80 leading-relaxed mb-8 max-w-md mx-auto font-body">
            {step.description}
          </p>

          {/* Points de progression */}
          <div className="flex justify-center gap-3 mb-8">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`rounded-full transition-all duration-300 h-3 ${
                  i === currentStep
                    ? "w-10 bg-gradient-to-r from-candy-pink to-candy-purple"
                    : "w-3 bg-candy-purple/25"
                }`}
              />
            ))}
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-center gap-4">
            {currentStep > 0 && (
              <button
                onClick={handlePrev}
                className="px-6 py-3 rounded-full text-xl font-bold border-4 border-candy-purple text-candy-purple bg-white hover:bg-candy-purple/10 active:scale-95 transition-all font-display"
              >
                ← Précédent
              </button>
            )}

            <button
              onClick={handleNext}
              className="px-8 py-3 rounded-full text-xl font-bold text-white shadow-lg hover:shadow-xl active:scale-95 transition-all font-display bg-gradient-to-br from-candy-purple to-candy-pink"
            >
              {isLastStep ? "C'est parti ! 🚀" : "Suivant →"}
            </button>
          </div>
        </div>

        {/* Bandeau du bas */}
        <div className="h-3 bg-gradient-to-r from-candy-blue via-candy-purple to-candy-pink" />
      </div>
    </Modal>
  );
}
