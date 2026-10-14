import { useState } from "react";
import type { User } from "../../types";
import { playClickSound, playHoverSound } from "../../lib/sounds";
import { useUserCount } from "./useUsers";
import { PlayerForm } from "./PlayerForm";

interface ProfileEditorProps {
  user: User;
  onSave: (name: string, avatar: string, color: string) => void;
  onCancel: () => void;
  // Suppression confirmée : la page demande alors le code parental
  onDelete?: () => void;
}

export function ProfileEditor({
  user,
  onSave,
  onCancel,
  onDelete,
}: ProfileEditorProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const isLastUser = useUserCount() <= 1;

  const handleDelete = () => {
    if (onDelete) {
      playClickSound();
      onDelete();
    }
  };

  return (
    <PlayerForm
      titleId="edit-profile-title"
      title="✏️ Modifier le profil"
      subtitle="Personnalise ton avatar !"
      submitLabel="✅ Sauvegarder"
      initial={user}
      onSubmit={onSave}
      onCancel={onCancel}
    >
      {/* Supprimer */}
      {onDelete && !showDeleteConfirm && (
        <button
          onClick={() => {
            if (isLastUser) return;
            playClickSound();
            setShowDeleteConfirm(true);
          }}
          onMouseEnter={playHoverSound}
          disabled={isLastUser}
          className={`w-full font-bold text-2xl py-4 px-8 rounded-full shadow-xl transform transition-all active:scale-95 ${
            isLastUser
              ? "bg-gray-300 text-gray-500 cursor-not-allowed"
              : "bg-red-500 text-white hover:scale-105 hover:bg-red-600"
          } font-display`}
        >
          {isLastUser
            ? "🔒 Dernier joueur (non supprimable)"
            : "🗑️ Supprimer le joueur"}
        </button>
      )}

      {/* Confirmation de la suppression */}
      {showDeleteConfirm && (
        <div className="bg-red-50 border-4 border-red-300 rounded-2xl p-6 animate-pop-in">
          <p className="text-2xl font-bold text-red-600 text-center mb-4">
            ⚠️ Supprimer {user.name} ?
          </p>
          <p className="text-lg text-red-500 text-center mb-6">
            Ses étoiles, ses défis, son historique et ses sauvegardes de jeux
            seront effacés. Le code parental sera demandé.
          </p>
          <div className="flex gap-4">
            <button
              onClick={() => setShowDeleteConfirm(false)}
              onMouseEnter={playHoverSound}
              className="flex-1 bg-gray-300 text-gray-700 font-bold text-xl py-3 px-6 rounded-full shadow-xl transform hover:scale-105 transition-all active:scale-95 font-display"
            >
              Non, garder
            </button>
            <button
              onClick={handleDelete}
              onMouseEnter={playHoverSound}
              className="flex-1 bg-red-500 text-white font-bold text-xl py-3 px-6 rounded-full shadow-xl transform hover:scale-105 transition-all active:scale-95 hover:bg-red-600 font-display"
            >
              Oui, supprimer
            </button>
          </div>
        </div>
      )}
    </PlayerForm>
  );
}
