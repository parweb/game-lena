import { useSyncExternalStore } from "react";
import type { Store } from "../lib/createStore";

// Lire un store et se re-rendre à chaque changement
export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get);
}
