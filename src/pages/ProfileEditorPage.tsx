import { useNavigate, useParams } from 'react-router-dom';
import { ProfileEditor } from '../components/ProfileEditor';
import { useUser } from '../context/UserContext';
import { updateUserProfile } from '../store/usersStore';
import { navigateWithTransition } from '../utils/navigation';
import { playWhooshSound } from '../utils/sounds';

export function ProfileEditorPage() {
  const navigate = useNavigate();
  const { userId } = useParams<{ userId: string }>();
  const { selectedUser, refreshUser } = useUser();

  // Si pas d'utilisateur ou mauvais ID, retour
  if (!selectedUser || selectedUser.id !== userId) {
    navigateWithTransition(navigate, '/');
    return null;
  }

  const handleSave = (name: string, avatar: string) => {
    // Mettre à jour dans le store
    updateUserProfile(selectedUser.id, name, avatar);

    // Rafraîchir l'utilisateur dans le contexte
    refreshUser();

    // Retour à la sélection
    playWhooshSound();
    setTimeout(() => navigateWithTransition(navigate, '/'), 100);
  };

  const handleCancel = () => {
    playWhooshSound();
    setTimeout(() => navigateWithTransition(navigate, '/'), 100);
  };

  return (
    <ProfileEditor
      user={selectedUser}
      onSave={handleSave}
      onCancel={handleCancel}
    />
  );
}
