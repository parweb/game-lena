import { games } from "../data";
import type { User, Game } from "../types";
import {
  playChirpSound,
  playBoingSound,
  playWhooshSound,
  playClickSound,
  playHoverSound,
} from "../utils/sounds";
import { useEffect, useMemo, useState } from "react";
import { GameStats } from "./GameStats";
import { WeeklyChallenges } from "./WeeklyChallenges";

type DifficultyFilter = "all" | "easy" | "medium" | "hard";

const filterButtons: {
  value: DifficultyFilter;
  label: string;
  emoji: string;
}[] = [
  { value: "all", label: "Tous", emoji: "🎯" },
  { value: "easy", label: "Facile", emoji: "⭐" },
  { value: "medium", label: "Moyen", emoji: "⭐⭐" },
  { value: "hard", label: "Difficile", emoji: "⭐⭐⭐" },
];

interface GameListProps {
  user: User;
  onSelectGame: (game: Game) => void;
  onBack: () => void;
  onUserClick?: () => void;
}

const difficultyConfig = {
  easy: { color: "#2EAF7D", emoji: "⭐", label: "Facile" },
  medium: { color: "#FFD93D", emoji: "⭐⭐", label: "Moyen" },
  hard: { color: "#FF6B9D", emoji: "⭐⭐⭐", label: "Difficile" },
};

const decorativeEmojis = ["🎪", "🎨", "🎭", "🎸", "🎺", "🎹"];

export function GameList({
  user,
  onSelectGame,
  onBack,
  onUserClick,
}: GameListProps) {
  const [filter, setFilter] = useState<DifficultyFilter>("all");

  const decorativePositions = useMemo(
    () =>
      decorativeEmojis.map(() => ({
        left: Math.random() * 100,
        top: Math.random() * 100,
        duration: 5 + Math.random() * 3,
      })),
    [],
  );

  const filteredGames = useMemo(
    () =>
      filter === "all" ? games : games.filter((g) => g.difficulty === filter),
    [filter],
  );

  useEffect(() => {
    playChirpSound();
  }, []);

  const handleGameClick = (game: Game) => {
    playBoingSound();
    setTimeout(() => onSelectGame(game), 150);
  };

  const handleBackClick = () => {
    playWhooshSound();
    setTimeout(onBack, 100);
  };

  return (
    <div className="min-h-screen relative p-4 md:p-8 overflow-hidden">
      {/* Floating decorations */}
      {decorativeEmojis.map((emoji, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="absolute text-6xl opacity-15 pointer-events-none animate-float-soft"
          style={{
            left: `${decorativePositions[i]?.left ?? 0}%`,
            top: `${decorativePositions[i]?.top ?? 0}%`,
            animationDelay: `${i * 0.7}s`,
            animationDuration: `${decorativePositions[i]?.duration ?? 5}s`,
          }}
        >
          {emoji}
        </div>
      ))}

      {/* Header Section */}
      <div className="relative max-w-7xl mx-auto mb-12 z-10">
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-12 flex-wrap gap-6">
          {/* Back Button */}
          <button
            onClick={handleBackClick}
            onMouseEnter={playHoverSound}
            className="btn-playful text-2xl py-4 px-8 text-white transform hover:scale-110 transition-all active:scale-95 shadow-2xl animate-pop-in"
            style={{
              backgroundColor: user.color,
              fontFamily: "Fredoka, cursive",
            }}
          >
            ← Retour
          </button>

          {/* User Badge - Clickable */}
          <button
            onClick={onUserClick}
            onMouseEnter={playHoverSound}
            className="card-candy px-8 py-4 flex items-center gap-6 animate-pop-in transform hover:scale-105 transition-transform cursor-pointer"
            style={{
              borderColor: user.color,
              animationDelay: "0.1s",
            }}
          >
            <span className="text-7xl animate-bounce-playful">
              {user.avatar}
            </span>
            <div
              style={{ fontFamily: "Baloo 2, cursive" }}
              className="text-left"
            >
              <p
                className="text-4xl font-black"
                style={{ color: user.color, fontFamily: "Fredoka, cursive" }}
              >
                {user.name}
              </p>
              <p className="text-2xl font-bold text-[#B8860B] mt-1">
                ⭐ {user.points} points
              </p>
            </div>
          </button>
        </div>

        {/* Title */}
        <div
          className="text-center mb-8 animate-pop-in"
          style={{ animationDelay: "0.2s" }}
        >
          <div className="relative inline-block">
            <div
              className="absolute -inset-3 rounded-full blur-3xl opacity-30"
              style={{ backgroundColor: user.color }}
            ></div>
            <h1
              className="relative text-7xl md:text-8xl font-black text-transparent bg-clip-text animate-bounce-playful"
              style={{
                fontFamily: "Fredoka, cursive",
                backgroundImage: `linear-gradient(135deg, ${user.color}, #FF6B9D, #C06FF0)`,
              }}
            >
              🎯 Choisis ton aventure! 🎯
            </h1>
          </div>
        </div>

        {/* Defis hebdomadaires */}
        <WeeklyChallenges userId={user.id} userColor={user.color} />

        {/* Difficulty Filter */}
        <div
          className="flex justify-center gap-4 flex-wrap animate-pop-in"
          style={{ animationDelay: "0.25s" }}
        >
          {filterButtons.map((btn) => (
            <button
              key={btn.value}
              onClick={() => {
                playClickSound();
                setFilter(btn.value);
              }}
              className="text-xl font-black py-3 px-6 rounded-full shadow-lg transform hover:scale-110 transition-all active:scale-95"
              style={{
                fontFamily: "Fredoka, cursive",
                backgroundColor: filter === btn.value ? user.color : "white",
                color: filter === btn.value ? "white" : "#2D1B4E",
                border: `3px solid ${filter === btn.value ? user.color : "#e5e7eb"}`,
              }}
            >
              {btn.emoji} {btn.label}
            </button>
          ))}
        </div>

        {/* Statistiques de jeu */}
        <div
          className="mt-6 animate-pop-in"
          style={{ animationDelay: "0.28s" }}
        >
          <GameStats userId={user.id} userColor={user.color} />
        </div>
      </div>

      {/* Games Grid */}
      <div className="relative max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12 z-10">
        {filteredGames.length === 0 && (
          <div className="col-span-full text-center py-16">
            <p className="text-6xl mb-4">🎮</p>
            <p
              className="text-3xl font-black text-[#2D1B4E]"
              style={{ fontFamily: "Fredoka, cursive" }}
            >
              Pas encore de jeux dans cette catégorie!
            </p>
          </div>
        )}
        {filteredGames.map((game, index) => {
          const difficulty = difficultyConfig[game.difficulty];
          return (
            <button
              key={game.id}
              onClick={() => handleGameClick(game)}
              onMouseEnter={playHoverSound}
              className="group relative outline-none text-left animate-pop-in"
              aria-label={`Jouer à ${game.title}`}
              style={{ animationDelay: `${0.3 + index * 0.15}s` }}
            >
              {/* Glow effect */}
              <div
                className="absolute -inset-3 rounded-[3rem] opacity-0 group-hover:opacity-100 transition-opacity blur-2xl"
                style={{ backgroundColor: difficulty.color + "80" }}
              ></div>

              {/* Card */}
              <div
                className="card-candy relative overflow-hidden"
                style={{ borderColor: difficulty.color }}
              >
                {/* Preview Image Section */}
                <div className="relative aspect-video overflow-hidden">
                  {game.previewImage ? (
                    <img
                      src={game.previewImage}
                      alt={game.title}
                      className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500"
                      onError={(e) => {
                        const target = e.currentTarget;
                        target.style.display = "none";
                        const fallback =
                          target.nextElementSibling as HTMLElement | null;
                        if (fallback) fallback.style.display = "flex";
                      }}
                    />
                  ) : null}
                  <div
                    className={`w-full h-full bg-gradient-to-br from-purple-200 via-pink-200 to-blue-200 items-center justify-center ${game.previewImage ? "hidden" : "flex"}`}
                  >
                    <div className="text-9xl group-hover:animate-jello">
                      {game.thumbnail}
                    </div>
                  </div>

                  {/* Difficulty Badge */}
                  <div
                    className="absolute top-6 right-6 text-white font-black text-xl py-3 px-6 rounded-full shadow-2xl z-10 transform group-hover:scale-110 transition-transform"
                    style={{
                      backgroundColor: difficulty.color,
                      fontFamily: "Fredoka, cursive",
                    }}
                  >
                    {difficulty.emoji} {difficulty.label}
                  </div>

                  {/* Play Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="transform scale-0 group-hover:scale-100 transition-transform bg-white rounded-full p-8 shadow-2xl animate-bounce-playful">
                      <svg
                        className="w-20 h-20 text-[#6BFFB8]"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Game Info */}
                <div className="p-8">
                  <h3
                    className="text-4xl font-black text-[#2D1B4E] mb-4 group-hover:scale-105 transition-transform"
                    style={{ fontFamily: "Fredoka, cursive" }}
                  >
                    {game.thumbnail} {game.title}
                  </h3>
                  <p
                    className="text-2xl font-bold text-gray-600"
                    style={{ fontFamily: "Baloo 2, cursive" }}
                  >
                    {game.description}
                  </p>
                </div>

                {/* Corner Decorations */}
                <div className="absolute top-6 left-6 text-5xl opacity-0 group-hover:opacity-100 transition-opacity animate-spin-wobble">
                  🎮
                </div>
                <div
                  className="absolute bottom-6 right-6 text-5xl opacity-0 group-hover:opacity-100 transition-opacity animate-spin-wobble"
                  style={{ animationDelay: "0.3s" }}
                >
                  ✨
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
