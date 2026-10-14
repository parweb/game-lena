import { useStore } from "../lib/useStore";
import { soundMutedStore } from "../lib/preferences";

// Bouton flottant, en bas à droite de la page
const FLOATING_CLASS =
  "fixed bottom-6 right-6 z-50 bg-white/90 backdrop-blur-sm border-4 border-candy-purple rounded-full w-10 h-10 md:w-14 md:h-14 flex items-center justify-center shadow-2xl transform hover:scale-110 transition-all active:scale-95 font-display text-xl md:text-3xl";

interface SoundToggleProps {
  // Apparence et position ; par défaut, un bouton flottant
  className?: string;
}

// Couper ou rétablir le son de l'application et des jeux
export function SoundToggle({ className = FLOATING_CLASS }: SoundToggleProps) {
  const muted = useStore(soundMutedStore);

  const toggle = () => {
    soundMutedStore.set(!muted);
  };

  return (
    <button
      onClick={toggle}
      // Le libellé dit ce que fait le bouton ; il change avec l'état, sans
      // aria-pressed qui dirait l'inverse
      aria-label={muted ? "Activer le son" : "Couper le son"}
      className={className}
      title={muted ? "Activer le son" : "Couper le son"}
    >
      <span aria-hidden="true">{muted ? "🔇" : "🔊"}</span>
    </button>
  );
}
