import { useNavigate } from 'react-router-dom';
import { UserSelection } from '../components/UserSelection';
import { navigateWithTransition } from '../utils/navigation';
import type { User } from '../types';

export function UserSelectionPage() {
  const navigate = useNavigate();

  const handleSelectUser = (user: User) => {
    navigateWithTransition(navigate, `/games/${user.id}`);
  };

  return <UserSelection onSelectUser={handleSelectUser} />;
}
