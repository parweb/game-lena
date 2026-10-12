import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { GameList } from "../components/GameList";
import { useSelectedUser } from "../hooks/useUsers";
import { returnPathStore, selectUser } from "../store/usersStore";
import { navigateWithTransition } from "../utils/navigation";
import { playWhooshSound } from "../utils/sounds";
import type { Game } from "../types";

export function GameListPage() {
  const navigate = useNavigate();
  const selectedUser = useSelectedUser();

  // If no user selected, redirect to home
  useEffect(() => {
    if (!selectedUser) {
      navigateWithTransition(navigate, "/");
    }
  }, [selectedUser, navigate]);

  if (!selectedUser) {
    return null;
  }

  const handleSelectGame = (game: Game) => {
    navigateWithTransition(navigate, `/play/${game.id}`);
  };

  const handleBack = () => {
    // Clear selected user and go back to user selection
    selectUser(null);
    playWhooshSound();
    setTimeout(() => navigateWithTransition(navigate, "/"), 100);
  };

  const handleUserClick = () => {
    // Save current path to return here after user selection
    returnPathStore.set("/games");
    playWhooshSound();
    setTimeout(() => navigateWithTransition(navigate, "/"), 100);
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
