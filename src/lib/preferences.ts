import { createStore, stringCodec } from "./createStore";
import { STORAGE_KEYS } from "./storageKeys";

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

const DEFAULT_PARENTAL_PIN = "1234";

const parentalPinStore = createStore<string | null>({
  key: STORAGE_KEYS.parentalPin,
  fallback: () => null,
  codec: stringCodec,
});

export function getParentalPin(): string {
  return parentalPinStore.get() || DEFAULT_PARENTAL_PIN;
}
