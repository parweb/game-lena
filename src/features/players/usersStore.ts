import type { User } from "../../types";
import { users as defaultUsers } from "./defaultUsers";
import {
  createStore,
  isCount,
  isRecord,
  readField,
  stringCodec,
} from "../../lib/createStore";
import { STORAGE_KEYS } from "../../lib/storageKeys";
import { dateKey } from "../../lib/dates";
import { nextStreak } from "../progress/streak";
import {
  deleteChallengeData,
  resetAllChallenges,
} from "../progress/challengeStore";
import {
  clearHistoryStars,
  deleteGameHistory,
} from "../progress/gameHistoryStore";

// ============================================
// STORE CENTRALISÉ POUR LES UTILISATEURS
// ============================================
// Source unique de vérité pour tous les utilisateurs et leurs étoiles
// Format : { userId: User }

type UsersById = Record<string, User>;

const isText = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

const isDateKey = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

// Un joueur réparé champ par champ ; null s'il n'a pas de prénom
function repairUser(
  id: string,
  value: unknown,
  damaged: () => void,
): User | null {
  if (!isRecord(value) || !isText(value.name)) return null;
  if (value.id !== undefined && value.id !== id) damaged();
  const user: User = {
    ...value,
    id,
    name: value.name,
    avatar: readField(value.avatar, isText, "🎮", damaged),
    color: readField(value.color, isText, "#FF69B4", damaged),
    stars: readField(value.stars, isCount, 0, damaged),
    lastActivity: readField(value.lastActivity, isCount, undefined, damaged),
    streakDays: readField(value.streakDays, isCount, undefined, damaged),
    lastPlayDate: readField(value.lastPlayDate, isDateKey, undefined, damaged),
  };
  // Pas de champ facultatif à undefined : la valeur relue reste celle écrite
  for (const field of ["lastActivity", "streakDays", "lastPlayDate"] as const) {
    if (user[field] === undefined) delete user[field];
  }
  return user;
}

// Garder chaque joueur lisible, ignorer les autres ; null s'il n'en reste aucun
export function repairUsers(
  value: unknown,
  damaged: () => void = () => {},
): UsersById | null {
  if (!isRecord(value)) return null;
  const repaired: UsersById = {};
  for (const [id, raw] of Object.entries(value)) {
    const user = repairUser(id, raw, damaged);
    if (user) repaired[id] = user;
    else damaged();
  }
  return Object.keys(repaired).length > 0 ? repaired : null;
}

export const usersStore = createStore<UsersById>({
  key: STORAGE_KEYS.users,
  // Première utilisation : les utilisateurs par défaut
  fallback: () =>
    Object.fromEntries(defaultUsers.map((user) => [user.id, { ...user }])),
  validate: isRecord,
  repair: repairUsers,
});

export const selectedUserIdStore = createStore<string | null>({
  key: STORAGE_KEYS.selectedUserId,
  fallback: () => null,
  codec: stringCodec,
});

// Modifier un utilisateur ; retourne sa nouvelle version, ou null s'il n'existe pas
function updateUser(userId: string, change: (user: User) => User): User | null {
  const user = usersStore.get()[userId];

  if (!user) {
    console.error(`Joueur ${userId} introuvable`);
    return null;
  }

  const updated = change(user);
  usersStore.update((users) => ({ ...users, [userId]: updated }));
  return updated;
}

// Charger un utilisateur spécifique
export function loadUser(userId: string): User | null {
  return usersStore.get()[userId] ?? null;
}

// Trier les utilisateurs par dernière activité (plus récent en premier)
export function sortByLastActivity(users: UsersById): User[] {
  return Object.values(users).sort(
    (a, b) => (b.lastActivity || 0) - (a.lastActivity || 0),
  );
}

// ============================================
// UTILISATEUR SÉLECTIONNÉ
// ============================================

// Page où revenir une fois un joueur choisi : retenue par la garde
// RequireUser quand une page demande un joueur et qu'il n'y en a pas
export const returnPathStore = createStore<string | null>({
  key: STORAGE_KEYS.returnPath,
  fallback: () => null,
  codec: stringCodec,
});

// Au démarrage, un chemin de retour vient d'une visite précédente qui ne
// l'a pas utilisé : il ne doit pas décider de la page où mène le prochain choix
export function forgetReturnPath(): void {
  returnPathStore.set(null);
}

// Sélectionner un utilisateur (null pour désélectionner)
export function selectUser(userId: string | null): void {
  selectedUserIdStore.set(userId);

  // Mettre à jour la dernière activité
  if (userId) {
    updateUser(userId, (user) => ({ ...user, lastActivity: Date.now() }));
  }
}

// ============================================
// MODIFICATIONS
// ============================================

// Ajouter des étoiles à un utilisateur. `played` : elles viennent d'un jeu,
// et la journée compte pour la série ; une récompense de défi ne la prolonge pas.
export function addStarsToUser(
  userId: string,
  stars: number,
  { played = true }: { played?: boolean } = {},
): User | null {
  return updateUser(userId, (user) => {
    const updated = {
      ...user,
      stars: (user.stars || 0) + stars,
      lastActivity: Date.now(),
    };
    if (!played) return updated;
    const todayStr = dateKey();
    return {
      ...updated,
      streakDays: nextStreak(user.lastPlayDate, user.streakDays, todayStr),
      lastPlayDate: todayStr,
    };
  });
}

// Le prénom tel qu'il est enregistré et affiché : en majuscules
function formatName(name: string): string {
  return name.trim().toUpperCase();
}

// Identifiant d'un nouveau joueur : lettres, chiffres et tirets seulement. Il
// entre dans les clés des sauvegardes des jeux (game-lena-game:<jeu>:<joueur>:<nom>),
// où un « : » brouillerait la lecture.
export function playerId(name: string, now = Date.now()): string {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "joueur"}-${now}`;
}

// Ajouter un nouvel utilisateur
export function addUser(name: string, avatar: string, color: string): User {
  const formattedName = formatName(name);
  const id = playerId(formattedName);

  const newUser: User = {
    id,
    name: formattedName,
    avatar,
    color,
    stars: 0,
    lastActivity: Date.now(),
  };

  usersStore.update((users) => ({ ...users, [id]: newUser }));

  return newUser;
}

// Mettre à jour le profil d'un utilisateur (nom, avatar et couleur)
export function updateUserProfile(
  userId: string,
  name: string,
  avatar: string,
  color?: string,
): User | null {
  return updateUser(userId, (user) => ({
    ...user,
    name: formatName(name),
    avatar,
    color: color || user.color,
    lastActivity: Date.now(),
  }));
}

// Toutes les clés localStorage qui vérifient `matches`
function storedKeys(matches: (key: string) => boolean): string[] {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key !== null && matches(key)) keys.push(key);
  }
  return keys;
}

/**
 * Une sauvegarde de jeu appartient-elle à ce joueur ?
 * La clé est game-lena-game:<jeu>:<joueur>:<nom>. Ni l'id d'un jeu ni le nom
 * d'une sauvegarde ne contiennent de « : » : le joueur est tout ce qui reste
 * entre les deux, même un ancien id qui en contiendrait.
 */
export function isGameDataOf(key: string, userId: string): boolean {
  const prefix = STORAGE_KEYS.gameDataPrefix;
  if (!key.startsWith(prefix)) return false;
  const rest = key.slice(prefix.length);
  const afterGame = rest.indexOf(":");
  const beforeName = rest.lastIndexOf(":");
  return (
    afterGame >= 0 &&
    beforeName > afterGame &&
    rest.slice(afterGame + 1, beforeName) === userId
  );
}

// Supprimer les données que les jeux ont enregistrées pour un utilisateur
function deleteGameData(userId: string): void {
  storedKeys((key) => isGameDataOf(key, userId)).forEach((key) =>
    localStorage.removeItem(key),
  );
}

// Supprimer un utilisateur
export function deleteUser(userId: string): boolean {
  const users = usersStore.get();

  if (!users[userId]) {
    console.error(`User ${userId} not found`);
    return false;
  }

  // Empêcher la suppression du dernier utilisateur
  if (Object.keys(users).length <= 1) {
    return false;
  }

  const { [userId]: _deleted, ...remaining } = users;
  usersStore.set(remaining);

  // Ses défis, son historique et ses sauvegardes de jeux partent avec lui
  deleteChallengeData(userId);
  deleteGameHistory(userId);
  deleteGameData(userId);

  // Si c'était l'utilisateur sélectionné, le désélectionner
  if (selectedUserIdStore.get() === userId) {
    selectedUserIdStore.set(null);
  }

  return true;
}

/**
 * Remettre à zéro la progression de tous les joueurs : leurs étoiles et leurs
 * séries, les défis de la semaine (étoiles, récompenses réclamées), les
 * étoiles de l'historique (les parties restent) et tout ce que les jeux ont
 * enregistré (records, collections), joueur invité compris. Les copies de
 * contenus illisibles (<clé>.corrupted) partent avec.
 */
export function resetAllProgress(): void {
  usersStore.update((users) =>
    Object.fromEntries(
      Object.entries(users).map(([id, user]) => {
        const { lastPlayDate: _forgotten, ...rest } = user;
        return [id, { ...rest, stars: 0, streakDays: 0 }];
      }),
    ),
  );
  resetAllChallenges();
  clearHistoryStars();
  storedKeys(
    (key) =>
      key.startsWith(STORAGE_KEYS.gameDataPrefix) ||
      key.endsWith(STORAGE_KEYS.corruptedSuffix),
  ).forEach((key) => localStorage.removeItem(key));
}
