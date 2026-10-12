import type { Game, User } from "../../types";
import { gamePath } from "../../../shared/catalog";
import {
  playWhooshSound,
  playClickSound,
  playHoverSound,
} from "../../lib/sounds";
import { useEffect, useRef, useMemo } from "react";
import { useGameMessages } from "./useGameMessages";
import { startGameSession } from "../progress/progress";
import { GameControls } from "./GameControls";

interface GamePlayerProps {
  game: Game;
  user: User;
  onBack: () => void;
  onUserClick?: () => void;
}

export function GamePlayer({
  game,
  user,
  onBack,
  onUserClick,
}: GamePlayerProps) {
  // Listen to game messages
  useGameMessages(game.id);

  const sparklePositions = useMemo(
    () => [...Array(10)].map(() => ({ top: Math.random() * 100 })),
    [],
  );

  const hasStarted = useRef(false);

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    playClickSound();

    // Record the play and award points for starting a game
    startGameSession(user.id, game.id);
  }, [user, game]);

  const handleBack = () => {
    playWhooshSound();
    onBack();
  };

  return (
    <div
      className="fixed inset-0 flex flex-col"
      style={{
        background: "linear-gradient(135deg, #FFE5EC 0%, #E5F5FF 100%)",
      }}
    >
      {/* En-tête : compact sur tablette, à sa taille pleine à partir de 1280px */}
      <header
        className="relative px-4 py-3 xl:px-8 xl:py-5 flex items-center justify-between gap-3 shadow-2xl z-20 overflow-hidden font-display"
        style={{
          background: "linear-gradient(135deg, #FF6B9D, #C06FF0, #6BA3FF)",
        }}
      >
        {/* Animated sparkles background */}
        <div className="absolute inset-0 opacity-20">
          {sparklePositions.map((pos, i) => (
            <div
              key={i}
              className="absolute text-4xl animate-float-soft"
              style={{
                left: `${i * 10}%`,
                top: `${pos.top}%`,
                animationDelay: `${i * 0.3}s`,
              }}
            >
              ✨
            </div>
          ))}
        </div>

        {/* Back Button */}
        <button
          onClick={handleBack}
          onMouseEnter={playHoverSound}
          className="relative shrink-0 bg-white text-foreground font-black text-xl py-2 px-5 xl:text-2xl xl:py-4 xl:px-8 rounded-full shadow-2xl transform hover:scale-110 transition-all active:scale-95 flex items-center gap-3 z-10 border-4 border-white hover:border-sun"
        >
          <svg
            className="w-7 h-7"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={4}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 19l-7-7 7-7"
            />
          </svg>
          <span>Retour</span>
        </button>

        {/* Game & User Info */}
        <div className="relative min-w-0 flex items-center gap-3 px-5 py-1 xl:gap-5 xl:px-8 xl:py-4 bg-white/95 backdrop-blur-sm rounded-full shadow-2xl border-4 border-white z-10">
          <span className="text-4xl xl:text-6xl animate-bounce-playful">
            {game.thumbnail}
          </span>
          <div className="text-left">
            <p className="text-xs xl:text-sm font-bold text-gray-500 uppercase tracking-wider">
              En cours
            </p>
            <p className="text-xl xl:text-3xl font-black text-foreground">
              {game.title}
            </p>
          </div>
          {onUserClick && (
            <>
              <div className="h-8 xl:h-12 w-px bg-gray-300 xl:mx-2"></div>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onUserClick();
                }}
                onMouseEnter={playHoverSound}
                className="relative shrink-0 flex items-center gap-2 px-2 py-1 xl:gap-3 xl:px-4 xl:py-2 hover:scale-105 transition-transform cursor-pointer rounded-full hover:bg-white/50 z-50"
                style={{ pointerEvents: "auto" }}
              >
                <span className="text-3xl xl:text-5xl">{user.avatar}</span>
                <div className="text-left">
                  <p
                    className="text-lg xl:text-2xl font-black font-display"
                    style={{
                      color: user.color,
                    }}
                  >
                    {user.name}
                  </p>
                  <p className="text-sm xl:text-lg font-bold text-gold whitespace-nowrap">
                    ⭐ {user.points} points
                  </p>
                </div>
              </button>
            </>
          )}
        </div>

        {/* Son et plein écran : les mêmes commandes pour tous les jeux */}
        <div className="shrink-0 xl:w-48 flex justify-end">
          <GameControls />
        </div>
      </header>

      {/* Game Container with fancy border */}
      <div className="flex-1 relative p-4 overflow-hidden">
        {/* Décor des coins : il passe devant le jeu, mais ne prend aucun appui */}
        <div className="absolute top-8 left-8 text-6xl animate-spin-wobble opacity-30 z-10 pointer-events-none">
          🎮
        </div>
        <div
          className="absolute top-8 right-8 text-6xl animate-spin-wobble opacity-30 z-10 pointer-events-none"
          style={{ animationDelay: "1s" }}
        >
          🎯
        </div>
        <div
          className="absolute bottom-8 left-8 text-6xl animate-spin-wobble opacity-30 z-10 pointer-events-none"
          style={{ animationDelay: "2s" }}
        >
          ⭐
        </div>
        <div
          className="absolute bottom-8 right-8 text-6xl animate-spin-wobble opacity-30 z-10 pointer-events-none"
          style={{ animationDelay: "3s" }}
        >
          ✨
        </div>

        {/* Game iframe with fancy frame */}
        <div className="relative w-full h-full rounded-3xl overflow-hidden shadow-2xl border-8 border-white">
          {/* Rainbow border glow */}
          <div className="absolute -inset-1 bg-gradient-to-r from-candy-pink via-candy-purple to-candy-blue rounded-3xl blur-xl opacity-50 animate-pulse"></div>

          {/* The actual game */}
          <iframe
            src={gamePath(game.id)}
            sandbox="allow-scripts allow-same-origin"
            className="relative w-full h-full border-0 rounded-2xl bg-white"
            title={game.title}
            allow="autoplay; fullscreen"
          />
        </div>
      </div>
    </div>
  );
}
