import { PlayerForm } from "./PlayerForm";

interface AddUserModalProps {
  onSave: (name: string, avatar: string, color: string) => void;
  onCancel: () => void;
}

export function AddUserModal({ onSave, onCancel }: AddUserModalProps) {
  return (
    <PlayerForm
      titleId="add-user-title"
      title="➕ Ajouter un joueur"
      subtitle="Crée ton nouvel avatar!"
      submitLabel="✅ Créer"
      previewDetail={
        <p className="text-lg font-bold text-gray-600 mt-1">⭐ 0 points</p>
      }
      autoFocus
      onSubmit={onSave}
      onCancel={onCancel}
    />
  );
}
