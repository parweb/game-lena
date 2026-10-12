import { useMemo } from "react";
import type { User } from "../types";
import {
  usersStore,
  selectedUserIdStore,
  sortByLastActivity,
} from "../store/usersStore";
import { useStore } from "../lib/useStore";

// Tous les utilisateurs, triés par dernière activité
export function useUsers(): User[] {
  const users = useStore(usersStore);
  return useMemo(() => sortByLastActivity(users), [users]);
}

// L'utilisateur sélectionné, toujours à jour
export function useSelectedUser(): User | null {
  const users = useStore(usersStore);
  const selectedUserId = useStore(selectedUserIdStore);
  return selectedUserId ? (users[selectedUserId] ?? null) : null;
}
