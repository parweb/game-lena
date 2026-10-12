// Faux environnement navigateur pour tester les stores avec bun test :
// un localStorage en mémoire et un window qui sait dispatcher des events.

import { invalidateAllStores } from "../src/lib/createStore";

class MemoryStorage implements Storage {
  private items = new Map<string, string>();

  get length(): number {
    return this.items.size;
  }

  clear(): void {
    this.items.clear();
  }

  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.items.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.items.delete(key);
  }

  setItem(key: string, value: string): void {
    this.items.set(key, String(value));
  }
}

// À appeler dans un beforeEach : repart d'un stockage vide
export function installBrowserEnv(): void {
  Object.assign(globalThis, {
    localStorage: new MemoryStorage(),
    window: globalThis,
  });
  invalidateAllStores();
}
