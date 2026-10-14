import { GameList } from "./GameList";
import { useRequiredUser } from "../../app/RequireUser";
import { selectUser } from "../players/usersStore";
import { useAppNavigate } from "../../app/useAppNavigate";
import type { Game } from "../../types";

export function GameListPage() {
  const go = useAppNavigate();
  const user = useRequiredUser();

  const handleSelectGame = (game: Game) => {
    go(`/play/${game.id}`, { delay: 150 });
  };

  // « Retour » et le badge du joueur font la même chose : revenir au choix du
  // joueur. Sans joueur sélectionné, la garde RequireUser retient cette page
  // et ramène à l'accueil ; le joueur choisi reviendra ici.
  const handleChangePlayer = () => {
    selectUser(null);
  };

  return (
    <GameList
      user={user}
      onSelectGame={handleSelectGame}
      onBack={handleChangePlayer}
    />
  );
}
