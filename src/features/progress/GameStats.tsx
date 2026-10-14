import { useMemo } from "react";
import { useGameStats } from "./useGameStats";
import { findGame } from "../../../shared/catalog";

interface GameStatsProps {
  userId: string;
  userColor: string;
}

export function GameStats({ userId, userColor }: GameStatsProps) {
  const stats = useGameStats(userId);

  // Trouver le jeu favori dans le catalogue
  const favoriteGame = useMemo(() => {
    if (!stats.favoriteGameId) return null;
    return findGame(stats.favoriteGameId) || null;
  }, [stats.favoriteGameId]);

  // Ne rien afficher si aucune partie jouée
  if (stats.totalGamesPlayed === 0) return null;

  return (
    <div
      className="card-candy py-4 px-6 animate-pop-in [animation-delay:0.28s]"
      style={{ borderColor: userColor }}
    >
      <div className="flex items-center justify-center gap-6 flex-wrap text-2xl font-bold text-foreground font-display">
        <span>
          {/* L'historique ne retient que les dernières parties : plein, il
              dit seulement qu'il y en a eu au moins autant */}
          🎮 {stats.totalGamesPlayed}
          {stats.totalIsCapped ? "+" : ""}{" "}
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
