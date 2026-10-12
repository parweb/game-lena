import { createStore } from "../lib/createStore";
import { STORAGE_KEYS } from "../lib/storageKeys";

// ============================================
// PRÉFÉRENCES DE L'APPAREIL
// ============================================
// Réglages qui ne dépendent pas du joueur sélectionné

export const soundMutedStore = createStore<boolean>({
  key: STORAGE_KEYS.soundMuted,
  fallback: () => false,
});

export const onboardingDoneStore = createStore<boolean>({
  key: STORAGE_KEYS.onboardingDone,
  fallback: () => false,
});
