import { BrowserRouter, Routes, Route } from "react-router-dom";
import { UserProvider } from "./context/UserContext";
import { UserSelectionPage } from "./pages/UserSelectionPage";
import { GameListPage } from "./pages/GameListPage";
import { GamePlayerPage } from "./pages/GamePlayerPage";
import { ProfileEditorPage } from "./pages/ProfileEditorPage";
import { ParentalDashboardPage } from "./pages/ParentalDashboardPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PointsNotificationManager } from "./components/PointsNotificationManager";
import { SoundToggle } from "./components/SoundToggle";
import "./index.css";

export function App() {
  return (
    <BrowserRouter>
      <UserProvider>
        <PointsNotificationManager />
        <SoundToggle />
        <Routes>
          <Route path="/" element={<UserSelectionPage />} />
          <Route path="/games" element={<GameListPage />} />
          <Route path="/play/:gameId" element={<GamePlayerPage />} />
          <Route path="/edit-profile/:userId" element={<ProfileEditorPage />} />
          <Route path="/parents" element={<ParentalDashboardPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </UserProvider>
    </BrowserRouter>
  );
}

export default App;
