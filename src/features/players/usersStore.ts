import type { User } from "../../types";
import { users as defaultUsers } from "./defaultUsers";
import { createStore, isRecord, stringCodec } from "../../lib/createStore";
import { STORAGE_KEYS } from "../../lib/storageKeys";
import { dateKey } from "../../lib/dates";
import { nextStreak } from "../progress/streak";
import { deleteChallengeData } from "../progress/challengeStore";
import { deleteGameHistory } from "../progress/gameHistoryStore";

// ============================================
// STORE CENTRALISÉ POUR LES UTILISATEURS
// ============================================
// Source unique de vérité pour tous les utilisateurs et leurs points
// Format: { userId: User }

type UsersById = Record<string, User>;

export const usersStore = createStore<UsersById>({
  key: STORAGE_KEYS.users,
  // Première utilisation : les utilisateurs par défaut
  fallback: () =>
    Object.fromEntries(defaultUsers.map((user) => [user.id, { ...user }])),
  validate: isRecord,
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
    console.error(`User ${userId} not found`);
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

// Vérifier s'il reste plus d'un utilisateur
export function getUserCount(): number {
  return Object.keys(usersStore.get()).length;
}

// ============================================
// UTILISATEUR SÉLECTIONNÉ
// ============================================

// Page où revenir après avoir changé d'utilisateur
export const returnPathStore = createStore<string | null>({
  key: STORAGE_KEYS.returnPath,
  fallback: () => null,
  codec: stringCodec,
});

export function getSelectedUser(): User | null {
  const userId = selectedUserIdStore.get();
  return userId ? loadUser(userId) : null;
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

// Ajouter des points à un utilisateur
export function addPointsToUser(userId: string, points: number): User | null {
  return updateUser(userId, (user) => {
    const todayStr = dateKey();
    return {
      ...user,
      points: (user.points || 0) + points,
      lastActivity: Date.now(),
      // Mettre à jour le streak
      streakDays: nextStreak(user.lastPlayDate, user.streakDays, todayStr),
      lastPlayDate: todayStr,
    };
  });
}

// Ajouter un nouvel utilisateur
export function addUser(name: string, avatar: string, color: string): User {
  // Forcer le nom en majuscules
  const upperName = name.toUpperCase();

  // Générer un ID unique basé sur le nom et un timestamp
  const id = `${upperName.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`;

  const newUser: User = {
    id,
    name: upperName,
    avatar,
    color,
    points: 0,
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
    name: name.toUpperCase(),
    avatar,
    color: color || user.color,
    lastActivity: Date.now(),
  }));
}

// Supprimer les données que les jeux ont enregistrées pour un utilisateur
function deleteGameData(userId: string): void {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const [prefix, , owner] = key?.split(":") ?? [];
    if (`${prefix}:` === STORAGE_KEYS.gameDataPrefix && owner === userId) {
      keys.push(key!);
    }
  }
  keys.forEach((key) => localStorage.removeItem(key));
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

// Remettre à zéro les points et les séries de tous les utilisateurs
export function resetAllProgress(): void {
  usersStore.update((users) =>
    Object.fromEntries(
      Object.entries(users).map(([id, user]) => [
        id,
        { ...user, points: 0, streakDays: 0, lastPlayDate: undefined },
      ]),
    ),
  );
}
