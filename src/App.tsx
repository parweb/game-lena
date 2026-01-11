import { useState } from 'react';
import { UserSelection } from './components/UserSelection';
import { GameList } from './components/GameList';
import { GamePlayer } from './components/GamePlayer';
import type { User, Game } from './types';
import "./index.css";

type Screen = 'user-selection' | 'game-list' | 'game-player';

export function App() {
  const [screen, setScreen] = useState<Screen>('user-selection');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);

  const handleSelectUser = (user: User) => {
    setSelectedUser(user);
    setScreen('game-list');
  };

  const handleSelectGame = (game: Game) => {
    setSelectedGame(game);
    setScreen('game-player');
  };

  const handleBackToUserSelection = () => {
    setSelectedUser(null);
    setSelectedGame(null);
    setScreen('user-selection');
  };

  const handleBackToGameList = () => {
    setSelectedGame(null);
    setScreen('game-list');
  };

  if (screen === 'user-selection') {
    return <UserSelection onSelectUser={handleSelectUser} />;
  }

  if (screen === 'game-list' && selectedUser) {
    return (
      <GameList
        user={selectedUser}
        onSelectGame={handleSelectGame}
        onBack={handleBackToUserSelection}
      />
    );
  }

  if (screen === 'game-player' && selectedGame) {
    return <GamePlayer game={selectedGame} onBack={handleBackToGameList} />;
  }

  return null;
}

export default App;
