import type { NavigateFunction } from "react-router-dom";

// Naviguer avec une transition de vue, là où le navigateur la propose
export function navigateWithTransition(
  navigate: NavigateFunction,
  to: string | number,
) {
  const go = () => (typeof to === "number" ? navigate(to) : navigate(to));

  if ("startViewTransition" in document) {
    const transition = document.startViewTransition(go);
    // Une navigation qui en interrompt une autre annule sa transition :
    // ce rejet est attendu
    transition.ready.catch(() => {});
  } else {
    go();
  }
}
