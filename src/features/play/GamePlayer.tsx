import type { Game, User } from "../../types";
import { gamePath } from "../../../shared/catalog";
import { gameCommand } from "../../../shared/protocol";
import {
  playWhooshSound,
  playClickSound,
  playHoverSound,
} from "../../lib/sounds";
import { useEffect, useRef, useMemo } from "react";
import { useGameMessages } from "./useGameMessages";
import { startGameSession } from "../progress/progress";
import { GameControls } from "./GameControls";
import { useFullscreen } from "./useFullscreen";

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
  const iframeRef = useRef<HTMLIFrameElement>(null);
  // Les événements du jeu, payés en étoiles
  useGameMessages(game.id, iframeRef);

  const sparklePositions = useMemo(
    () => [...Array(10)].map(() => ({ top: Math.random() * 100 })),
    [],
  );

  const hasStarted = useRef(false);
  // En plein écran, il ne reste que le jeu : l'en-tête et le cadre s'effacent
  const fullscreen = useFullscreen();

  // Le kit du jeu ouvre son explication et met la partie en pause
  const showHelp = () => {
    iframeRef.current?.contentWindow?.postMessage(
      gameCommand("SHOW_HELP"),
      window.location.origin,
    );
  };

  // Une fois par ouverture : la page donne une clé par jeu (key={game.id}),
  // si bien qu'ouvrir un autre jeu remonte ce composant et recommence tout
  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    playClickSound();

    // La partie est notée, et l'enfant reçoit son étoile pour être venu jouer
    startGameSession(user.id, game.id);
  }, [user, game]);

  const handleBack = () => {
    playWhooshSound();
    onBack();
  };

  return (
    <div
      // En plein écran, la page passe devant l'étincelle qui flotte sur toute l'application
      className={`fixed inset-0 flex flex-col bg-gradient-to-br from-candy-pink/15 to-candy-blue/15 bg-white ${fullscreen.active ? "z-10" : ""}`}
    >
      {/* En-tête : compact sur tablette, à sa taille pleine à partir de 1280px */}
      {!fullscreen.active && (
        <header className="relative px-4 py-3 xl:px-8 xl:py-5 flex items-center justify-between gap-3 shadow-2xl z-20 overflow-hidden font-display bg-gradient-to-br from-candy-pink via-candy-purple to-candy-blue">
          {/* Étincelles animées en fond */}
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

          {/* Retour */}
          <button
            onClick={handleBack}
            onMouseEnter={playHoverSound}
            className="relative shrink-0 bg-white text-foreground font-bold text-xl py-2 px-5 xl:text-2xl xl:py-4 xl:px-8 rounded-full shadow-2xl transform hover:scale-110 transition-all active:scale-95 flex items-center gap-3 z-10 border-4 border-white hover:border-sun"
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

          {/* Le jeu et le joueur */}
          <div className="relative min-w-0 flex items-center gap-3 px-5 py-1 xl:gap-5 xl:px-8 xl:py-4 bg-white/95 backdrop-blur-sm rounded-full shadow-2xl border-4 border-white z-10">
            <span className="text-4xl xl:text-6xl animate-bounce-playful">
              {game.thumbnail}
            </span>
            <div className="text-left">
              <p className="text-xs xl:text-sm font-bold text-gray-500 uppercase tracking-wider">
                En cours
              </p>
              <p className="text-xl xl:text-3xl font-bold text-foreground">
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
                  // Le total du joueur ; la barre du jeu compte la partie en cours
                  title={`Changer de joueur. ${user.name} a ${user.stars} étoile${user.stars > 1 ? "s" : ""} en tout.`}
                  className="relative shrink-0 flex items-center gap-2 px-2 py-1 xl:gap-3 xl:px-4 xl:py-2 hover:scale-105 transition-transform cursor-pointer rounded-full hover:bg-white/50 z-50 pointer-events-auto"
                >
                  <span className="text-3xl xl:text-5xl">{user.avatar}</span>
                  <div className="text-left">
                    <p
                      className="text-lg xl:text-2xl font-bold font-display"
                      style={{
                        color: user.color,
                      }}
                    >
                      {user.name}
                    </p>
                    <p className="text-sm xl:text-lg font-bold text-gold whitespace-nowrap">
                      ⭐ {user.stars}
                      <span className="sr-only"> en tout</span>
                    </p>
                  </div>
                </button>
              </>
            )}
          </div>

          {/* Aide, son et plein écran : les mêmes commandes pour tous les jeux */}
          <div className="shrink-0 flex justify-end">
            <GameControls fullscreen={fullscreen} onHelp={showHelp} />
          </div>
        </header>
      )}

      {/* Le cadre du jeu */}
      <div
        className={`flex-1 relative overflow-hidden ${fullscreen.active ? "" : "p-4"}`}
      >
        {/* Décor des coins : il passe devant le jeu, mais ne prend aucun appui */}
        {!fullscreen.active && (
          <>
            <div className="absolute top-8 left-8 text-6xl animate-spin-wobble opacity-30 z-10 pointer-events-none">
              🎮
            </div>
            <div className="absolute top-8 right-8 text-6xl animate-spin-wobble opacity-30 z-10 pointer-events-none [animation-delay:1s]">
              🎯
            </div>
            <div className="absolute bottom-8 left-8 text-6xl animate-spin-wobble opacity-30 z-10 pointer-events-none [animation-delay:2s]">
              🌟
            </div>
            <div className="absolute bottom-8 right-8 text-6xl animate-spin-wobble opacity-30 z-10 pointer-events-none [animation-delay:3s]">
              ✨
            </div>
          </>
        )}

        {/* Le jeu dans son cadre. L'iframe reste la même en plein écran : la partie continue */}
        <div
          className={`relative w-full h-full overflow-hidden ${fullscreen.active ? "" : "rounded-3xl shadow-2xl border-8 border-white"}`}
        >
          {/* Halo arc-en-ciel autour du cadre */}
          {!fullscreen.active && (
            <div className="absolute -inset-1 bg-gradient-to-r from-candy-pink via-candy-purple to-candy-blue rounded-3xl blur-xl opacity-50 animate-pulse"></div>
          )}

          {/* Le jeu */}
          <iframe
            ref={iframeRef}
            src={gamePath(game.id)}
            sandbox="allow-scripts allow-same-origin"
            className={`relative w-full h-full border-0 bg-white ${fullscreen.active ? "" : "rounded-2xl"}`}
            title={game.title}
            allow="autoplay"
          />
        </div>
      </div>

      {/* Seule commande en plein écran, dans un coin qu'aucun jeu n'utilise */}
      {fullscreen.active && (
        <button
          onClick={() => {
            playClickSound();
            fullscreen.toggle();
          }}
          aria-label="Quitter le plein écran"
          title="Quitter le plein écran"
          className="absolute bottom-2 right-2 z-30 w-12 h-12 flex items-center justify-center bg-white/80 rounded-full text-2xl shadow-lg opacity-60 hover:opacity-100 transition-all active:scale-95"
        >
          <span aria-hidden="true">↙️</span>
        </button>
      )}
    </div>
  );
}
