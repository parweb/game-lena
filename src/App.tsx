import { useState } from 'react';
import { UserSelection } from './components/UserSelection';
import { GameList } from './components/GameList';
import { GamePlayer } from './components/GamePlayer';
import type { User, Game } from './types';
import "./index.css";

type Screen = 'user-selection' | 'game-list' | 'game-player';

// Helper function to transition with View Transitions API
function transitionView(callback: () => void) {
  if ('startViewTransition' in document) {
    (document as any).startViewTransition(() => {
      callback();
    });
  } else {
    callback();
  }
}

export function App() {
  const [screen, setScreen] = useState<Screen>('user-selection');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);

  const handleSelectUser = (user: User) => {
    transitionView(() => {
      setSelectedUser(user);
      setScreen('game-list');
    });
  };

  const handleSelectGame = (game: Game) => {
    transitionView(() => {
      setSelectedGame(game);
      setScreen('game-player');
    });
  };

  const handleBackToUserSelection = () => {
    transitionView(() => {
      setSelectedUser(null);
      setSelectedGame(null);
      setScreen('user-selection');
    });
  };

  const handleBackToGameList = () => {
    transitionView(() => {
      setSelectedGame(null);
      setScreen('game-list');
    });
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
