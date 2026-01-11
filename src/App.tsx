import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { UserSelectionPage } from './pages/UserSelectionPage';
import { GameListPage } from './pages/GameListPage';
import { GamePlayerPage } from './pages/GamePlayerPage';
import "./index.css";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<UserSelectionPage />} />
        <Route path="/games/:userId" element={<GameListPage />} />
        <Route path="/play/:gameId" element={<GamePlayerPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
