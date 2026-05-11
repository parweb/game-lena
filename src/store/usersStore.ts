import type { User } from "../types";
import { users as defaultUsers } from "../data";

// ============================================
// STORE CENTRALISÉ POUR LES UTILISATEURS
// ============================================
// Source unique de vérité pour tous les utilisateurs et leurs points
// Format: { userId: User }

const USERS_STORE_KEY = "game-lena-users";
const SELECTED_USER_ID_KEY = "game-lena-selected-user-id";

// Initialiser le store avec les utilisateurs par défaut
function initializeStore(): Record<string, User> {
  const store: Record<string, User> = {};
  defaultUsers.forEach((user) => {
    store[user.id] = { ...user };
  });
  return store;
}

// Charger tous les utilisateurs depuis localStorage
export function loadAllUsers(): Record<string, User> {
  try {
    const stored = localStorage.getItem(USERS_STORE_KEY);
    if (!stored) {
      // Première utilisation : initialiser avec les valeurs par défaut
      const initialStore = initializeStore();
      saveAllUsers(initialStore);
      return initialStore;
    }
    return JSON.parse(stored);
  } catch (error) {
    console.error("Failed to load users from store:", error);
    return initializeStore();
  }
}

// Sauvegarder tous les utilisateurs dans localStorage
export function saveAllUsers(users: Record<string, User>): void {
  try {
    localStorage.setItem(USERS_STORE_KEY, JSON.stringify(users));
    // Notifier les composants du changement
    window.dispatchEvent(new Event("usersStoreUpdated"));
  } catch (error) {
    console.error("Failed to save users to store:", error);
  }
}

// Charger un utilisateur spécifique
export function loadUser(userId: string): User | null {
  const users = loadAllUsers();
  return users[userId] || null;
}

// Sauvegarder un utilisateur spécifique
export function saveUser(user: User): void {
  const users = loadAllUsers();
  users[user.id] = user;
  saveAllUsers(users);
}

// Mettre à jour la dernière activité d'un utilisateur
export function updateUserActivity(userId: string): User | null {
  const users = loadAllUsers();
  const user = users[userId];

  if (!user) {
    console.error(`User ${userId} not found`);
    return null;
  }

  user.lastActivity = Date.now();
  saveAllUsers(users);

  return user;
}

// Mettre à jour le streak (série de jours consécutifs) d'un utilisateur
export function updateStreak(userId: string): User | null {
  const users = loadAllUsers();
  const user = users[userId];

  if (!user) {
    console.error(`User ${userId} not found`);
    return null;
  }

  const today = new Date();
  const todayStr = today.toISOString().split("T")[0]!; // YYYY-MM-DD

  if (user.lastPlayDate === todayStr) {
    // Déjà joué aujourd'hui, pas de changement
    return user;
  }

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split("T")[0]!;

  if (user.lastPlayDate === yesterdayStr) {
    // Joué hier → streak + 1
    user.streakDays = (user.streakDays || 1) + 1;
  } else {
    // Pas joué hier → reset à 1
    user.streakDays = 1;
  }

  user.lastPlayDate = todayStr;
  saveAllUsers(users);

  return user;
}

// Ajouter des points à un utilisateur
export function addPointsToUser(userId: string, points: number): User | null {
  const users = loadAllUsers();
  const user = users[userId];

  if (!user) {
    console.error(`User ${userId} not found`);
    return null;
  }

  user.points = (user.points || 0) + points;
  user.lastActivity = Date.now();

  // Mettre à jour le streak
  const today = new Date();
  const todayStr = today.toISOString().split("T")[0]!;

  if (user.lastPlayDate !== todayStr) {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split("T")[0]!;

    if (user.lastPlayDate === yesterdayStr) {
      user.streakDays = (user.streakDays || 1) + 1;
    } else {
      user.streakDays = 1;
    }
    user.lastPlayDate = todayStr;
  }

  saveAllUsers(users);

  return user;
}

// Obtenir tous les utilisateurs sous forme de tableau (triés par dernière activité)
export function getAllUsersArray(): User[] {
  const users = loadAllUsers();
  return Object.values(users).sort((a, b) => {
    const aActivity = a.lastActivity || 0;
    const bActivity = b.lastActivity || 0;
    return bActivity - aActivity; // Plus récent en premier
  });
}

// ============================================
// SELECTED USER ID
// ============================================

export function getSelectedUserId(): string | null {
  try {
    return localStorage.getItem(SELECTED_USER_ID_KEY);
  } catch {
    return null;
  }
}

export function setSelectedUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(SELECTED_USER_ID_KEY, userId);
    } else {
      localStorage.removeItem(SELECTED_USER_ID_KEY);
    }
  } catch (error) {
    console.error("Failed to save selected user ID:", error);
  }
}

export function getSelectedUser(): User | null {
  const userId = getSelectedUserId();
  if (!userId) return null;
  return loadUser(userId);
}

// Ajouter un nouvel utilisateur
export function addUser(name: string, avatar: string, color: string): User {
  const users = loadAllUsers();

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

  users[id] = newUser;
  saveAllUsers(users);

  return newUser;
}

// Mettre à jour le profil d'un utilisateur (nom, avatar et couleur)
export function updateUserProfile(
  userId: string,
  name: string,
  avatar: string,
  color?: string,
): User | null {
  const users = loadAllUsers();
  const user = users[userId];

  if (!user) {
    console.error(`User ${userId} not found`);
    return null;
  }

  user.name = name.toUpperCase();
  user.avatar = avatar;
  if (color) {
    user.color = color;
  }
  user.lastActivity = Date.now();
  saveAllUsers(users);

  return user;
}

// Vérifier s'il reste plus d'un utilisateur
export function getUserCount(): number {
  const users = loadAllUsers();
  return Object.keys(users).length;
}

// Supprimer un utilisateur
export function deleteUser(userId: string): boolean {
  const users = loadAllUsers();

  if (!users[userId]) {
    console.error(`User ${userId} not found`);
    return false;
  }

  // Empêcher la suppression du dernier utilisateur
  if (Object.keys(users).length <= 1) {
    return false;
  }

  delete users[userId];
  saveAllUsers(users);

  // Si c'était l'utilisateur sélectionné, le désélectionner
  if (getSelectedUserId() === userId) {
    setSelectedUserId(null);
  }

  return true;
}

// Réinitialiser tous les points (utile pour debug/testing)
export function resetAllPoints(): void {
  const users = loadAllUsers();
  Object.values(users).forEach((user) => {
    user.points = 0;
  });
  saveAllUsers(users);
}
