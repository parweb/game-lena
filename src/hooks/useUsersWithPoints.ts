import { useState, useEffect } from 'react';
import { users as defaultUsers } from '../data';
import type { User } from '../types';

const USERS_POINTS_KEY = 'game-lena-users-points';

// Charger les points de tous les utilisateurs depuis le localStorage
function loadUsersPoints(): Record<string, number> {
  try {
    const stored = localStorage.getItem(USERS_POINTS_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    console.error('Failed to load users points:', error);
    return {};
  }
}

// Sauvegarder les points d'un utilisateur
export function saveUserPoints(userId: string, points: number) {
  try {
    const currentPoints = loadUsersPoints();
    currentPoints[userId] = points;
    localStorage.setItem(USERS_POINTS_KEY, JSON.stringify(currentPoints));
  } catch (error) {
    console.error('Failed to save user points:', error);
  }
}

// Hook pour obtenir les utilisateurs avec leurs points à jour
export function useUsersWithPoints(): User[] {
  const [users, setUsers] = useState<User[]>(defaultUsers);

  useEffect(() => {
    const pointsMap = loadUsersPoints();

    // Merger les points sauvegardés avec les utilisateurs par défaut
    const usersWithPoints = defaultUsers.map(user => ({
      ...user,
      points: pointsMap[user.id] ?? 0
    }));

    setUsers(usersWithPoints);

    // Écouter les changements de localStorage
    const handleStorageChange = () => {
      const updatedPointsMap = loadUsersPoints();
      const updatedUsers = defaultUsers.map(user => ({
        ...user,
        points: updatedPointsMap[user.id] ?? 0
      }));
      setUsers(updatedUsers);
    };

    window.addEventListener('storage', handleStorageChange);

    // Custom event pour les mises à jour internes
    window.addEventListener('userPointsUpdated', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('userPointsUpdated', handleStorageChange);
    };
  }, []);

  return users;
}
