/**
 * Game Lena - Kit de jeu
 *
 * Socle commun à tous les jeux : ce que chaque jeu recopiait jusque-là
 * se trouve ici, une seule fois.
 *
 * USAGE:
 * 1. Inclure ce fichier dans le jeu HTML:
 *    <script src="_kit/kit.js"></script>
 *
 * 2. Signaler à l'application ce qui se passe dans le jeu:
 *    GameAPI.gameStarted();        // début d'une manche
 *    GameAPI.actionPerformed("bonne réponse");
 *    GameAPI.levelCompleted(1);
 *    GameAPI.gameCompleted();      // fin d'une manche (victoire)
 *
 * C'est l'application qui décide des points (barème dans shared/protocol.ts).
 */
(function () {
  "use strict";

  // ============================================
  // ÉVÉNEMENTS ENVOYÉS À L'APPLICATION
  // ============================================

  function send(event, data) {
    try {
      window.parent.postMessage(
        { type: "GAME_EVENT", event: event, data: data || {} },
        window.location.origin,
      );
    } catch (error) {
      // Jeu ouvert seul, hors de l'application : personne à prévenir
    }
  }

  window.GameAPI = {
    // Début d'une manche
    gameStarted() {
      send("GAME_STARTED");
    },

    // Fin d'une manche (victoire)
    gameCompleted() {
      send("GAME_COMPLETED");
    },

    // Niveau terminé : `level` est son numéro
    levelCompleted(level) {
      send("LEVEL_COMPLETED", { level: level });
    },

    // Succès débloqué : `achievement` est son nom
    achievementUnlocked(achievement) {
      send("ACHIEVEMENT_UNLOCKED", { achievement: achievement });
    },

    // Petite action répétitive
    actionPerformed(action) {
      send("ACTION_PERFORMED", { action: action });
    },

    // Objet collecté
    itemCollected(item) {
      send("ITEM_COLLECTED", { item: item });
    },
  };

  window.GameKit = {};
})();
