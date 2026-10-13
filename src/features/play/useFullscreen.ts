import { useCallback, useEffect, useState } from "react";

export interface Fullscreen {
  active: boolean;
  toggle: () => void;
  // Faux là où le navigateur ne propose pas le plein écran (iPhone)
  supported: boolean;
}

/**
 * Plein écran de toute l'application, pas de l'iframe du jeu : la page du jeu
 * choisit ce qu'elle y montre, et ce que l'application affiche par-dessus le
 * jeu (les étoiles gagnées) reste visible.
 */
export function useFullscreen(): Fullscreen {
  const [active, setActive] = useState(
    () => document.fullscreenElement !== null,
  );

  useEffect(() => {
    const update = () => setActive(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", update);
    return () => {
      document.removeEventListener("fullscreenchange", update);
      // Le plein écran n'existe que dans un jeu : le quitter en même temps que lui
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
    supported: document.fullscreenEnabled === true,
  };
}
