import { useNavigate, useParams } from 'react-router-dom';
import { GamePlayer } from '../components/GamePlayer';
import { useUser } from '../context/UserContext';
import { navigateWithTransition } from '../utils/navigation';
import { playWhooshSound } from '../utils/sounds';
import { games } from '../data';

export function GamePlayerPage() {
  const navigate = useNavigate();
  const { gameId } = useParams<{ gameId: string }>();
  const { selectedUser, setReturnPath } = useUser();

  const game = games.find(g => g.id === gameId);

  if (!game) {
    // If game not found, redirect to home
    navigateWithTransition(navigate, '/');
    return null;
  }

  const handleBack = () => {
    navigateWithTransition(navigate, -1 as any);
  };

  const handleUserClick = () => {
    // Save current path to return here after user selection
    setReturnPath(`/play/${gameId}`);
    playWhooshSound();
    setTimeout(() => navigateWithTransition(navigate, '/'), 100);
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
