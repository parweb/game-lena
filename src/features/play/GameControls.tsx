import { playClickSound } from "../../lib/sounds";
import { SoundToggle } from "../../ui/SoundToggle";
import { useFullscreen } from "./useFullscreen";

const CONTROL_CLASS =
  "relative z-10 w-12 h-12 xl:w-16 xl:h-16 flex items-center justify-center bg-white rounded-full text-2xl xl:text-3xl shadow-2xl border-4 border-white hover:border-sun transform hover:scale-110 transition-all active:scale-95";

/**
 * Commandes communes à tous les jeux, dans l'en-tête : le son et le plein
 * écran. Les jeux n'ont pas à les proposer eux-mêmes.
 */
export function GameControls() {
  const fullscreen = useFullscreen();
  const fullscreenLabel = fullscreen.active
    ? "Quitter le plein écran"
    : "Plein écran";

  return (
    <div className="flex items-center gap-2 xl:gap-3">
      <SoundToggle className={CONTROL_CLASS} />
      {fullscreen.supported && (
        <button
          onClick={() => {
            playClickSound();
            fullscreen.toggle();
          }}
          aria-pressed={fullscreen.active}
          aria-label={fullscreenLabel}
          title={fullscreenLabel}
          className={CONTROL_CLASS}
        >
          <span aria-hidden="true">{fullscreen.active ? "↙️" : "↗️"}</span>
        </button>
      )}
    </div>
  );
}
