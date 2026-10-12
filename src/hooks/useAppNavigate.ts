import { useCallback, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { navigateWithTransition } from "../utils/navigation";

interface NavigateOptions {
  // Laisser le son du bouton démarrer avant de changer de page
  delay?: number;
}

/**
 * Navigation de l'application : transition de vue, délai optionnel.
 * Une navigation différée est annulée si la page est quittée entre-temps.
 */
export function useAppNavigate() {
  const navigate = useNavigate();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  return useCallback(
    (to: string | number, { delay = 0 }: NavigateOptions = {}) => {
      clearTimeout(timer.current);
      const go = () => navigateWithTransition(navigate, to);
      if (delay > 0) {
        timer.current = setTimeout(go, delay);
      } else {
        go();
      }
    },
    [navigate],
  );
}
