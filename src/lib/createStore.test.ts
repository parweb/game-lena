import { test, expect, describe, beforeEach } from "bun:test";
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

    expect(store.get()).toEqual({ n: 1 });
    expect(localStorage.getItem("t-casse.corrupted")).toBe("{pas du json");
  });

  test("traite un contenu de la mauvaise forme comme illisible", () => {
    localStorage.setItem("t-forme", "[1, 2]");
    const store = createStore<Record<string, unknown>>({
      key: "t-forme",
      fallback: () => ({}),
      validate: isRecord,
    });

    expect(store.get()).toEqual({});
    expect(localStorage.getItem("t-forme.corrupted")).toBe("[1, 2]");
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
