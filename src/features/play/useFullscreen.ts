import { useCallback, useEffect, useState } from "react";

/**
 * Plein écran de toute l'application, pas du jeu seul : l'en-tête et ce qui
 * s'affiche par-dessus le jeu (les points gagnés) restent visibles.
 */
export function useFullscreen() {
  const [active, setActive] = useState(
    () => document.fullscreenElement !== null,
  );

  useEffect(() => {
    const update = () => setActive(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", update);
    return () => {
      document.removeEventListener("fullscreenchange", update);
      // Le bouton s'en va avec la page : ne pas laisser l'écran sans moyen d'en sortir
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  const toggle = useCallback(() => {
    // Refusé par le navigateur (hors d'un geste, iframe) : l'écran reste tel quel
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }, []);

  return {
    active,
    toggle,
    // Faux là où le navigateur ne propose pas le plein écran (iPhone)
    supported: document.fullscreenEnabled === true,
  };
}
