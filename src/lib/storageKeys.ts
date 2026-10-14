// Toutes les clés localStorage de l'application
export const STORAGE_KEYS = {
  users: "game-lena-users",
  selectedUserId: "game-lena-selected-user-id",
  returnPath: "game-lena-return-path",
  challenges: "game-lena-challenges",
  history: "game-lena-history",
  soundMuted: "game-lena-sound-muted",
  onboardingDone: "game-lena-onboarding-done",
  parentalPin: "game-lena-parental-pin",
  schemaVersion: "game-lena-schema-version",
  // Données des jeux, écrites par games/_kit/kit.js : game-lena-game:<jeu>:<joueur>:<nom>
  gameDataPrefix: "game-lena-game:",
  // Copie d'un contenu illisible ou réparé, gardée par lib/createStore : <clé>.corrupted
  corruptedSuffix: ".corrupted",
} as const;

// Joueur sous lequel le kit range les sauvegardes d'un jeu ouvert sans joueur
// sélectionné (jeu ouvert seul) : game-lena-game:<jeu>:invite:<nom>
export const GUEST_PLAYER_ID = "invite";

// Anciennes clés, lues uniquement par lib/migrateStorage
export const LEGACY_STORAGE_KEYS = {
  // Une clé par joueur : game-lena-challenge-progress-<userId>
  challengeProgressPrefix: "game-lena-challenge-progress-",
  // Un seul tableau pour tous les joueurs
  gameHistory: "game-lena-game-history",
} as const;
