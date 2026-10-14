import { test, expect, describe, beforeEach, spyOn } from "bun:test";
import { installBrowserEnv } from "../../../test/browser-env";
import { dateKey, previousDateKey } from "../../lib/dates";
import {
  usersStore,
  selectedUserIdStore,
  loadUser,
  sortByLastActivity,
  selectUser,
  addStarsToUser,
  addUser,
  updateUserProfile,
  deleteUser,
  resetAllProgress,
  repairUsers,
  playerId,
  isGameDataOf,
} from "./usersStore";
import {
  claimChallengeReward,
  getChallengeData,
  recordStarsEarned,
} from "../progress/challengeStore";
import {
  addStarsToLastPlay,
  historyStore,
  recordGamePlay,
} from "../progress/gameHistoryStore";
import { GUEST_PLAYER_ID } from "../../lib/storageKeys";

beforeEach(installBrowserEnv);

// Le joueur sélectionné, relu dans les stores
const selectedUser = () => {
  const id = selectedUserIdStore.get();
  return id ? loadUser(id) : null;
};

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

  test("relit les étoiles déjà enregistrées au format existant", () => {
    localStorage.setItem(
      USERS_KEY,
      JSON.stringify({
        lena: {
          id: "lena",
          name: "LÉNA",
          avatar: "🦄",
          color: "#4169E1",
          stars: 150,
        },
      }),
    );
    expect(loadUser("lena")?.stars).toBe(150);
  });

  test("garde une copie d'un contenu illisible au lieu de le perdre", () => {
    localStorage.setItem(USERS_KEY, "{illisible");
    // L'erreur signalée est attendue : elle ne doit pas encombrer la sortie
    const logged = spyOn(console, "error").mockImplementation(() => {});
    expect(loadUser("lena")?.stars).toBe(0);
    expect(localStorage.getItem(`${USERS_KEY}.corrupted`)).toBe("{illisible");
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
  });

  test("trie par dernière activité", () => {
    const sorted = sortByLastActivity({
      a: {
        id: "a",
        name: "A",
        avatar: "",
        color: "",
        stars: 0,
        lastActivity: 1,
      },
      b: {
        id: "b",
        name: "B",
        avatar: "",
        color: "",
        stars: 0,
        lastActivity: 9,
      },
      c: { id: "c", name: "C", avatar: "", color: "", stars: 0 },
    });
    expect(sorted.map((user) => user.id)).toEqual(["b", "a", "c"]);
  });
});

describe("addStarsToUser", () => {
  test("ajoute les étoiles, enregistre et produit un nouvel objet", () => {
    const before = usersStore.get();
    const user = addStarsToUser("lena", 20);

    expect(user?.stars).toBe(20);
    expect(usersStore.get()).not.toBe(before);
    expect(before.lena?.stars).toBe(0);
    expect(JSON.parse(localStorage.getItem(USERS_KEY)!).lena.stars).toBe(20);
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

    const user = addStarsToUser("lena", 5);

    expect(user?.streakDays).toBe(4);
    expect(user?.lastPlayDate).toBe(today);
  });

  test("retourne null pour un utilisateur inconnu", () => {
    const logged = spyOn(console, "error").mockImplementation(() => {});
    expect(addStarsToUser("personne", 5)).toBeNull();
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
  });
});

describe("profils", () => {
  test("crée un utilisateur en majuscules avec 0 étoile", () => {
    const user = addUser("mila", "🐼", "#FF69B4");
    expect(user.name).toBe("MILA");
    expect(user.stars).toBe(0);
    expect(loadUser(user.id)).toEqual(user);
  });

  test("modifie le profil sans toucher aux étoiles", () => {
    addStarsToUser("lena", 40);
    const user = updateUserProfile("lena", "léna", "🚀");
    expect(user?.name).toBe("LÉNA");
    expect(user?.avatar).toBe("🚀");
    expect(user?.color).toBe("#4169E1");
    expect(user?.stars).toBe(40);
  });

  test("supprime un utilisateur et le désélectionne", () => {
    selectUser("noah");
    expect(deleteUser("noah")).toBe(true);
    expect(loadUser("noah")).toBeNull();
    expect(selectedUser()).toBeNull();
  });

  test("supprime aussi les défis et l'historique de l'utilisateur", () => {
    recordStarsEarned("noah", 20);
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
    expect(selectedUser()?.id).toBe("lena");
    expect(localStorage.getItem("game-lena-selected-user-id")).toBe("lena");
    expect(selectedUser()?.lastActivity).toBeGreaterThan(0);
  });

  test("désélectionne avec null", () => {
    selectUser("lena");
    selectUser(null);
    expect(selectedUser()).toBeNull();
    expect(localStorage.getItem("game-lena-selected-user-id")).toBeNull();
  });
});

describe("resetAllProgress", () => {
  test("remet les étoiles et les séries à zéro", () => {
    addStarsToUser("lena", 40);
    addStarsToUser("noah", 10);

    resetAllProgress();

    expect(loadUser("lena")?.stars).toBe(0);
    expect(loadUser("noah")?.stars).toBe(0);
    expect(loadUser("lena")?.streakDays).toBe(0);
    expect(loadUser("lena")?.lastPlayDate).toBeUndefined();
  });

  test("efface les défis de la semaine et leurs récompenses réclamées", () => {
    recordStarsEarned("lena", 30);
    claimChallengeReward("lena", "play-3-games");

    resetAllProgress();

    expect(getChallengeData("lena").starsEarned).toBe(0);
    expect(getChallengeData("lena").claimedRewards).toEqual([]);
  });

  test("garde les parties de l'historique, sans leurs étoiles", () => {
    recordGamePlay("lena", "memoire");
    addStarsToLastPlay("lena", "memoire", 12);

    resetAllProgress();

    expect(historyStore.get().lena?.map((play) => play.starsEarned)).toEqual([
      0,
    ]);
  });

  test("efface les sauvegardes des jeux, joueur invité compris, et les copies", () => {
    localStorage.setItem("game-lena-game:serpent:lena:bestStars", "45");
    localStorage.setItem(
      `game-lena-game:serpent:${GUEST_PLAYER_ID}:bestStars`,
      "12",
    );
    localStorage.setItem("game-lena-users.corrupted", "{illisible");
    localStorage.setItem("game-lena-parental-pin", "4321");

    resetAllProgress();

    expect(localStorage.getItem("game-lena-game:serpent:lena:bestStars")).toBe(
      null,
    );
    expect(
      localStorage.getItem(
        `game-lena-game:serpent:${GUEST_PLAYER_ID}:bestStars`,
      ),
    ).toBeNull();
    expect(localStorage.getItem("game-lena-users.corrupted")).toBeNull();
    expect(localStorage.getItem("game-lena-parental-pin")).toBe("4321");
  });
});

describe("série", () => {
  test("une récompense de défi ne prolonge pas la série", () => {
    const user = addStarsToUser("lena", 8, { played: false });
    expect(user?.stars).toBe(8);
    expect(user?.streakDays).toBeUndefined();
    expect(user?.lastPlayDate).toBeUndefined();
  });
});

describe("identifiant d'un joueur", () => {
  test("ne garde que des lettres sans accent, des chiffres et des tirets", () => {
    expect(playerId("ZOÉ: LA 2E", 7)).toBe("zoe-la-2e-7");
    expect(playerId("::", 7)).toBe("joueur-7");
  });

  test("un nouveau joueur n'a jamais de « : » dans son id", () => {
    expect(addUser("a:b", "🐼", "#FF69B4").id).not.toContain(":");
  });

  test("retrouve les sauvegardes d'un ancien joueur dont l'id contient « : »", () => {
    expect(
      isGameDataOf("game-lena-game:serpent:a:b-1:bestStars", "a:b-1"),
    ).toBe(true);
    expect(isGameDataOf("game-lena-game:serpent:a:b-1:bestStars", "a")).toBe(
      false,
    );
    expect(isGameDataOf("game-lena-game:serpent:b-1:bestStars", "a:b-1")).toBe(
      false,
    );
  });

  test("supprime les sauvegardes d'un joueur dont l'id contient « : »", () => {
    usersStore.update((users) => ({
      ...users,
      "a:b-1": { id: "a:b-1", name: "A:B", avatar: "🐼", color: "", stars: 0 },
    }));
    localStorage.setItem("game-lena-game:serpent:a:b-1:bestStars", "9");

    deleteUser("a:b-1");

    expect(
      localStorage.getItem("game-lena-game:serpent:a:b-1:bestStars"),
    ).toBeNull();
  });
});

describe("relecture", () => {
  test("ignore un joueur illisible et répare les champs faux", () => {
    expect(
      repairUsers({
        lena: {
          id: "autre",
          name: "LÉNA",
          avatar: "🦄",
          color: "#4169E1",
          stars: "beaucoup",
          streakDays: 2,
          lastPlayDate: "hier",
        },
        noah: { name: "" },
        mila: "MILA",
      }),
    ).toEqual({
      lena: {
        id: "lena",
        name: "LÉNA",
        avatar: "🦄",
        color: "#4169E1",
        stars: 0,
        streakDays: 2,
      },
    });
  });

  test("repart des joueurs par défaut s'il n'en reste aucun lisible", () => {
    localStorage.setItem(USERS_KEY, JSON.stringify({ lena: 3 }));
    const logged = spyOn(console, "error").mockImplementation(() => {});
    expect(Object.keys(usersStore.get())).toHaveLength(4);
    expect(localStorage.getItem(`${USERS_KEY}.corrupted`)).toBe('{"lena":3}');
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
  });
});

test("un champ simplement absent est complété sans laisser de copie", () => {
  localStorage.setItem(
    USERS_KEY,
    JSON.stringify({ noah: { id: "noah", name: "NOAH", avatar: "🚀" } }),
  );
  expect(loadUser("noah")?.stars).toBe(0);
  expect(localStorage.getItem(`${USERS_KEY}.corrupted`)).toBeNull();
});
