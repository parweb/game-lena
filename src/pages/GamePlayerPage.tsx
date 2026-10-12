import { useNavigate, useParams } from "react-router-dom";
import { useEffect } from "react";
import { GamePlayer } from "../components/GamePlayer";
import { useSelectedUser } from "../hooks/useUsers";
import { returnPathStore } from "../store/usersStore";
import { navigateWithTransition } from "../utils/navigation";
import { playWhooshSound } from "../utils/sounds";
import { findGame } from "../../shared/catalog";

export function GamePlayerPage() {
  const navigate = useNavigate();
  const { gameId } = useParams<{ gameId: string }>();
  const selectedUser = useSelectedUser();

  const game = gameId ? findGame(gameId) : undefined;

  // Redirect to user selection if no user is selected
  useEffect(() => {
    if (!selectedUser && gameId) {
      returnPathStore.set(`/play/${gameId}`);
      navigateWithTransition(navigate, "/");
    }
  }, [selectedUser, navigate, gameId]);

  // Redirect to home if game not found
  useEffect(() => {
    if (selectedUser && !game) {
      navigateWithTransition(navigate, "/");
    }
  }, [selectedUser, game, navigate]);

  if (!selectedUser || !game) {
    return null;
  }

  const handleBack = () => {
    navigate(-1);
  };

  const handleUserClick = () => {
    // Save current path to return here after user selection
    returnPathStore.set(`/play/${gameId}`);
    playWhooshSound();
    setTimeout(() => navigateWithTransition(navigate, "/"), 100);
  };

  return (
    <GamePlayer
      game={game}
      user={selectedUser}
      onBack={handleBack}
      onUserClick={handleUserClick}
    />
  );
}
