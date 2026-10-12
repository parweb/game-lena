import { useParams } from "react-router-dom";
import { useEffect } from "react";
import { ProfileEditor } from "../components/ProfileEditor";
import { updateUserProfile, loadUser, deleteUser } from "../store/usersStore";
import { useAppNavigate } from "../hooks/useAppNavigate";
import { playWhooshSound } from "../utils/sounds";

export function ProfileEditorPage() {
  const go = useAppNavigate();
  const { userId } = useParams<{ userId: string }>();

  // Charger l'utilisateur depuis le store avec l'ID de l'URL
  const user = userId ? loadUser(userId) : null;

  // Si pas d'utilisateur trouvé, retour à la sélection
  useEffect(() => {
    if (!user) {
      go("/");
    }
  }, [user, go]);

  if (!user) {
    return null;
  }

  const handleSave = (name: string, avatar: string, color: string) => {
    // Mettre à jour dans le store
    updateUserProfile(user.id, name, avatar, color);

    // Retour à la sélection
    playWhooshSound();
    go("/", { delay: 100 });
  };

  const handleDelete = () => {
    // Supprimer l'utilisateur du store
    deleteUser(user.id);

    // Retour à la sélection
    playWhooshSound();
    go("/", { delay: 100 });
  };

  const handleCancel = () => {
    playWhooshSound();
    go("/", { delay: 100 });
  };

  return (
    <ProfileEditor
      user={user}
      onSave={handleSave}
      onCancel={handleCancel}
      onDelete={handleDelete}
    />
  );
}
