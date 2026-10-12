import { test, expect, describe, beforeEach } from "bun:test";
import { installBrowserEnv } from "../../../test/browser-env";
import { dateKey, previousDateKey } from "../../lib/dates";
import {
  usersStore,
  loadUser,
  sortByLastActivity,
  getSelectedUser,
  selectUser,
  addPointsToUser,
  addUser,
  updateUserProfile,
  deleteUser,
  resetAllProgress,
} from "./usersStore";
import { recordPointsEarned } from "../progress/challengeStore";
import { recordGamePlay } from "../progress/gameHistoryStore";

beforeEach(installBrowserEnv);

const USERS_KEY = "game-lena-users";

describe("lecture", () => {
  test("part des utilisateurs par défaut à la première utilisation", () => {
    expect(Object.keys(usersStore.get())).toEqual([
      "lena",
      "noah",
      "youenn",
      "lucca",
    ]);
  });

  test("relit les points déjà enregistrés au format existant", () => {
    localStorage.setItem(
      USERS_KEY,
      JSON.stringify({
        lena: {
          id: "lena",
          name: "LÉNA",
          avatar: "🦄",
          color: "#4169E1",
          points: 150,
        },
      }),
    );
    expect(loadUser("lena")?.points).toBe(150);
  });

  test("garde une copie d'un contenu illisible au lieu de le perdre", () => {
    localStorage.setItem(USERS_KEY, "{illisible");
    expect(loadUser("lena")?.points).toBe(0);
    expect(localStorage.getItem(`${USERS_KEY}.corrupted`)).toBe("{illisible");
  });

  test("trie par dernière activité", () => {
    const sorted = sortByLastActivity({
      a: {
        id: "a",
        name: "A",
        avatar: "",
        color: "",
        points: 0,
        lastActivity: 1,
      },
      b: {
        id: "b",
        name: "B",
        avatar: "",
        color: "",
        points: 0,
        lastActivity: 9,
      },
      c: { id: "c", name: "C", avatar: "", color: "", points: 0 },
    });
    expect(sorted.map((user) => user.id)).toEqual(["b", "a", "c"]);
  });
});

describe("addPointsToUser", () => {
  test("ajoute les points, enregistre et produit un nouvel objet", () => {
    const before = usersStore.get();
    const user = addPointsToUser("lena", 20);

    expect(user?.points).toBe(20);
    expect(usersStore.get()).not.toBe(before);
    expect(before.lena?.points).toBe(0);
    expect(JSON.parse(localStorage.getItem(USERS_KEY)!).lena.points).toBe(20);
  });

  test("prolonge la série quand le joueur a joué la veille", () => {
    const today = dateKey();
    usersStore.update((users) => ({
      ...users,
      lena: {
        ...users.lena!,
        streakDays: 3,
        lastPlayDate: previousDateKey(today),
      },
    }));

    const user = addPointsToUser("lena", 5);

    expect(user?.streakDays).toBe(4);
    expect(user?.lastPlayDate).toBe(today);
  });

  test("retourne null pour un utilisateur inconnu", () => {
    expect(addPointsToUser("personne", 5)).toBeNull();
  });
});

describe("profils", () => {
  test("crée un utilisateur en majuscules avec 0 point", () => {
    const user = addUser("mila", "🐼", "#FF69B4");
    expect(user.name).toBe("MILA");
    expect(user.points).toBe(0);
    expect(loadUser(user.id)).toEqual(user);
  });

  test("modifie le profil sans toucher aux points", () => {
    addPointsToUser("lena", 40);
    const user = updateUserProfile("lena", "léna", "🚀");
    expect(user?.name).toBe("LÉNA");
    expect(user?.avatar).toBe("🚀");
    expect(user?.color).toBe("#4169E1");
    expect(user?.points).toBe(40);
  });

  test("supprime un utilisateur et le désélectionne", () => {
    selectUser("noah");
    expect(deleteUser("noah")).toBe(true);
    expect(loadUser("noah")).toBeNull();
    expect(getSelectedUser()).toBeNull();
  });

  test("supprime aussi les défis et l'historique de l'utilisateur", () => {
    recordPointsEarned("noah", 20);
    recordGamePlay("noah", "memoire");
    recordGamePlay("lena", "pendu");

    deleteUser("noah");

    expect(localStorage.getItem("game-lena-challenges")).toBe("{}");
    expect(
      Object.keys(JSON.parse(localStorage.getItem("game-lena-history")!)),
    ).toEqual(["lena"]);
  });

  test("supprime aussi ce que les jeux ont enregistré pour l'utilisateur", () => {
    localStorage.setItem("game-lena-game:serpent:noah:bestScore", "120");
    localStorage.setItem("game-lena-game:serpent:lena:bestScore", "90");

    deleteUser("noah");

    expect(
      localStorage.getItem("game-lena-game:serpent:noah:bestScore"),
    ).toBeNull();
    expect(localStorage.getItem("game-lena-game:serpent:lena:bestScore")).toBe(
      "90",
    );
  });

  test("refuse de supprimer le dernier utilisateur", () => {
    deleteUser("noah");
    deleteUser("youenn");
    deleteUser("lucca");
    expect(deleteUser("lena")).toBe(false);
    expect(loadUser("lena")).not.toBeNull();
  });
});

describe("sélection", () => {
  test("retient l'utilisateur sélectionné et date son activité", () => {
    selectUser("lena");
    expect(getSelectedUser()?.id).toBe("lena");
    expect(localStorage.getItem("game-lena-selected-user-id")).toBe("lena");
    expect(getSelectedUser()?.lastActivity).toBeGreaterThan(0);
  });

  test("désélectionne avec null", () => {
    selectUser("lena");
    selectUser(null);
    expect(getSelectedUser()).toBeNull();
    expect(localStorage.getItem("game-lena-selected-user-id")).toBeNull();
  });
});

test("resetAllProgress remet les points et les séries à zéro", () => {
  addPointsToUser("lena", 40);
  addPointsToUser("noah", 10);

  resetAllProgress();

  expect(loadUser("lena")?.points).toBe(0);
  expect(loadUser("noah")?.points).toBe(0);
  expect(loadUser("lena")?.streakDays).toBe(0);
  expect(loadUser("lena")?.lastPlayDate).toBeUndefined();
});
