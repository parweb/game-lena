import { useEffect } from "react";
import { Outlet, useLocation, useOutletContext } from "react-router-dom";
import type { User } from "../types";
import { useSelectedUser } from "../hooks/useUsers";
import { useAppNavigate } from "../hooks/useAppNavigate";
import { returnPathStore } from "../store/usersStore";

/**
 * Garde des pages qui demandent un joueur : sans joueur sélectionné,
 * retour à l'accueil, d'où l'on reviendra ici une fois le joueur choisi.
 */
export function RequireUser() {
  const user = useSelectedUser();
  const { pathname } = useLocation();
  const go = useAppNavigate();

  useEffect(() => {
    if (!user) {
      returnPathStore.set(pathname);
      go("/");
    }
  }, [user, pathname, go]);

  return user ? <Outlet context={user} /> : null;
}

// Le joueur sélectionné, dans une page placée sous RequireUser
export function useRequiredUser(): User {
  return useOutletContext<User>();
}
