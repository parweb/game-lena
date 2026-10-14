import { useParams } from "react-router-dom";
import { GamePlayer } from "./GamePlayer";
import { useRequiredUser } from "../../app/RequireUser";
import { selectUser } from "../players/usersStore";
import { useAppNavigate } from "../../app/useAppNavigate";
import { playWhooshSound } from "../../lib/sounds";
import { findGame } from "../../../shared/catalog";
import { NotFoundPage } from "../../app/NotFoundPage";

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

  // Changer de joueur : la garde retient ce jeu et ramène à l'accueil ; le
  // joueur choisi y reviendra
  const handleUserClick = () => {
    playWhooshSound();
    selectUser(null);
  };

  return (
    <GamePlayer
      // Un autre jeu est une autre partie : tout recommence
      key={game.id}
      game={game}
      user={user}
      onBack={handleBack}
      onUserClick={handleUserClick}
    />
  );
}
