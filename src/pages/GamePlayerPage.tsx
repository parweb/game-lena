import { useNavigate, useParams } from 'react-router-dom';
import { GamePlayer } from '../components/GamePlayer';
import { useUser } from '../context/UserContext';
import { navigateWithTransition } from '../utils/navigation';
import { games } from '../data';

export function GamePlayerPage() {
  const navigate = useNavigate();
  const { gameId } = useParams<{ gameId: string }>();
  const { selectedUser } = useUser();

  const game = games.find(g => g.id === gameId);

  if (!game) {
    // If game not found, redirect to home
    navigateWithTransition(navigate, '/');
    return null;
  }

  const handleBack = () => {
    navigateWithTransition(navigate, -1 as any);
  };

  return <GamePlayer game={game} user={selectedUser} onBack={handleBack} />;
}
