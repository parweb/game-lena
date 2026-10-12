import { useEffect, useRef } from "react";
import { UserSelection } from "../components/UserSelection";
import { useSelectedUser } from "../hooks/useUsers";
import { useStore } from "../hooks/useStore";
import { returnPathStore, selectUser } from "../store/usersStore";
import { useAppNavigate } from "../hooks/useAppNavigate";
import type { User } from "../types";

export function UserSelectionPage() {
  const go = useAppNavigate();
  const selectedUser = useSelectedUser();
  const returnPath = useStore(returnPathStore);
  const didMount = useRef(false);

  // Only redirect on initial mount if user is already selected
  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      if (selectedUser && !returnPath) {
        go("/games");
      }
    }
  }, [selectedUser, returnPath, go]);

  const handleSelectUser = (user: User) => {
    selectUser(user.id);

    // If there's a return path, go back there
    if (returnPath) {
      const path = returnPath;
      returnPathStore.set(null); // Clear return path
      go(path, { delay: 200 });
    } else {
      // Otherwise go to games
      go("/games", { delay: 200 });
    }
  };

  return (
    <UserSelection
      onSelectUser={handleSelectUser}
      onEditUser={(user) => go(`/edit-profile/${user.id}`, { delay: 100 })}
      onOpenParents={() => go("/parents", { delay: 100 })}
    />
  );
}
