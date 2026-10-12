import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { UserSelectionPage } from "../features/players/UserSelectionPage";
import { GameListPage } from "../features/catalog/GameListPage";
import { GamePlayerPage } from "../features/play/GamePlayerPage";
import { ProfileEditorPage } from "../features/players/ProfileEditorPage";
import { ParentalDashboardPage } from "../features/parents/ParentalDashboardPage";
import { NotFoundPage } from "./NotFoundPage";
import { PointsNotificationManager } from "../features/play/PointsNotificationManager";
import { SoundToggle } from "../ui/SoundToggle";
import { RequireUser } from "./RequireUser";
import "../index.css";

// Sur la page d'un jeu, le son se règle dans l'en-tête, à côté du plein écran
function FloatingSoundToggle() {
  const { pathname } = useLocation();
  return pathname.startsWith("/play/") ? null : <SoundToggle />;
}

export function App() {
  return (
    <BrowserRouter>
      <PointsNotificationManager />
      <FloatingSoundToggle />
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
