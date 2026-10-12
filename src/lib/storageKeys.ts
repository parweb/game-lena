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
} as const;

// Anciennes clés, lues uniquement par lib/migrateStorage
export const LEGACY_STORAGE_KEYS = {
  // Une clé par joueur : game-lena-challenge-progress-<userId>
  challengeProgressPrefix: "game-lena-challenge-progress-",
  // Un seul tableau pour tous les joueurs
  gameHistory: "game-lena-game-history",
} as const;
