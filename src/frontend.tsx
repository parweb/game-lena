/**
 * Point d'entrée de l'application React : met les données enregistrées au
 * format courant, puis affiche l'application dans l'élément #root.
 *
 * Ce fichier est chargé par `src/index.html`.
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { migrateStorage } from "./lib/migrateStorage";
import { forgetReturnPath } from "./features/players/usersStore";

// Mettre les données enregistrées au format courant avant de les lire
migrateStorage();
// Un chemin de retour laissé par une visite précédente est périmé
forgetReturnPath();

const elem = document.getElementById("root")!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

if (import.meta.hot) {
  // Avec le rechargement à chaud, `import.meta.hot.data` survit aux rechargements
  const root = (import.meta.hot.data.root ??= createRoot(elem));
  root.render(app);
} else {
  // En production, pas de rechargement à chaud
  createRoot(elem).render(app);
}
