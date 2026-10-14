import { games, previewPath } from "../../../shared/catalog";
import type { Difficulty } from "../../../shared/catalog";
import type { User, Game } from "../../types";
import {
  playChirpSound,
  playBoingSound,
  playWhooshSound,
  playClickSound,
  playHoverSound,
} from "../../lib/sounds";
import { useEffect, useMemo, useState } from "react";
import { GameStats } from "../progress/GameStats";
import { WeeklyChallenges } from "../progress/WeeklyChallenges";
import { FloatingEmojis } from "../../ui/FloatingEmojis";

type DifficultyFilter = Difficulty | "all";

// Une seule description de chaque difficulté, pour le filtre et pour le badge
// des cartes. L'étoile ⭐ est réservée au compte d'étoiles : la difficulté a
// ses propres symboles, une pousse qui grandit. Les classes sont écrites en
// entier pour que Tailwind les trouve.
const DIFFICULTIES: Record<
  Difficulty,
  { label: string; emoji: string; badge: string; border: string; glow: string }
> = {
  easy: {
    label: "Facile",
    emoji: "🌱",
    badge: "bg-success",
    border: "border-success",
    glow: "bg-success/50",
  },
  medium: {
    label: "Moyen",
    emoji: "🌿",
    badge: "bg-sun",
    border: "border-sun",
    glow: "bg-sun/50",
  },
  hard: {
    label: "Difficile",
    emoji: "🌳",
    badge: "bg-candy-pink",
    border: "border-candy-pink",
    glow: "bg-candy-pink/50",
  },
};

// Seules les difficultés qui ont des jeux ont leur filtre : aucun filtre ne
// laisse la liste vide
const FILTERS: { value: DifficultyFilter; label: string; emoji: string }[] = [
  { value: "all", label: "Tous", emoji: "🎯" },
  ...(Object.keys(DIFFICULTIES) as Difficulty[])
    .filter((value) => games.some((game) => game.difficulty === value))
    .map((value) => ({ value, ...DIFFICULTIES[value] })),
];

// Les cartes apparaissent l'une après l'autre, mais toutes en moins d'une
// demi-seconde : au-delà, l'enfant attendrait les dernières
const CARD_DELAY_STEP = 0.04;
const CARD_DELAY_MAX = 0.5;

interface GameListProps {
  user: User;
  onSelectGame: (game: Game) => void;
  // Revenir au choix du joueur : « Retour » et le badge du joueur
  onBack: () => void;
}

const decorativeEmojis = ["🎪", "🎨", "🎭", "🎸", "🎺", "🎹"];

export function GameList({ user, onSelectGame, onBack }: GameListProps) {
  const [filter, setFilter] = useState<DifficultyFilter>("all");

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
    onSelectGame(game);
  };

  const handleBackClick = () => {
    playWhooshSound();
    onBack();
  };

  return (
    <div className="min-h-screen relative p-4 md:p-8 overflow-hidden">
      {/* Décor flottant */}
      <FloatingEmojis
        emojis={decorativeEmojis}
        opacityClass="opacity-15"
        delayStep={0.7}
        minDuration={5}
        durationRange={3}
      />

      {/* En-tête */}
      <div className="relative max-w-7xl mx-auto mb-12 z-10">
        {/* Barre du haut */}
        <div className="flex items-center justify-between mb-12 flex-wrap gap-6">
          {/* Retour au choix du joueur */}
          <button
            onClick={handleBackClick}
            onMouseEnter={playHoverSound}
            className="btn-playful text-2xl py-4 px-8 text-white transform hover:scale-110 active:scale-95 shadow-2xl animate-pop-in font-display"
            style={{
              backgroundColor: user.color,
            }}
          >
            ← Retour
          </button>

          {/* Badge du joueur : même chose que « Retour », changer de joueur */}
          <button
            onClick={handleBackClick}
            title="Changer de joueur"
            onMouseEnter={playHoverSound}
            className="card-candy px-8 py-4 flex items-center gap-6 animate-pop-in transform hover:scale-105 cursor-pointer [animation-delay:0.1s]"
            style={{ borderColor: user.color }}
          >
            <span className="text-7xl animate-bounce-playful">
              {user.avatar}
            </span>
            <div className="text-left font-body">
              <p
                className="text-4xl font-bold font-display"
                style={{ color: user.color }}
              >
                {user.name}
              </p>
              <p className="text-2xl font-bold text-gold mt-1">
                ⭐ {user.stars}
              </p>
            </div>
          </button>
        </div>

        {/* Titre */}
        <div className="text-center mb-8 animate-pop-in [animation-delay:0.2s]">
          <div className="relative inline-block">
            <div
              className="absolute -inset-3 rounded-full blur-3xl opacity-30"
              style={{ backgroundColor: user.color }}
            ></div>
            <h1
              className="relative text-7xl md:text-8xl font-bold text-transparent bg-clip-text bg-gradient-to-br from-(--user-color) via-candy-pink to-candy-purple animate-bounce-playful font-display"
              style={{ "--user-color": user.color } as React.CSSProperties}
            >
              🎯 Choisis ton aventure ! 🎯
            </h1>
          </div>
        </div>

        {/* Défis de la semaine */}
        <WeeklyChallenges userId={user.id} userColor={user.color} />

        {/* Filtre par difficulté */}
        <div className="flex justify-center gap-4 flex-wrap animate-pop-in [animation-delay:0.25s]">
          {FILTERS.map((btn) => {
            const selected = filter === btn.value;
            return (
              <button
                key={btn.value}
                onClick={() => {
                  playClickSound();
                  setFilter(btn.value);
                }}
                aria-pressed={selected}
                className={`text-xl font-bold py-3 px-6 rounded-full shadow-lg transform hover:scale-110 transition-all active:scale-95 font-display border-3 ${
                  selected
                    ? "text-white"
                    : "bg-white text-foreground border-gray-200"
                }`}
                style={
                  selected
                    ? { backgroundColor: user.color, borderColor: user.color }
                    : undefined
                }
              >
                {btn.emoji} {btn.label}
              </button>
            );
          })}
        </div>

        {/* Statistiques de jeu */}
        <div className="mt-6 animate-pop-in [animation-delay:0.28s]">
          <GameStats userId={user.id} userColor={user.color} />
        </div>
      </div>

      {/* Les jeux */}
      <div className="relative max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12 z-10">
        {filteredGames.map((game, index) => {
          const difficulty = DIFFICULTIES[game.difficulty];
          return (
            <button
              key={game.id}
              onClick={() => handleGameClick(game)}
              onMouseEnter={playHoverSound}
              className="group relative outline-none text-left animate-pop-in"
              aria-label={`Jouer à ${game.title}`}
              style={{
                animationDelay: `${Math.min(index * CARD_DELAY_STEP, CARD_DELAY_MAX)}s`,
              }}
            >
              {/* Halo au survol */}
              <div
                className={`absolute -inset-3 rounded-[3rem] opacity-0 group-hover:opacity-100 transition-opacity blur-2xl ${difficulty.glow}`}
              ></div>

              {/* Carte */}
              <div
                className={`card-candy relative overflow-hidden ${difficulty.border}`}
              >
                {/* Aperçu du jeu */}
                <div className="relative aspect-video overflow-hidden">
                  <img
                    src={previewPath(game.id)}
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
                  <div className="w-full h-full bg-gradient-to-br from-purple-200 via-pink-200 to-blue-200 items-center justify-center hidden">
                    <div className="text-9xl group-hover:animate-jello">
                      {game.thumbnail}
                    </div>
                  </div>

                  {/* Difficulté */}
                  <div
                    className={`absolute top-6 right-6 text-white font-bold text-xl py-3 px-6 rounded-full shadow-2xl z-10 transform group-hover:scale-110 transition-transform font-display ${difficulty.badge}`}
                  >
                    {difficulty.emoji} {difficulty.label}
                  </div>

                  {/* Bouton lecture, au survol */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="transform scale-0 group-hover:scale-100 transition-transform bg-white rounded-full p-8 shadow-2xl animate-bounce-playful">
                      <svg
                        className="w-20 h-20 text-candy-green"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Titre et description */}
                <div className="p-8">
                  <h3 className="text-4xl font-bold text-foreground mb-4 group-hover:scale-105 transition-transform font-display">
                    {game.thumbnail} {game.title}
                  </h3>
                  <p className="text-2xl font-bold text-gray-600 font-body">
                    {game.description}
                  </p>
                </div>

                {/* Décor des coins */}
                <div className="absolute top-6 left-6 text-5xl opacity-0 group-hover:opacity-100 transition-opacity animate-spin-wobble">
                  🎮
                </div>
                <div className="absolute bottom-6 right-6 text-5xl opacity-0 group-hover:opacity-100 transition-opacity animate-spin-wobble [animation-delay:0.3s]">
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
