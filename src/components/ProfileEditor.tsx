import { useState } from "react";
import type { User } from "../types";
import {
  playClickSound,
  playSparkleSound,
  playHoverSound,
} from "../utils/sounds";
import { EMOJI_OPTIONS, COLOR_OPTIONS } from "../constants";
import { getUserCount } from "../store/usersStore";
import { useModalBehavior } from "../hooks/useModalBehavior";

interface ProfileEditorProps {
  user: User;
  onSave: (name: string, avatar: string, color: string) => void;
  onCancel: () => void;
  onDelete?: () => void;
}

export function ProfileEditor({
  user,
  onSave,
  onCancel,
  onDelete,
}: ProfileEditorProps) {
  const modalRef = useModalBehavior(onCancel);
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar);
  const [color, setColor] = useState(user.color);
  const [error, setError] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const isLastUser = getUserCount() <= 1;

  const handleSave = () => {
    if (name.trim() === "") {
      setError("Le prénom ne peut pas être vide!");
      return;
    }
    setError("");
    playSparkleSound();
    onSave(name.trim().toUpperCase(), avatar, color);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value.toUpperCase());
    if (error) setError("");
  };

  const handleDelete = () => {
    if (onDelete) {
      playClickSound();
      onDelete();
    }
  };

  const handleCancel = () => {
    playClickSound();
    onCancel();
  };

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-title"
      tabIndex={-1}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-8 z-50 animate-pop-in"
    >
      <div
        className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-8 border-8 animate-pop-in max-h-[95vh] overflow-y-auto"
        style={{
          borderColor: color,
          fontFamily: "Fredoka, cursive",
        }}
      >
        {/* Header */}
        <div className="text-center mb-8">
          <h2
            id="edit-profile-title"
            className="text-5xl font-black text-foreground mb-2"
          >
            ✏️ Modifier le profil
          </h2>
          <p className="text-2xl font-bold" style={{ color }}>
            Personnalise ton avatar!
          </p>
        </div>

        {/* Current Selection Display */}
        <div className="flex items-center justify-center gap-6 mb-8 bg-gradient-to-r from-purple-100 to-pink-100 p-6 rounded-2xl">
          <div className="text-9xl animate-bounce-playful">{avatar}</div>
          <div className="text-left">
            <p className="text-sm font-bold text-gray-500 uppercase">Aperçu</p>
            <p className="text-4xl font-black" style={{ color }}>
              {name || "???"}
            </p>
          </div>
        </div>

        {/* Name Input */}
        <div className="mb-6">
          <label className="block text-2xl font-black text-foreground mb-3">
            📝 Prénom
          </label>
          <input
            type="text"
            value={name}
            onChange={handleNameChange}
            onFocus={() => playClickSound()}
            className={`w-full text-3xl font-black px-6 py-4 rounded-2xl border-4 focus:outline-none focus:ring-4 uppercase ${error ? "border-red-400 ring-red-200" : ""}`}
            style={{
              borderColor: error ? undefined : color,
              color: color,
            }}
            placeholder="Entre ton prénom..."
            maxLength={20}
          />
          {error && (
            <p className="mt-2 text-xl font-bold text-red-500 animate-bounce-playful">
              ⚠️ {error}
            </p>
          )}
        </div>

        {/* Color Selector */}
        <div className="mb-6">
          <label className="block text-2xl font-black text-foreground mb-3">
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
                onMouseEnter={playHoverSound}
                className={`p-4 rounded-xl transition-all hover:scale-110 ${
                  color === colorOption.value
                    ? "scale-110 ring-4 ring-offset-2"
                    : ""
                }`}
                style={{
                  backgroundColor: colorOption.value,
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
          <label className="block text-2xl font-black text-foreground mb-3">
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
                onMouseEnter={playHoverSound}
                className={`text-4xl p-3 rounded-xl transition-all hover:scale-125 ${
                  avatar === emoji
                    ? "bg-white shadow-lg scale-110 ring-4"
                    : "hover:bg-white/50"
                }`}
                style={{
                  outlineColor: avatar === emoji ? color : "transparent",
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
              onMouseEnter={playHoverSound}
              className="flex-1 bg-gray-300 text-gray-700 font-black text-2xl py-4 px-8 rounded-full shadow-xl transform hover:scale-105 transition-all active:scale-95"
              style={{ fontFamily: "Fredoka, cursive" }}
            >
              ❌ Annuler
            </button>
            <button
              onClick={handleSave}
              onMouseEnter={playHoverSound}
              className="flex-1 text-white font-black text-2xl py-4 px-8 rounded-full shadow-xl transform hover:scale-105 transition-all active:scale-95"
              style={{
                backgroundColor: color,
                fontFamily: "Fredoka, cursive",
              }}
            >
              ✅ Sauvegarder
            </button>
          </div>

          {/* Delete Button */}
          {onDelete && !showDeleteConfirm && (
            <button
              onClick={() => {
                if (isLastUser) return;
                playClickSound();
                setShowDeleteConfirm(true);
              }}
              onMouseEnter={playHoverSound}
              disabled={isLastUser}
              className={`w-full font-black text-2xl py-4 px-8 rounded-full shadow-xl transform transition-all active:scale-95 ${
                isLastUser
                  ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                  : "bg-red-500 text-white hover:scale-105 hover:bg-red-600"
              }`}
              style={{ fontFamily: "Fredoka, cursive" }}
            >
              {isLastUser
                ? "🔒 Dernier joueur (non supprimable)"
                : "🗑️ Supprimer le joueur"}
            </button>
          )}

          {/* Delete Confirmation */}
          {showDeleteConfirm && (
            <div className="bg-red-50 border-4 border-red-300 rounded-2xl p-6 animate-pop-in">
              <p className="text-2xl font-black text-red-600 text-center mb-4">
                ⚠️ Supprimer {user.name} ?
              </p>
              <p className="text-lg text-red-500 text-center mb-6">
                Tous ses points seront perdus !
              </p>
              <div className="flex gap-4">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  onMouseEnter={playHoverSound}
                  className="flex-1 bg-gray-300 text-gray-700 font-black text-xl py-3 px-6 rounded-full shadow-xl transform hover:scale-105 transition-all active:scale-95"
                  style={{ fontFamily: "Fredoka, cursive" }}
                >
                  Non, garder
                </button>
                <button
                  onClick={handleDelete}
                  onMouseEnter={playHoverSound}
                  className="flex-1 bg-red-500 text-white font-black text-xl py-3 px-6 rounded-full shadow-xl transform hover:scale-105 transition-all active:scale-95 hover:bg-red-600"
                  style={{ fontFamily: "Fredoka, cursive" }}
                >
                  Oui, supprimer
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
