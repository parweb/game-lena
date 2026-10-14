import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { ProfileEditor } from "./ProfileEditor";
import { updateUserProfile, deleteUser } from "./usersStore";
import { useUser } from "./useUsers";
import { useAppNavigate } from "../../app/useAppNavigate";
import { playClickSound, playWhooshSound } from "../../lib/sounds";
import { checkParentalPin } from "../../lib/preferences";
import { PinPad } from "../parents/PinPad";

export function ProfileEditorPage() {
  const go = useAppNavigate();
  const { userId } = useParams<{ userId: string }>();
  const user = useUser(userId);
  // La suppression est confirmée : reste à saisir le code parental
  const [askingPin, setAskingPin] = useState(false);

  // Pas (ou plus) de joueur avec cet id : retour à la sélection
  useEffect(() => {
    if (!user) {
      go("/");
    }
  }, [user, go]);

  if (!user) {
    return null;
  }

  const handleSave = (name: string, avatar: string, color: string) => {
    updateUserProfile(user.id, name, avatar, color);
    playWhooshSound();
    go("/", { delay: 100 });
  };

  const handleCancel = () => {
    playWhooshSound();
    go("/", { delay: 100 });
  };

  // Supprimer un joueur efface tout ce qu'il a gagné : comme la remise à zéro,
  // c'est aux parents de le décider
  if (askingPin) {
    return (
      <div className="relative">
        <button
          onClick={() => {
            playClickSound();
            setAskingPin(false);
          }}
          className="absolute top-6 left-6 z-10 bg-white/80 backdrop-blur-sm rounded-full p-3 shadow-lg hover:scale-110 transition-transform active:scale-95"
          title="Annuler"
          aria-label="Annuler"
        >
          <span className="text-2xl" aria-hidden="true">
            ⬅️
          </span>
        </button>
        <PinPad
          title={`🔒 Supprimer ${user.name}`}
          subtitle="Entrez le code parental"
          errorMessage="Code incorrect"
          onComplete={(pin) => {
            if (!checkParentalPin(pin)) return false;
            deleteUser(user.id);
            playWhooshSound();
            go("/", { delay: 100 });
            return true;
          }}
        />
      </div>
    );
  }

  return (
    <ProfileEditor
      user={user}
      onSave={handleSave}
      onCancel={handleCancel}
      onDelete={() => setAskingPin(true)}
    />
  );
}
