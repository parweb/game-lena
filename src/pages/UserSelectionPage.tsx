import { useNavigate } from 'react-router-dom';
import { UserSelection } from '../components/UserSelection';
import { useUser } from '../context/UserContext';
import { navigateWithTransition } from '../utils/navigation';
import type { User } from '../types';

export function UserSelectionPage() {
  const navigate = useNavigate();
  const { setSelectedUser } = useUser();

  const handleSelectUser = (user: User) => {
    // Update user in context (state) but don't put in URL
    setSelectedUser(user);
    // Navigate to /games
    navigateWithTransition(navigate, '/games');
  };

  return <UserSelection onSelectUser={handleSelectUser} />;
}
