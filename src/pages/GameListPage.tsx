import { useNavigate, useParams } from 'react-router-dom';
import { GameList } from '../components/GameList';
import { navigateWithTransition } from '../utils/navigation';
import { users } from '../data';
import type { Game } from '../types';

export function GameListPage() {
  const navigate = useNavigate();
  const { userId } = useParams<{ userId: string }>();

  const user = users.find(u => u.id === userId);

  if (!user) {
    // If user not found, redirect to home
    navigateWithTransition(navigate, '/');
    return null;
  }

  const handleSelectGame = (game: Game) => {
    navigateWithTransition(navigate, `/play/${game.id}`);
  };

  const handleBack = () => {
    navigateWithTransition(navigate, '/');
  };

  return (
    <GameList
      user={user}
      onSelectGame={handleSelectGame}
      onBack={handleBack}
    />
  );
}
