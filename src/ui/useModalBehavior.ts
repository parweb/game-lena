import { useEffect, useRef, useCallback } from "react";

/**
 * Comportement commun des fenêtres modales :
 * - Échap la ferme
 * - le focus y reste piégé (Tab et Maj+Tab tournent à l'intérieur)
 * - à la fermeture, le focus revient à l'élément qui l'avait avant
 */
export function useModalBehavior(onClose: () => void) {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<Element | null>(null);

  // Retenir l'élément qui avait le focus à l'ouverture
  useEffect(() => {
    previousFocusRef.current = document.activeElement;

    // Donner le focus à la fenêtre elle-même, pour que les lecteurs d'écran l'annoncent
    const el = modalRef.current;
    if (el) {
      el.focus();
    }

    return () => {
      // Rendre le focus à la fermeture
      if (previousFocusRef.current instanceof HTMLElement) {
        previousFocusRef.current.focus();
      }
    };
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab") {
        const modal = modalRef.current;
        if (!modal) return;

        const focusable = modal.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;

        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;

        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            !modal.contains(document.activeElement)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (
            document.activeElement === last ||
            !modal.contains(document.activeElement)
          ) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    },
    [onClose],
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return modalRef;
}
