/**
 * Game Lena - Points API
 *
 * Ce fichier fournit une API simple pour communiquer avec l'application principale
 * et attribuer des points aux joueurs.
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
  _sendMessage(event, points, data = {}) {
    const message = {
      type: "GAME_EVENT",
      event: event,
      points: points,
      data: data,
    };

    // Envoyer le message au parent (l'application principale)
    window.parent.postMessage(message, window.location.origin);

    console.log("🎮 Game Event envoyé:", event, `+${points} points`, data);
  },

  /**
   * Notifie que le jeu a démarré
   * Points: 5 (déjà attribués automatiquement au chargement)
   */
  gameStarted() {
    this._sendMessage("GAME_STARTED", 5);
  },

  /**
   * Notifie que le jeu est terminé (victoire)
   * Points: 50
   */
  gameCompleted() {
    this._sendMessage("GAME_COMPLETED", 50);
  },

  /**
   * Notifie qu'un niveau a été complété
   * Points: 20
   * @param {number} level - Le numéro du niveau
   */
  levelCompleted(level) {
    this._sendMessage("LEVEL_COMPLETED", 20, { level });
  },

  /**
   * Notifie qu'un succès a été débloqué
   * Points: 30
   * @param {string} achievement - Le nom du succès
   */
  achievementUnlocked(achievement) {
    this._sendMessage("ACHIEVEMENT_UNLOCKED", 30, { achievement });
  },

  /**
   * Notifie qu'une action a été effectuée
   * Points: 2 (pour les petites actions répétitives)
   * @param {string} action - Le nom de l'action
   */
  actionPerformed(action) {
    this._sendMessage("ACTION_PERFORMED", 2, { action });
  },

  /**
   * Notifie qu'un objet a été collecté
   * Points: 10
   * @param {string} item - Le nom de l'objet
   */
  itemCollected(item) {
    this._sendMessage("ITEM_COLLECTED", 10, { item });
  },

  /**
   * Envoie un événement personnalisé avec des points personnalisés
   * @param {string} eventType - Le type d'événement (GAME_EVENT types)
   * @param {number} points - Le nombre de points à attribuer
   * @param {object} data - Données supplémentaires (optionnel)
   */
  customEvent(eventType, points, data = {}) {
    this._sendMessage(eventType, points, data);
  },
};

// Exposer l'API globalement
window.GameAPI = GameAPI;

console.log("🎮 Game API chargée et prête à l'emploi!");
