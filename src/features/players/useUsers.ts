import { useMemo } from "react";
import type { User } from "../../types";
import {
  usersStore,
  selectedUserIdStore,
  sortByLastActivity,
} from "./usersStore";
import { useStore } from "../../lib/useStore";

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

// Un utilisateur par son id, toujours à jour ; null s'il n'existe pas
export function useUser(userId: string | undefined): User | null {
  const users = useStore(usersStore);
  return userId ? (users[userId] ?? null) : null;
}

// Nombre d'utilisateurs
export function useUserCount(): number {
  const users = useStore(usersStore);
  return Object.keys(users).length;
}
