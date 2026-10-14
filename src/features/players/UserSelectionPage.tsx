import { useEffect, useRef } from "react";
import { UserSelection } from "./UserSelection";
import { useSelectedUser } from "./useUsers";
import { returnPathStore, selectUser } from "./usersStore";
import { useAppNavigate } from "../../app/useAppNavigate";
import type { User } from "../../types";

export function UserSelectionPage() {
  const go = useAppNavigate();
  const selectedUser = useSelectedUser();
  const didMount = useRef(false);

  // Aller là où le joueur était attendu, sinon à la liste des jeux. Le chemin
  // de retour ne sert qu'une fois.
  const continueAs = (delay: number) => {
    const path = returnPathStore.get() ?? "/games";
    returnPathStore.set(null);
    go(path, { delay });
  };

  // À l'arrivée seulement : un joueur déjà choisi (application rouverte)
  // reprend là où il allait
  useEffect(() => {
    if (didMount.current) return;
    didMount.current = true;
    if (selectedUser) continueAs(0);
  });

  const handleSelectUser = (user: User) => {
    selectUser(user.id);
    continueAs(200);
  };

  return (
    <UserSelection
      onSelectUser={handleSelectUser}
      onEditUser={(user) => go(`/edit-profile/${user.id}`, { delay: 100 })}
      onOpenParents={() => go("/parents", { delay: 100 })}
    />
  );
}
