import { useEffect, useRef, useCallback } from "react";

/**
 * Reusable modal behavior hook:
 * - Closes on Escape
 * - Traps focus (Tab / Shift+Tab stay inside)
 * - Restores focus to the previously focused element on unmount
 */
export function useModalBehavior(onClose: () => void) {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<Element | null>(null);

  // Capture previously focused element on mount
  useEffect(() => {
    previousFocusRef.current = document.activeElement;

    // Focus the modal container itself so screen readers announce it
    const el = modalRef.current;
    if (el) {
      el.focus();
    }

    return () => {
      // Restore focus on unmount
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
