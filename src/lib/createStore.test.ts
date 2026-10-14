import { test, expect, describe, beforeEach, spyOn } from "bun:test";
import { installBrowserEnv } from "../../test/browser-env";
import { createStore, isRecord, stringCodec } from "./createStore";

beforeEach(installBrowserEnv);

describe("createStore", () => {
  test("retourne la valeur par défaut quand rien n'est stocké", () => {
    const store = createStore({ key: "t-vide", fallback: () => ({ n: 1 }) });
    expect(store.get()).toEqual({ n: 1 });
    expect(localStorage.getItem("t-vide")).toBeNull();
  });

  test("lit ce qui est déjà stocké", () => {
    localStorage.setItem("t-lu", JSON.stringify({ n: 7 }));
    const store = createStore({ key: "t-lu", fallback: () => ({ n: 1 }) });
    expect(store.get()).toEqual({ n: 7 });
  });

  test("garde la même référence tant que rien ne change", () => {
    localStorage.setItem("t-ref", JSON.stringify({ n: 7 }));
    const store = createStore({ key: "t-ref", fallback: () => ({ n: 1 }) });
    expect(store.get()).toBe(store.get());
  });

  test("écrit, met à jour et notifie les abonnés", () => {
    const store = createStore({ key: "t-ecrit", fallback: () => 0 });
    let calls = 0;
    const unsubscribe = store.subscribe(() => calls++);

    store.set(3);
    store.update((n) => n + 1);

    expect(store.get()).toBe(4);
    expect(localStorage.getItem("t-ecrit")).toBe("4");
    expect(calls).toBe(2);

    unsubscribe();
    store.set(9);
    expect(calls).toBe(2);
  });

  test("sauve une copie d'un contenu illisible et repart de la valeur par défaut", () => {
    localStorage.setItem("t-casse", "{pas du json");
    const store = createStore({ key: "t-casse", fallback: () => ({ n: 1 }) });
    // L'erreur signalée est attendue : elle ne doit pas encombrer la sortie
    const logged = spyOn(console, "error").mockImplementation(() => {});

    expect(store.get()).toEqual({ n: 1 });
    expect(localStorage.getItem("t-casse.corrupted")).toBe("{pas du json");
    expect(logged).toHaveBeenCalledTimes(1);
    logged.mockRestore();
  });

  test("traite un contenu de la mauvaise forme comme illisible", () => {
    localStorage.setItem("t-forme", "[1, 2]");
    const store = createStore<Record<string, unknown>>({
      key: "t-forme",
      fallback: () => ({}),
      validate: isRecord,
    });
    const logged = spyOn(console, "error").mockImplementation(() => {});

    expect(store.get()).toEqual({});
    expect(localStorage.getItem("t-forme.corrupted")).toBe("[1, 2]");
    expect(logged).toHaveBeenCalledTimes(1);
    logged.mockRestore();
  });
});

describe("stringCodec", () => {
  test("lit et écrit une chaîne brute, et supprime la clé pour null", () => {
    localStorage.setItem("t-chaine", "lena");
    const store = createStore<string | null>({
      key: "t-chaine",
      fallback: () => null,
      codec: stringCodec,
    });

    expect(store.get()).toBe("lena");
    store.set("noah");
    expect(localStorage.getItem("t-chaine")).toBe("noah");
    store.set(null);
    expect(localStorage.getItem("t-chaine")).toBeNull();
    expect(store.get()).toBeNull();
  });
});

describe("repair", () => {
  test("rend la valeur réparée et garde une copie de l'originale", () => {
    localStorage.setItem("t-repare", JSON.stringify({ a: 1, b: "x" }));
    const store = createStore<Record<string, number>>({
      key: "t-repare",
      fallback: () => ({}),
      repair: (value, damaged) =>
        Object.fromEntries(
          Object.entries(value as Record<string, unknown>).filter(([, n]) => {
            if (typeof n === "number") return true;
            damaged();
            return false;
          }),
        ) as Record<string, number>,
    });
    const logged = spyOn(console, "error").mockImplementation(() => {});

    expect(store.get()).toEqual({ a: 1 });
    expect(localStorage.getItem("t-repare.corrupted")).toBe('{"a":1,"b":"x"}');
    logged.mockRestore();
  });

  test("ne garde pas de copie quand rien n'est à réparer", () => {
    localStorage.setItem("t-intact", JSON.stringify({ a: 1 }));
    const store = createStore<Record<string, number>>({
      key: "t-intact",
      fallback: () => ({}),
      repair: (value) => value as Record<string, number>,
    });

    expect(store.get()).toEqual({ a: 1 });
    expect(localStorage.getItem("t-intact.corrupted")).toBeNull();
  });

  test("repart de la valeur par défaut quand rien n'est récupérable", () => {
    localStorage.setItem("t-perdu", JSON.stringify({ a: "x" }));
    const store = createStore<Record<string, number>>({
      key: "t-perdu",
      fallback: () => ({ z: 0 }),
      repair: () => null,
    });
    const logged = spyOn(console, "error").mockImplementation(() => {});

    expect(store.get()).toEqual({ z: 0 });
    expect(localStorage.getItem("t-perdu.corrupted")).toBe('{"a":"x"}');
    logged.mockRestore();
  });
});
