import { useState, useEffect } from "react";
import type { User } from "../types";
import { getAllUsersArray } from "../store/usersStore";

/**
 * Hook pour obtenir tous les utilisateurs avec leurs points à jour
 * depuis le store centralisé
 */
export function useUsersWithPoints(): User[] {
  const [users, setUsers] = useState<User[]>(() => getAllUsersArray());

  useEffect(() => {
    const handleStoreUpdate = () => {
      setUsers(getAllUsersArray());
    };

    // Écouter les changements du store
    window.addEventListener("usersStoreUpdated", handleStoreUpdate);
    window.addEventListener("storage", handleStoreUpdate);

    return () => {
      window.removeEventListener("usersStoreUpdated", handleStoreUpdate);
      window.removeEventListener("storage", handleStoreUpdate);
    };
  }, []);

  return users;
}
