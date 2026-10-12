import { useParams } from "react-router-dom";
import { useEffect } from "react";
import { GamePlayer } from "../components/GamePlayer";
import { useSelectedUser } from "../hooks/useUsers";
import { returnPathStore } from "../store/usersStore";
import { useAppNavigate } from "../hooks/useAppNavigate";
import { playWhooshSound } from "../utils/sounds";
import { findGame } from "../../shared/catalog";

export function GamePlayerPage() {
  const go = useAppNavigate();
  const { gameId } = useParams<{ gameId: string }>();
  const selectedUser = useSelectedUser();

  const game = gameId ? findGame(gameId) : undefined;

  // Redirect to user selection if no user is selected
  useEffect(() => {
    if (!selectedUser && gameId) {
      returnPathStore.set(`/play/${gameId}`);
      go("/");
    }
  }, [selectedUser, go, gameId]);

  // Redirect to home if game not found
  useEffect(() => {
    if (selectedUser && !game) {
      go("/");
    }
  }, [selectedUser, game, go]);

  if (!selectedUser || !game) {
    return null;
  }

  const handleBack = () => {
    go(-1, { delay: 100 });
  };

  const handleUserClick = () => {
    // Save current path to return here after user selection
    returnPathStore.set(`/play/${gameId}`);
    playWhooshSound();
    go("/", { delay: 100 });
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
