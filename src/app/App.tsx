import { BrowserRouter, Routes, Route } from "react-router-dom";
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
