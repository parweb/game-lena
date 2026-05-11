import { useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import { UserSelection } from "../components/UserSelection";
import { useUser } from "../context/UserContext";
import { navigateWithTransition } from "../utils/navigation";
import type { User } from "../types";

export function UserSelectionPage() {
  const navigate = useNavigate();
  const { selectedUser, setSelectedUser, returnPath, setReturnPath } =
    useUser();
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
    // Update user in context
    setSelectedUser(user);

    // If there's a return path, go back there
    if (returnPath) {
      const path = returnPath;
      setReturnPath(null); // Clear return path
      navigateWithTransition(navigate, path);
    } else {
      // Otherwise go to games
      navigateWithTransition(navigate, "/games");
    }
  };

  return <UserSelection onSelectUser={handleSelectUser} />;
}
