import { users } from '../data';
import type { User } from '../types';

interface UserSelectionProps {
  onSelectUser: (user: User) => void;
}

export function UserSelection({ onSelectUser }: UserSelectionProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-400 via-pink-400 to-blue-400 flex flex-col items-center justify-center p-8">
      {/* Title */}
      <div className="mb-16 text-center animate-bounce-slow">
        <h1 className="text-7xl font-black text-white mb-4 drop-shadow-2xl tracking-wider">
          🎮 GAME CENTER 🎮
        </h1>
        <p className="text-3xl font-bold text-white drop-shadow-lg">
          Qui veut jouer aujourd'hui?
        </p>
      </div>

      {/* User Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-6xl w-full">
        {users.map((user) => (
          <button
            key={user.id}
            onClick={() => onSelectUser(user)}
            className="group relative transform transition-all duration-300 hover:scale-110 hover:-rotate-2 focus:scale-110 focus:-rotate-2 outline-none"
          >
            {/* Card Background */}
            <div
              className="bg-white rounded-3xl p-8 shadow-2xl border-8 border-white transform transition-all group-hover:shadow-[0_0_50px_rgba(255,255,255,0.8)] group-focus:shadow-[0_0_50px_rgba(255,255,255,0.8)]"
              style={{ backgroundColor: user.color }}
            >
              {/* Avatar */}
              <div className="text-9xl mb-6 transform transition-transform group-hover:animate-bounce-fast">
                {user.avatar}
              </div>

              {/* Name */}
              <div className="bg-white rounded-2xl py-4 px-6 shadow-lg">
                <p className="text-3xl font-black text-gray-800 tracking-wide">
                  {user.name}
                </p>
              </div>

              {/* Sparkles Effect */}
              <div className="absolute -top-4 -right-4 opacity-0 group-hover:opacity-100 transition-opacity text-5xl animate-spin-slow">
                ✨
              </div>
              <div className="absolute -bottom-4 -left-4 opacity-0 group-hover:opacity-100 transition-opacity text-5xl animate-spin-slow-reverse">
                ⭐
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Footer */}
      <div className="mt-16 text-center">
        <p className="text-2xl font-bold text-white drop-shadow-lg animate-pulse">
          👆 Clique sur ton personnage! 👆
        </p>
      </div>
    </div>
  );
}
