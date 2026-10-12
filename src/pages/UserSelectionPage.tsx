import { useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import { UserSelection } from "../components/UserSelection";
import { useSelectedUser } from "../hooks/useUsers";
import { useStore } from "../hooks/useStore";
import { returnPathStore, selectUser } from "../store/usersStore";
import { navigateWithTransition } from "../utils/navigation";
import type { User } from "../types";

export function UserSelectionPage() {
  const navigate = useNavigate();
  const selectedUser = useSelectedUser();
  const returnPath = useStore(returnPathStore);
  const didMount = useRef(false);

  // Only redirect on initial mount if user is already selected
  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      if (selectedUser && !returnPath) {
        navigateWithTransition(navigate, "/games");
      }
    }
  }, [selectedUser, returnPath, navigate]);

  const handleSelectUser = (user: User) => {
    selectUser(user.id);

    // If there's a return path, go back there
    if (returnPath) {
      const path = returnPath;
      returnPathStore.set(null); // Clear return path
      navigateWithTransition(navigate, path);
    } else {
      // Otherwise go to games
      navigateWithTransition(navigate, "/games");
    }
  };

  return <UserSelection onSelectUser={handleSelectUser} />;
}
