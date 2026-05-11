import { useState, useEffect, useCallback, useMemo } from "react";
import { getGameStats } from "../store/gameHistoryStore";
import { games } from "../data";

interface GameStatsProps {
  userId: string;
  userColor: string;
}

export function GameStats({ userId, userColor }: GameStatsProps) {
  const [refreshTick, setRefreshTick] = useState(0);

  const refresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    window.addEventListener("gameHistoryUpdated", refresh);
    return () => window.removeEventListener("gameHistoryUpdated", refresh);
  }, [refresh]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stats = useMemo(() => getGameStats(userId), [userId, refreshTick]);

  // Trouver le jeu favori dans le catalogue
  const favoriteGame = useMemo(() => {
    if (!stats.favoriteGameId) return null;
    return games.find((g) => g.id === stats.favoriteGameId) || null;
  }, [stats.favoriteGameId]);

  // Ne rien afficher si aucune partie jouée
  if (stats.totalGamesPlayed === 0) return null;

  return (
    <div
      className="card-candy py-4 px-6 animate-pop-in"
      style={{
        borderColor: userColor,
        animationDelay: "0.28s",
      }}
    >
      <div
        className="flex items-center justify-center gap-6 flex-wrap text-2xl font-black text-[#2D1B4E]"
        style={{ fontFamily: "Fredoka, cursive" }}
      >
        <span>
          🎮 {stats.totalGamesPlayed}{" "}
          {stats.totalGamesPlayed > 1 ? "parties" : "partie"}
        </span>
        <span className="text-gray-300">·</span>
        <span>
          🎯 {stats.uniqueGames}{" "}
          {stats.uniqueGames > 1 ? "jeux testés" : "jeu testé"}
        </span>
        {favoriteGame && (
          <>
            <span className="text-gray-300">·</span>
            <span>
              ❤️ {favoriteGame.thumbnail} {favoriteGame.title}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
