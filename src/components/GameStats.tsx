import { useMemo } from "react";
import { useGameStats } from "../hooks/useGameStats";
import { findGame } from "../../shared/catalog";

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
      className="card-candy py-4 px-6 animate-pop-in"
      style={{
        borderColor: userColor,
        animationDelay: "0.28s",
      }}
    >
      <div
        className="flex items-center justify-center gap-6 flex-wrap text-2xl font-black text-foreground"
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
