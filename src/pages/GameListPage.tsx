import { GameList } from "../components/GameList";
import { useRequiredUser } from "../app/RequireUser";
import { returnPathStore, selectUser } from "../features/players/usersStore";
import { useAppNavigate } from "../app/useAppNavigate";
import { playWhooshSound } from "../lib/sounds";
import type { Game } from "../types";

export function GameListPage() {
  const go = useAppNavigate();
  const user = useRequiredUser();

  const handleSelectGame = (game: Game) => {
    go(`/play/${game.id}`, { delay: 150 });
  };

  const handleBack = () => {
    // Clear selected user: RequireUser goes back to user selection
    selectUser(null);
  };

  const handleUserClick = () => {
    // Save current path to return here after user selection
    returnPathStore.set("/games");
    playWhooshSound();
    go("/", { delay: 100 });
  };

  return (
    <GameList
      user={user}
      onSelectGame={handleSelectGame}
      onBack={handleBack}
      onUserClick={handleUserClick}
    />
  );
}
