import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { UserSelection } from '../components/UserSelection';
import { useUser } from '../context/UserContext';
import { navigateWithTransition } from '../utils/navigation';
import type { User } from '../types';

export function UserSelectionPage() {
  const navigate = useNavigate();
  const { selectedUser, setSelectedUser, returnPath, setReturnPath } = useUser();

  // If user already selected (from localStorage) and no returnPath, redirect to games
  useEffect(() => {
    if (selectedUser && !returnPath) {
      navigateWithTransition(navigate, '/games');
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
      navigateWithTransition(navigate, '/games');
    }
  };

  return <UserSelection onSelectUser={handleSelectUser} />;
}
