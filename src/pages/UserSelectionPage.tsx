import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { UserSelection } from '../components/UserSelection';
import { useUser } from '../context/UserContext';
import { navigateWithTransition } from '../utils/navigation';
import type { User } from '../types';

export function UserSelectionPage() {
  const navigate = useNavigate();
  const { selectedUser, setSelectedUser } = useUser();

  // If user already selected (from localStorage), redirect to games
  useEffect(() => {
    if (selectedUser) {
      navigateWithTransition(navigate, '/games');
    }
  }, [selectedUser, navigate]);

  const handleSelectUser = (user: User) => {
    // Update user in context (state) but don't put in URL
    setSelectedUser(user);
    // Navigate to /games
    navigateWithTransition(navigate, '/games');
  };

  return <UserSelection onSelectUser={handleSelectUser} />;
}
