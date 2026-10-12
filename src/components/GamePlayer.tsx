import type { Game, User } from "../types";
import { gamePath } from "../../shared/catalog";
import { START_BONUS } from "../../shared/protocol";
import {
  playWhooshSound,
  playClickSound,
  playHoverSound,
} from "../utils/sounds";
import { useEffect, useRef, useMemo } from "react";
import { useGameMessages } from "../hooks/useGameMessages";
import { useUser } from "../context/UserContext";
import { recordGamePlay } from "../store/gameHistoryStore";
import { recordGamePlayed, recordPointsEarned } from "../store/challengeStore";

interface GamePlayerProps {
  game: Game;
  user: User | null;
  onBack: () => void;
  onUserClick?: () => void;
}

export function GamePlayer({
  game,
  user,
  onBack,
  onUserClick,
}: GamePlayerProps) {
  const { addPoints } = useUser();

  // Listen to game messages
  useGameMessages();

  const sparklePositions = useMemo(
    () => [...Array(10)].map((_, i) => ({ top: Math.random() * 100 })),
    [],
  );

  const hasStarted = useRef(false);

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    playClickSound();

    // Award points for starting a game
    addPoints(START_BONUS, "Lancement du jeu");

    // Enregistrer la partie dans l'historique
    if (user) {
      recordGamePlay(user.id, game.id, START_BONUS);
      // Enregistrer pour les defis hebdomadaires
      recordGamePlayed(user.id, game.id);
      recordPointsEarned(user.id, START_BONUS);
    }
  }, [addPoints, user, game]);

  const handleBack = () => {
    playWhooshSound();
    setTimeout(onBack, 100);
  };

  return (
    <div
      className="fixed inset-0 flex flex-col"
      style={{
        background: "linear-gradient(135deg, #FFE5EC 0%, #E5F5FF 100%)",
      }}
    >
      {/* Magical Top Bar */}
      <div
        className="relative px-8 py-5 flex items-center justify-between shadow-2xl z-20 overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #FF6B9D, #C06FF0, #6BA3FF)",
          fontFamily: "Fredoka, cursive",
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
          className="relative bg-white text-[#2D1B4E] font-black text-2xl py-4 px-8 rounded-full shadow-2xl transform hover:scale-110 transition-all active:scale-95 flex items-center gap-3 z-10 border-4 border-white hover:border-[#FFD93D]"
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
        <div className="relative flex items-center gap-5 bg-white/95 backdrop-blur-sm px-8 py-4 rounded-full shadow-2xl border-4 border-white z-10">
          <span className="text-6xl animate-bounce-playful">
            {game.thumbnail}
          </span>
          <div className="text-left">
            <p className="text-sm font-bold text-gray-500 uppercase tracking-wider">
              En cours
            </p>
            <p className="text-3xl font-black text-[#2D1B4E]">{game.title}</p>
          </div>
          {user && onUserClick && (
            <>
              <div className="h-12 w-px bg-gray-300 mx-2"></div>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onUserClick();
                }}
                onMouseEnter={playHoverSound}
                className="relative flex items-center gap-3 hover:scale-105 transition-transform cursor-pointer rounded-full px-4 py-2 hover:bg-white/50 z-50"
                style={{ pointerEvents: "auto" }}
              >
                <span className="text-5xl">{user.avatar}</span>
                <div className="text-left">
                  <p
                    className="text-2xl font-black"
                    style={{
                      color: user.color,
                      fontFamily: "Fredoka, cursive",
                    }}
                  >
                    {user.name}
                  </p>
                  <p className="text-lg font-bold text-[#B8860B]">
                    ⭐ {user.points} points
                  </p>
                </div>
              </button>
            </>
          )}
        </div>

        {/* Spacer for layout balance */}
        <div className="w-48"></div>
      </div>

      {/* Game Container with fancy border */}
      <div className="flex-1 relative p-4 overflow-hidden">
        {/* Decorative corner elements */}
        <div className="absolute top-8 left-8 text-6xl animate-spin-wobble opacity-30 z-10">
          🎮
        </div>
        <div
          className="absolute top-8 right-8 text-6xl animate-spin-wobble opacity-30 z-10"
          style={{ animationDelay: "1s" }}
        >
          🎯
        </div>
        <div
          className="absolute bottom-8 left-8 text-6xl animate-spin-wobble opacity-30 z-10"
          style={{ animationDelay: "2s" }}
        >
          ⭐
        </div>
        <div
          className="absolute bottom-8 right-8 text-6xl animate-spin-wobble opacity-30 z-10"
          style={{ animationDelay: "3s" }}
        >
          ✨
        </div>

        {/* Game iframe with fancy frame */}
        <div className="relative w-full h-full rounded-3xl overflow-hidden shadow-2xl border-8 border-white">
          {/* Rainbow border glow */}
          <div className="absolute -inset-1 bg-gradient-to-r from-[#FF6B9D] via-[#C06FF0] to-[#6BA3FF] rounded-3xl blur-xl opacity-50 animate-pulse"></div>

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
