import { useParams } from "react-router-dom";
import { GamePlayer } from "../components/GamePlayer";
import { useRequiredUser } from "../app/RequireUser";
import { returnPathStore } from "../features/players/usersStore";
import { useAppNavigate } from "../app/useAppNavigate";
import { playWhooshSound } from "../lib/sounds";
import { findGame } from "../../shared/catalog";
import { NotFoundPage } from "../app/NotFoundPage";

export function GamePlayerPage() {
  const go = useAppNavigate();
  const { gameId } = useParams<{ gameId: string }>();
  const user = useRequiredUser();

  const game = gameId ? findGame(gameId) : undefined;

  if (!game) {
    return <NotFoundPage />;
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
      user={user}
      onBack={handleBack}
      onUserClick={handleUserClick}
    />
  );
}
