import { BrowserRouter, Routes, Route } from "react-router-dom";
import { UserSelectionPage } from "./pages/UserSelectionPage";
import { GameListPage } from "./pages/GameListPage";
import { GamePlayerPage } from "./pages/GamePlayerPage";
import { ProfileEditorPage } from "./pages/ProfileEditorPage";
import { ParentalDashboardPage } from "./pages/ParentalDashboardPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PointsNotificationManager } from "./components/PointsNotificationManager";
import { SoundToggle } from "./components/SoundToggle";
import { RequireUser } from "./components/RequireUser";
import "./index.css";

export function App() {
  return (
    <BrowserRouter>
      <PointsNotificationManager />
      <SoundToggle />
      <Routes>
        <Route path="/" element={<UserSelectionPage />} />
        <Route element={<RequireUser />}>
          <Route path="/games" element={<GameListPage />} />
          <Route path="/play/:gameId" element={<GamePlayerPage />} />
        </Route>
        <Route path="/edit-profile/:userId" element={<ProfileEditorPage />} />
        <Route path="/parents" element={<ParentalDashboardPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
