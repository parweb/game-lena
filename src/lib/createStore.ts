import { STORAGE_KEYS } from "./storageKeys";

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
  // Réparer un contenu de la bonne forme dont certaines entrées sont fausses :
  // rendre la valeur corrigée (entrées invalides retirées, champs faux
  // remplacés), ou null si rien n'est récupérable. `damaged` signale ce qui a
  // été retiré ou remplacé : l'original est alors copié sous <clé>.corrupted.
  // Un champ simplement absent, complété par sa valeur par défaut, n'est pas
  // un dommage.
  repair?: (value: unknown, damaged: () => void) => T | null;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Un champ relu, pour une fonction `repair` : sa valeur si elle est valide,
 * `fallback` si elle est absente, et `fallback` en signalant le dommage si
 * elle est là mais fausse.
 */
export function readField<T, F = T>(
  value: unknown,
  isValid: (value: unknown) => value is T,
  fallback: F,
  damaged: () => void,
): T | F {
  if (isValid(value)) return value;
  if (value !== undefined) damaged();
  return fallback;
}

// Un nombre positif ou nul (étoiles, compteur, horodatage)
export function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

// Une liste de chaînes ; ses éléments qui n'en sont pas sont retirés
export function readStrings(value: unknown, damaged: () => void): string[] {
  const list = readField(value, Array.isArray, [], damaged);
  const strings = list.filter(
    (item): item is string => typeof item === "string",
  );
  if (strings.length !== list.length) damaged();
  return strings;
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

// Copie gardée d'un contenu illisible ou réparé : <clé>.corrupted
export function corruptedKey(key: string): string {
  return `${key}${STORAGE_KEYS.corruptedSuffix}`;
}

// Garder une copie du contenu brut avant qu'une écriture ne le remplace
function keepCopy(key: string, raw: string): void {
  try {
    localStorage.setItem(corruptedKey(key), raw);
  } catch {
    // stockage plein ou indisponible : tant pis pour la copie
  }
}

export function createStore<T>({
  key,
  fallback,
  codec,
  validate,
  repair,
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
      if (!repair) return value;
      let damaged = false;
      const repaired = repair(value, () => {
        damaged = true;
      });
      if (repaired === null) throw new Error("aucune entrée valide");
      if (damaged) {
        console.error(`Entrées invalides ignorées ou réparées pour ${key}`);
        keepCopy(key, raw);
      }
      return repaired;
    } catch (error) {
      console.error(`Contenu illisible pour ${key} :`, error);
      // Garder une copie : la prochaine écriture remplacera le contenu
      keepCopy(key, raw);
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
