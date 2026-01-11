import type { User } from '../types';
import { users as defaultUsers } from '../data';

// ============================================
// STORE CENTRALISÉ POUR LES UTILISATEURS
// ============================================
// Source unique de vérité pour tous les utilisateurs et leurs points
// Format: { userId: User }

const USERS_STORE_KEY = 'game-lena-users';
const SELECTED_USER_ID_KEY = 'game-lena-selected-user-id';

// Initialiser le store avec les utilisateurs par défaut
function initializeStore(): Record<string, User> {
  const store: Record<string, User> = {};
  defaultUsers.forEach(user => {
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
    console.error('Failed to load users from store:', error);
    return initializeStore();
  }
}

// Sauvegarder tous les utilisateurs dans localStorage
export function saveAllUsers(users: Record<string, User>): void {
  try {
    localStorage.setItem(USERS_STORE_KEY, JSON.stringify(users));
    // Notifier les composants du changement
    window.dispatchEvent(new Event('usersStoreUpdated'));
  } catch (error) {
    console.error('Failed to save users to store:', error);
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

// Ajouter des points à un utilisateur
export function addPointsToUser(userId: string, points: number): User | null {
  const users = loadAllUsers();
  const user = users[userId];

  if (!user) {
    console.error(`User ${userId} not found`);
    return null;
  }

  user.points = (user.points || 0) + points;
  saveAllUsers(users);

  return user;
}

// Obtenir tous les utilisateurs sous forme de tableau
export function getAllUsersArray(): User[] {
  const users = loadAllUsers();
  return Object.values(users);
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
    console.error('Failed to save selected user ID:', error);
  }
}

export function getSelectedUser(): User | null {
  const userId = getSelectedUserId();
  if (!userId) return null;
  return loadUser(userId);
}

// Mettre à jour le profil d'un utilisateur (nom et avatar)
export function updateUserProfile(userId: string, name: string, avatar: string): User | null {
  const users = loadAllUsers();
  const user = users[userId];

  if (!user) {
    console.error(`User ${userId} not found`);
    return null;
  }

  user.name = name;
  user.avatar = avatar;
  saveAllUsers(users);

  return user;
}

// Réinitialiser tous les points (utile pour debug/testing)
export function resetAllPoints(): void {
  const users = loadAllUsers();
  Object.values(users).forEach(user => {
    user.points = 0;
  });
  saveAllUsers(users);
}
