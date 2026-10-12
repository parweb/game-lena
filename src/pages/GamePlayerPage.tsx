import { useNavigate, useParams } from "react-router-dom";
import { useEffect } from "react";
import { GamePlayer } from "../components/GamePlayer";
import { useUser } from "../context/UserContext";
import { navigateWithTransition } from "../utils/navigation";
import { playWhooshSound } from "../utils/sounds";
import { findGame } from "../../shared/catalog";

export function GamePlayerPage() {
  const navigate = useNavigate();
  const { gameId } = useParams<{ gameId: string }>();
  const { selectedUser, setReturnPath } = useUser();

  const game = gameId ? findGame(gameId) : undefined;

  // Redirect to user selection if no user is selected
  useEffect(() => {
    if (!selectedUser && gameId) {
      setReturnPath(`/play/${gameId}`);
      navigateWithTransition(navigate, "/");
    }
  }, [selectedUser, navigate, gameId, setReturnPath]);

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
    setReturnPath(`/play/${gameId}`);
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
