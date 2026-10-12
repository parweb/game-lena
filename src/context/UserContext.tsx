import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import type { ReactNode } from "react";
import type { User } from "../types";
import {
  getSelectedUserId,
  setSelectedUserId,
  getSelectedUser,
  updateUserActivity,
} from "../store/usersStore";

interface UserContextType {
  selectedUser: User | null;
  setSelectedUser: (user: User | null) => void;
  returnPath: string | null;
  setReturnPath: (path: string | null) => void;
  refreshUser: () => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

const RETURN_PATH_KEY = "game-lena-return-path";

export function UserProvider({ children }: { children: ReactNode }) {
  const [selectedUser, setSelectedUserState] = useState<User | null>(() => {
    return getSelectedUser();
  });

  const [returnPath, setReturnPath] = useState<string | null>(() => {
    try {
      return localStorage.getItem(RETURN_PATH_KEY);
    } catch {
      return null;
    }
  });

  // Rafraîchir l'utilisateur depuis le store
  const refreshUser = useCallback(() => {
    const userId = getSelectedUserId();
    if (userId) {
      const user = getSelectedUser();
      setSelectedUserState(user);
    }
  }, []);

  // Setter qui sauvegarde aussi l'ID dans le store
  const setSelectedUser = useCallback((user: User | null) => {
    setSelectedUserState(user);
    setSelectedUserId(user?.id || null);

    // Mettre à jour la dernière activité
    if (user?.id) {
      updateUserActivity(user.id);
    }
  }, []);

  // Écouter les changements du store (ex: autre onglet)
  useEffect(() => {
    const handleStoreUpdate = () => {
      refreshUser();
    };

    window.addEventListener("usersStoreUpdated", handleStoreUpdate);
    window.addEventListener("storage", handleStoreUpdate);

    return () => {
      window.removeEventListener("usersStoreUpdated", handleStoreUpdate);
      window.removeEventListener("storage", handleStoreUpdate);
    };
  }, [refreshUser]);

  // Sauvegarder returnPath
  useEffect(() => {
    try {
      if (returnPath) {
        localStorage.setItem(RETURN_PATH_KEY, returnPath);
      } else {
        localStorage.removeItem(RETURN_PATH_KEY);
      }
    } catch (error) {
      console.error("Failed to save return path:", error);
    }
  }, [returnPath]);

  // Mémoiser la valeur du contexte pour éviter les re-renders des consumers
  const value = useMemo(
    () => ({
      selectedUser,
      setSelectedUser,
      returnPath,
      setReturnPath,
      refreshUser,
    }),
    [
      selectedUser,
      setSelectedUser,
      returnPath,
      setReturnPath,
      refreshUser,
    ],
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}
