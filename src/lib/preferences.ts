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

// Le code saisi ouvre-t-il l'espace parents ?
export function checkParentalPin(pin: string): boolean {
  return pin === getParentalPin();
}

// Changer le code de l'espace parents : 4 chiffres, sinon il est refusé
export function setParentalPin(pin: string): boolean {
  if (!/^\d{4}$/.test(pin)) return false;
  parentalPinStore.set(pin);
  return true;
}
