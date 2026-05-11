import type { NavigateFunction } from "react-router-dom";

// Helper function to navigate with View Transitions API
export function navigateWithTransition(navigate: NavigateFunction, to: string) {
  if ("startViewTransition" in document) {
    (document as any).startViewTransition(() => {
      navigate(to);
    });
  } else {
    navigate(to);
  }
}
