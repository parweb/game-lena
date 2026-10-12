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
import { selectUser } from "../store/usersStore";
import { useSelectedUser } from "../hooks/useUsers";
import { STORAGE_KEYS } from "../lib/storageKeys";

interface UserContextType {
  selectedUser: User | null;
  setSelectedUser: (user: User | null) => void;
  returnPath: string | null;
  setReturnPath: (path: string | null) => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const selectedUser = useSelectedUser();

  const [returnPath, setReturnPath] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.returnPath);
    } catch {
      return null;
    }
  });

  const setSelectedUser = useCallback((user: User | null) => {
    selectUser(user?.id ?? null);
  }, []);

  // Sauvegarder returnPath
  useEffect(() => {
    try {
      if (returnPath) {
        localStorage.setItem(STORAGE_KEYS.returnPath, returnPath);
      } else {
        localStorage.removeItem(STORAGE_KEYS.returnPath);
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
    }),
    [selectedUser, setSelectedUser, returnPath, setReturnPath],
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
