import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { GameList } from '../components/GameList';
import { useUser } from '../context/UserContext';
import { navigateWithTransition } from '../utils/navigation';
import type { Game } from '../types';

export function GameListPage() {
  const navigate = useNavigate();
  const { selectedUser, setSelectedUser } = useUser();

  // If no user selected, redirect to home
  useEffect(() => {
    if (!selectedUser) {
      navigateWithTransition(navigate, '/');
    }
  }, [selectedUser, navigate]);

  if (!selectedUser) {
    return null;
  }

  const handleSelectGame = (game: Game) => {
    navigateWithTransition(navigate, `/play/${game.id}`);
  };

  const handleBack = () => {
    // Clear selected user and go back to user selection
    setSelectedUser(null);
    navigateWithTransition(navigate, '/');
  };

  return (
    <GameList
      user={selectedUser}
      onSelectGame={handleSelectGame}
      onBack={handleBack}
    />
  );
}
