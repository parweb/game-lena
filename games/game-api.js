/**
 * Game Lena - Points API
 *
 * Ce fichier fournit une API simple pour signaler à l'application principale
 * ce qui se passe dans le jeu. C'est elle qui décide des points attribués
 * (barème dans shared/protocol.ts).
 *
 * USAGE:
 * 1. Inclure ce fichier dans votre jeu HTML:
 *    <script src="game-api.js"></script>
 *
 * 2. Utiliser les fonctions pour envoyer des événements:
 *    GameAPI.gameStarted();
 *    GameAPI.gameCompleted();
 *    GameAPI.levelCompleted(1);
 *    etc.
 */

const GameAPI = {
  /**
   * Envoie un message à l'application principale
   * @private
   */
  _sendMessage(event, data = {}) {
    const message = {
      type: "GAME_EVENT",
      event: event,
      data: data,
    };

    // Envoyer le message au parent (l'application principale)
    window.parent.postMessage(message, window.location.origin);

    console.log("🎮 Game Event envoyé:", event, data);
  },

  /**
   * Notifie que le jeu a démarré
   */
  gameStarted() {
    this._sendMessage("GAME_STARTED");
  },

  /**
   * Notifie que le jeu est terminé (victoire)
   */
  gameCompleted() {
    this._sendMessage("GAME_COMPLETED");
  },

  /**
   * Notifie qu'un niveau a été complété
   * @param {number} level - Le numéro du niveau
   */
  levelCompleted(level) {
    this._sendMessage("LEVEL_COMPLETED", { level });
  },

  /**
   * Notifie qu'un succès a été débloqué
   * @param {string} achievement - Le nom du succès
   */
  achievementUnlocked(achievement) {
    this._sendMessage("ACHIEVEMENT_UNLOCKED", { achievement });
  },

  /**
   * Notifie qu'une action a été effectuée (petites actions répétitives)
   * @param {string} action - Le nom de l'action
   */
  actionPerformed(action) {
    this._sendMessage("ACTION_PERFORMED", { action });
  },

  /**
   * Notifie qu'un objet a été collecté
   * @param {string} item - Le nom de l'objet
   */
  itemCollected(item) {
    this._sendMessage("ITEM_COLLECTED", { item });
  },
};

// Exposer l'API globalement
window.GameAPI = GameAPI;

console.log("🎮 Game API chargée et prête à l'emploi!");
