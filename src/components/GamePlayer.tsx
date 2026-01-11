import type { Game } from '../types';

interface GamePlayerProps {
  game: Game;
  onBack: () => void;
}

export function GamePlayer({ game, onBack }: GamePlayerProps) {
  return (
    <div className="fixed inset-0 bg-black flex flex-col">
      {/* Top Bar */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-4 flex items-center justify-between shadow-2xl z-10">
        <button
          onClick={onBack}
          className="bg-white hover:bg-gray-100 text-gray-800 font-black text-xl py-3 px-6 rounded-xl shadow-lg transform transition-all hover:scale-110 active:scale-95 flex items-center gap-2"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
          </svg>
          Retour aux jeux
        </button>

        <div className="text-white font-black text-2xl flex items-center gap-4">
          <span className="text-4xl">{game.thumbnail}</span>
          {game.title}
        </div>

        <div className="w-48"></div>
      </div>

      {/* Game iframe */}
      <iframe
        src={game.path}
        className="flex-1 w-full h-full border-0"
        title={game.title}
        allow="autoplay; fullscreen"
      />
    </div>
  );
}
