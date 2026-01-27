import { useState } from 'react';
import { playClickSound, playSparkleSound } from '../utils/sounds';

interface AddUserModalProps {
  onSave: (name: string, avatar: string, color: string) => void;
  onCancel: () => void;
}

const EMOJI_OPTIONS = [
  '🦄', '🚀', '🦖', '🦁', '🐨', '🐼', '🦊', '🐯', '🐸', '🦋',
  '🌈', '⭐', '🎨', '🎮', '🎪', '🎭', '🎯', '🎸', '🎺', '🎹',
  '🍕', '🍰', '🍦', '🍓', '🍇', '🍉', '🍌', '🍒', '🍑', '🍍',
  '⚽', '🏀', '🎾', '🏐', '🏈', '⚾', '🥎', '🏓', '🏸', '🏒',
  '🌟', '💫', '✨', '💖', '💝', '💗', '💕', '💞', '💓', '💘'
];

const COLOR_OPTIONS = [
  { name: 'Rose', value: '#FF69B4' },
  { name: 'Bleu', value: '#4169E1' },
  { name: 'Rouge', value: '#e14141' },
  { name: 'Vert', value: '#32CD32' },
  { name: 'Jaune', value: '#FFD700' },
  { name: 'Orange', value: '#FF8C00' },
  { name: 'Violet', value: '#9370DB' },
  { name: 'Turquoise', value: '#40E0D0' },
  { name: 'Corail', value: '#FF6B6B' },
  { name: 'Indigo', value: '#6366F1' }
];

export function AddUserModal({ onSave, onCancel }: AddUserModalProps) {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('🎮');
  const [color, setColor] = useState('#FF69B4');

  const handleSave = () => {
    if (name.trim() === '') {
      alert('Le prénom ne peut pas être vide!');
      return;
    }
    playSparkleSound();
    onSave(name.trim().toUpperCase(), avatar, color);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value.toUpperCase());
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
          borderColor: color,
          fontFamily: 'Fredoka, cursive'
        }}
      >
        {/* Header */}
        <div className="text-center mb-8">
          <h2 className="text-5xl font-black text-[#2D1B4E] mb-2">
            ➕ Ajouter un joueur
          </h2>
          <p className="text-2xl font-bold" style={{ color }}>
            Crée ton nouvel avatar!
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
              style={{ color }}
            >
              {name || '???'}
            </p>
            <p className="text-lg font-bold text-gray-600 mt-1">⭐ 0 points</p>
          </div>
        </div>

        {/* Name Input */}
        <div className="mb-6">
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
              borderColor: color,
              color: color
            }}
            placeholder="Entre ton prénom..."
            maxLength={20}
            autoFocus
          />
        </div>

        {/* Color Selector */}
        <div className="mb-6">
          <label className="block text-2xl font-black text-[#2D1B4E] mb-3">
            🎨 Couleur
          </label>
          <div className="grid grid-cols-5 gap-3">
            {COLOR_OPTIONS.map((colorOption) => (
              <button
                key={colorOption.value}
                onClick={() => {
                  setColor(colorOption.value);
                  playClickSound();
                }}
                onMouseEnter={() => playClickSound()}
                className={`p-4 rounded-xl transition-all hover:scale-110 ${
                  color === colorOption.value
                    ? 'scale-110 ring-4 ring-offset-2'
                    : ''
                }`}
                style={{
                  backgroundColor: colorOption.value,
                  ringColor: colorOption.value
                }}
                title={colorOption.name}
              >
                <div className="w-full h-8"></div>
              </button>
            ))}
          </div>
        </div>

        {/* Emoji Selector */}
        <div className="mb-8">
          <label className="block text-2xl font-black text-[#2D1B4E] mb-3">
            😀 Emoji
          </label>
          <div className="grid grid-cols-10 gap-2 max-h-48 overflow-y-auto p-4 bg-gray-50 rounded-2xl">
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
                  ringColor: avatar === emoji ? color : 'transparent'
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        {/* Buttons */}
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
              backgroundColor: color,
              fontFamily: 'Fredoka, cursive'
            }}
          >
            ✅ Créer
          </button>
        </div>
      </div>
    </div>
  );
}
