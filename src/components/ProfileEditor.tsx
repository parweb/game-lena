import { useState } from 'react';
import type { User } from '../types';
import { playClickSound, playSparkleSound } from '../utils/sounds';

interface ProfileEditorProps {
  user: User;
  onSave: (name: string, avatar: string) => void;
  onCancel: () => void;
  onDelete?: () => void;
}

const EMOJI_OPTIONS = [
  '🦄', '🚀', '🦖', '🦁', '🐨', '🐼', '🦊', '🐯', '🐸', '🦋',
  '🌈', '⭐', '🎨', '🎮', '🎪', '🎭', '🎯', '🎸', '🎺', '🎹',
  '🍕', '🍰', '🍦', '🍓', '🍇', '🍉', '🍌', '🍒', '🍑', '🍍',
  '⚽', '🏀', '🎾', '🏐', '🏈', '⚾', '🥎', '🏓', '🏸', '🏒',
  '🌟', '💫', '✨', '💖', '💝', '💗', '💕', '💞', '💓', '💘'
];

export function ProfileEditor({ user, onSave, onCancel, onDelete }: ProfileEditorProps) {
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar);

  const handleSave = () => {
    if (name.trim() === '') {
      alert('Le prénom ne peut pas être vide!');
      return;
    }
    playSparkleSound();
    onSave(name.trim().toUpperCase(), avatar);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value.toUpperCase());
  };

  const handleDelete = () => {
    const confirmed = window.confirm(`Es-tu sûr de vouloir supprimer ${user.name}? Cette action est irréversible!`);
    if (confirmed && onDelete) {
      playClickSound();
      onDelete();
    }
  };

  const handleCancel = () => {
    playClickSound();
    onCancel();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-8 z-50 animate-pop-in">
      <div
        className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-8 border-8 animate-pop-in"
        style={{
          borderColor: user.color,
          fontFamily: 'Fredoka, cursive'
        }}
      >
        {/* Header */}
        <div className="text-center mb-8">
          <h2 className="text-5xl font-black text-[#2D1B4E] mb-2">
            ✏️ Modifier le profil
          </h2>
          <p className="text-2xl font-bold" style={{ color: user.color }}>
            Personnalise ton avatar!
          </p>
        </div>

        {/* Current Selection Display */}
        <div className="flex items-center justify-center gap-6 mb-8 bg-gradient-to-r from-purple-100 to-pink-100 p-6 rounded-2xl">
          <div className="text-9xl animate-bounce-playful">
            {avatar}
          </div>
          <div className="text-left">
            <p className="text-sm font-bold text-gray-500 uppercase">Aperçu</p>
            <p
              className="text-4xl font-black"
              style={{ color: user.color }}
            >
              {name || '???'}
            </p>
          </div>
        </div>

        {/* Name Input */}
        <div className="mb-8">
          <label className="block text-2xl font-black text-[#2D1B4E] mb-3">
            📝 Prénom
          </label>
          <input
            type="text"
            value={name}
            onChange={handleNameChange}
            onFocus={() => playClickSound()}
            className="w-full text-3xl font-black px-6 py-4 rounded-2xl border-4 focus:outline-none focus:ring-4 uppercase"
            style={{
              borderColor: user.color,
              color: user.color
            }}
            placeholder="Entre ton prénom..."
            maxLength={20}
          />
        </div>

        {/* Emoji Selector */}
        <div className="mb-8">
          <label className="block text-2xl font-black text-[#2D1B4E] mb-3">
            😀 Emoji
          </label>
          <div className="grid grid-cols-10 gap-2 max-h-60 overflow-y-auto p-4 bg-gray-50 rounded-2xl">
            {EMOJI_OPTIONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => {
                  setAvatar(emoji);
                  playClickSound();
                }}
                onMouseEnter={() => playClickSound()}
                className={`text-4xl p-3 rounded-xl transition-all hover:scale-125 ${
                  avatar === emoji
                    ? 'bg-white shadow-lg scale-110 ring-4'
                    : 'hover:bg-white/50'
                }`}
                style={{
                  ringColor: avatar === emoji ? user.color : 'transparent'
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col gap-4">
          <div className="flex gap-4">
            <button
              onClick={handleCancel}
              onMouseEnter={() => playClickSound()}
              className="flex-1 bg-gray-300 text-gray-700 font-black text-2xl py-4 px-8 rounded-full shadow-xl transform hover:scale-105 transition-all active:scale-95"
              style={{ fontFamily: 'Fredoka, cursive' }}
            >
              ❌ Annuler
            </button>
            <button
              onClick={handleSave}
              onMouseEnter={() => playClickSound()}
              className="flex-1 text-white font-black text-2xl py-4 px-8 rounded-full shadow-xl transform hover:scale-105 transition-all active:scale-95"
              style={{
                backgroundColor: user.color,
                fontFamily: 'Fredoka, cursive'
              }}
            >
              ✅ Sauvegarder
            </button>
          </div>

          {/* Delete Button */}
          {onDelete && (
            <button
              onClick={handleDelete}
              onMouseEnter={() => playClickSound()}
              className="w-full bg-red-500 text-white font-black text-2xl py-4 px-8 rounded-full shadow-xl transform hover:scale-105 transition-all active:scale-95 hover:bg-red-600"
              style={{ fontFamily: 'Fredoka, cursive' }}
            >
              🗑️ Supprimer le joueur
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
