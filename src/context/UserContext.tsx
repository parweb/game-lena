import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { User } from '../types';
import { saveUserPoints } from '../hooks/useUsersWithPoints';

interface UserContextType {
  selectedUser: User | null;
  setSelectedUser: (user: User | null) => void;
  returnPath: string | null;
  setReturnPath: (path: string | null) => void;
  addPoints: (points: number, reason?: string) => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

const STORAGE_KEY = 'game-lena-selected-user';
const RETURN_PATH_KEY = 'game-lena-return-path';

// Load user from localStorage
function loadUserFromStorage(): User | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch (error) {
    console.error('Failed to load user from localStorage:', error);
    return null;
  }
}

// Save user to localStorage
function saveUserToStorage(user: User | null) {
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch (error) {
    console.error('Failed to save user to localStorage:', error);
  }
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [selectedUser, setSelectedUser] = useState<User | null>(loadUserFromStorage);
  const [returnPath, setReturnPath] = useState<string | null>(() => {
    try {
      return localStorage.getItem(RETURN_PATH_KEY);
    } catch {
      return null;
    }
  });

  const addPoints = (points: number, reason?: string) => {
    if (selectedUser) {
      const updatedUser = { ...selectedUser, points: selectedUser.points + points };
      setSelectedUser(updatedUser);

      // Sauvegarder les points dans le localStorage global
      saveUserPoints(selectedUser.id, updatedUser.points);

      // Dispatch custom events for animations/notifications
      window.dispatchEvent(new CustomEvent('pointsEarned', {
        detail: { points, reason, totalPoints: updatedUser.points }
      }));

      // Notify other components that points were updated
      window.dispatchEvent(new Event('userPointsUpdated'));
    }
  };

  // Save to localStorage whenever selectedUser changes
  useEffect(() => {
    saveUserToStorage(selectedUser);
  }, [selectedUser]);

  // Save returnPath to localStorage
  useEffect(() => {
    try {
      if (returnPath) {
        localStorage.setItem(RETURN_PATH_KEY, returnPath);
      } else {
        localStorage.removeItem(RETURN_PATH_KEY);
      }
    } catch (error) {
      console.error('Failed to save return path:', error);
    }
  }, [returnPath]);

  return (
    <UserContext.Provider value={{ selectedUser, setSelectedUser, returnPath, setReturnPath, addPoints }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}
