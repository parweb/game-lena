import { games } from '../data';
import type { User, Game } from '../types';

interface GameListProps {
  user: User;
  onSelectGame: (game: Game) => void;
  onBack: () => void;
}

const difficultyColors = {
  easy: 'bg-green-500',
  medium: 'bg-yellow-500',
  hard: 'bg-red-500'
};

const difficultyLabels = {
  easy: '⭐ Facile',
  medium: '⭐⭐ Moyen',
  hard: '⭐⭐⭐ Difficile'
};

export function GameList({ user, onSelectGame, onBack }: GameListProps) {
  return (
    <div
      className="min-h-screen bg-gradient-to-br from-blue-400 via-purple-400 to-pink-400 p-8"
      style={{ backgroundColor: user.color + '40' }}
    >
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-12">
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={onBack}
            className="bg-white hover:bg-gray-100 text-gray-800 font-black text-2xl py-4 px-8 rounded-2xl shadow-xl transform transition-all hover:scale-110 active:scale-95"
          >
            ← Retour
          </button>

          <div className="flex items-center gap-6 bg-white rounded-3xl py-4 px-8 shadow-2xl border-4 border-white">
            <span className="text-6xl">{user.avatar}</span>
            <div>
              <p className="text-sm font-bold text-gray-600">Joueur:</p>
              <p className="text-3xl font-black text-gray-800">{user.name}</p>
            </div>
          </div>
        </div>

        <div className="text-center animate-bounce-slow">
          <h1 className="text-6xl font-black text-white mb-4 drop-shadow-2xl">
            🎯 Choisis ton jeu! 🎯
          </h1>
        </div>
      </div>

      {/* Games Grid */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
        {games.map((game) => (
          <button
            key={game.id}
            onClick={() => onSelectGame(game)}
            className="group relative transform transition-all duration-300 hover:scale-105 hover:rotate-1 focus:scale-105 focus:rotate-1 outline-none text-left"
          >
            {/* Card */}
            <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border-8 border-white transform transition-all group-hover:shadow-[0_0_60px_rgba(255,255,255,0.9)]">
              {/* Thumbnail Preview */}
              <div className="relative aspect-video bg-gradient-to-br from-purple-200 via-pink-200 to-blue-200 overflow-hidden">
                {/* Game Preview Image */}
                {game.previewImage ? (
                  <img
                    src={game.previewImage}
                    alt={game.title}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-9xl">
                      {game.thumbnail}
                    </div>
                  </div>
                )}

                {/* Difficulty Badge */}
                <div className={`absolute top-4 right-4 ${difficultyColors[game.difficulty]} text-white font-black text-lg py-2 px-4 rounded-full shadow-lg z-10`}>
                  {difficultyLabels[game.difficulty]}
                </div>

                {/* Play Button Overlay */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all flex items-center justify-center z-10">
                  <div className="transform scale-0 group-hover:scale-100 transition-transform bg-white rounded-full p-6 shadow-2xl">
                    <svg className="w-16 h-16 text-green-500" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z"/>
                    </svg>
                  </div>
                </div>
              </div>

              {/* Game Info */}
              <div className="p-6">
                <h3 className="text-3xl font-black text-gray-800 mb-3 group-hover:text-purple-600 transition-colors">
                  {game.title}
                </h3>
                <p className="text-xl font-bold text-gray-600">
                  {game.description}
                </p>
              </div>

              {/* Sparkles */}
              <div className="absolute -top-3 -left-3 opacity-0 group-hover:opacity-100 transition-opacity text-4xl animate-spin-slow">
                ✨
              </div>
              <div className="absolute -top-3 -right-3 opacity-0 group-hover:opacity-100 transition-opacity text-4xl animate-spin-slow-reverse">
                ⭐
              </div>
              <div className="absolute -bottom-3 -left-3 opacity-0 group-hover:opacity-100 transition-opacity text-4xl animate-pulse">
                🎮
              </div>
              <div className="absolute -bottom-3 -right-3 opacity-0 group-hover:opacity-100 transition-opacity text-4xl animate-pulse">
                🎯
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
