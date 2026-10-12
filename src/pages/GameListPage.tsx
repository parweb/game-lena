import { useEffect } from "react";
import { GameList } from "../components/GameList";
import { useSelectedUser } from "../hooks/useUsers";
import { returnPathStore, selectUser } from "../store/usersStore";
import { useAppNavigate } from "../hooks/useAppNavigate";
import { playWhooshSound } from "../utils/sounds";
import type { Game } from "../types";

export function GameListPage() {
  const go = useAppNavigate();
  const selectedUser = useSelectedUser();

  // If no user selected, redirect to home
  useEffect(() => {
    if (!selectedUser) {
      go("/");
    }
  }, [selectedUser, go]);

  if (!selectedUser) {
    return null;
  }

  const handleSelectGame = (game: Game) => {
    go(`/play/${game.id}`, { delay: 150 });
  };

  const handleBack = () => {
    // Clear selected user and go back to user selection
    selectUser(null);
    go("/", { delay: 100 });
  };

  const handleUserClick = () => {
    // Save current path to return here after user selection
    returnPathStore.set("/games");
    playWhooshSound();
    go("/", { delay: 100 });
  };

  return (
    <GameList
      user={selectedUser}
      onSelectGame={handleSelectGame}
      onBack={handleBack}
      onUserClick={handleUserClick}
    />
  );
}
