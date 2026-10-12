// ============================================
// PRIMITIVE D'ÉTAT PERSISTANT
// ============================================
// Un store = une clé localStorage. La valeur lue est gardée en cache
// (même référence tant que rien ne change) pour useSyncExternalStore,
// et toute écriture notifie les abonnés.

export interface Store<T> {
  get(): T;
  set(value: T): void;
  update(updater: (current: T) => T): void;
  subscribe(listener: () => void): () => void;
}

export interface Codec<T> {
  parse(raw: string): T;
  // null = supprimer la clé
  serialize(value: T): string | null;
}

interface StoreOptions<T> {
  key: string;
  // Valeur quand rien n'est stocké ou que le contenu est illisible
  fallback: () => T;
  // JSON par défaut
  codec?: Codec<T>;
  // Refuser un contenu lisible mais qui n'a pas la forme attendue
  validate?: (value: unknown) => boolean;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Pour les clés qui contiennent une chaîne brute et non du JSON
export const stringCodec: Codec<string | null> = {
  parse: (raw) => raw,
  serialize: (value) => value,
};

const invalidators = new Set<() => void>();

// Oublier toutes les valeurs en cache (tests, ou stockage vidé ailleurs)
export function invalidateAllStores(): void {
  invalidators.forEach((invalidate) => invalidate());
}

export function createStore<T>({
  key,
  fallback,
  codec,
  validate,
}: StoreOptions<T>): Store<T> {
  const parse = codec?.parse ?? (JSON.parse as (raw: string) => T);
  const serialize = codec?.serialize ?? JSON.stringify;
  const listeners = new Set<() => void>();
  let cache: { value: T } | null = null;

  function read(): T {
    let raw: string | null;
    try {
      raw = localStorage.getItem(key);
    } catch {
      return fallback();
    }
    if (raw === null) return fallback();

    try {
      const value = parse(raw);
      if (validate && !validate(value)) throw new Error("forme inattendue");
      return value;
    } catch (error) {
      console.error(`Contenu illisible pour ${key}:`, error);
      // Garder une copie : la prochaine écriture remplacera le contenu
      try {
        localStorage.setItem(`${key}.corrupted`, raw);
      } catch {
        // ignore
      }
      return fallback();
    }
  }

  function invalidate(): void {
    cache = null;
    listeners.forEach((listener) => listener());
  }

  const store: Store<T> = {
    get() {
      if (!cache) cache = { value: read() };
      return cache.value;
    },

    set(value) {
      cache = { value };
      try {
        const serialized = serialize(value);
        if (serialized === null) {
          localStorage.removeItem(key);
        } else {
          localStorage.setItem(key, serialized);
        }
      } catch (error) {
        console.error(`Écriture impossible pour ${key}:`, error);
      }
      listeners.forEach((listener) => listener());
    },

    update(updater) {
      store.set(updater(store.get()));
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };

  invalidators.add(invalidate);

  // Écriture depuis un autre onglet ou depuis l'iframe d'un jeu
  if (typeof window !== "undefined") {
    window.addEventListener("storage", (event) => {
      if (event.key === key || event.key === null) invalidate();
    });
  }

  return store;
}
