import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { GameList } from "../components/GameList";
import { useUser } from "../context/UserContext";
import { navigateWithTransition } from "../utils/navigation";
import { playWhooshSound } from "../utils/sounds";
import type { Game } from "../types";

export function GameListPage() {
  const navigate = useNavigate();
  const { selectedUser, setSelectedUser, setReturnPath } = useUser();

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
    setSelectedUser(null);
    playWhooshSound();
    setTimeout(() => navigateWithTransition(navigate, "/"), 100);
  };

  const handleUserClick = () => {
    // Save current path to return here after user selection
    setReturnPath("/games");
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
