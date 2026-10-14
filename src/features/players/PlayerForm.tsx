import { useState } from "react";
import type { ReactNode } from "react";
import {
  playClickSound,
  playSparkleSound,
  playHoverSound,
} from "../../lib/sounds";
import { EMOJI_OPTIONS, COLOR_OPTIONS } from "./playerOptions";
import { Modal } from "../../ui/Modal";

interface PlayerFormProps {
  titleId: string;
  title: string;
  subtitle: string;
  submitLabel: string;
  // Profil de départ ; un nouveau joueur par défaut
  initial?: { name: string; avatar: string; color: string };
  // Ligne affichée sous le prénom dans l'aperçu
  previewDetail?: ReactNode;
  autoFocus?: boolean;
  onSubmit: (name: string, avatar: string, color: string) => void;
  onCancel: () => void;
  // Actions supplémentaires, sous les boutons
  children?: ReactNode;
}

const NEW_PLAYER = { name: "", avatar: "🎮", color: "#FF69B4" };

// Formulaire d'un joueur (prénom, couleur, emoji), pour la création comme pour la modification
export function PlayerForm({
  titleId,
  title,
  subtitle,
  submitLabel,
  initial = NEW_PLAYER,
  previewDetail,
  autoFocus,
  onSubmit,
  onCancel,
  children,
}: PlayerFormProps) {
  const [name, setName] = useState(initial.name);
  const [avatar, setAvatar] = useState(initial.avatar);
  const [color, setColor] = useState(initial.color);
  const [error, setError] = useState("");

  const handleSave = () => {
    if (name.trim() === "") {
      setError("Le prénom ne peut pas être vide !");
      return;
    }
    setError("");
    playSparkleSound();
    // Le store l'enregistre en majuscules ; ici on l'affiche seulement ainsi
    onSubmit(name.trim(), avatar, color);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
    if (error) setError("");
  };

  const handleCancel = () => {
    playClickSound();
    onCancel();
  };

  return (
    <Modal
      labelledBy={titleId}
      onClose={onCancel}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-8 z-50 animate-pop-in"
    >
      <div
        className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-8 border-8 animate-pop-in max-h-[95vh] overflow-y-auto font-display"
        style={
          {
            borderColor: color,
            "--player-color": color,
          } as React.CSSProperties
        }
      >
        {/* En-tête */}
        <div className="text-center mb-8">
          <h2 id={titleId} className="text-5xl font-bold text-foreground mb-2">
            {title}
          </h2>
          <p className="text-2xl font-bold" style={{ color }}>
            {subtitle}
          </p>
        </div>

        {/* Aperçu */}
        <div className="flex items-center justify-center gap-6 mb-8 bg-gradient-to-r from-purple-100 to-pink-100 p-6 rounded-2xl">
          <div className="text-9xl animate-bounce-playful">{avatar}</div>
          <div className="text-left">
            <p className="text-sm font-bold text-gray-500 uppercase">Aperçu</p>
            <p className="text-4xl font-bold uppercase" style={{ color }}>
              {name || "???"}
            </p>
            {previewDetail}
          </div>
        </div>

        {/* Prénom */}
        <div className="mb-6">
          <label className="block text-2xl font-bold text-foreground mb-3">
            📝 Prénom
          </label>
          <input
            type="text"
            value={name}
            onChange={handleNameChange}
            onFocus={() => playClickSound()}
            className={`w-full text-3xl font-bold px-6 py-4 rounded-2xl border-4 focus:outline-none focus:ring-4 uppercase ${error ? "border-red-400 ring-red-200" : ""}`}
            style={{
              borderColor: error ? undefined : color,
              color: color,
            }}
            placeholder="Entre ton prénom..."
            maxLength={20}
            autoFocus={autoFocus}
          />
          {error && (
            <p className="mt-2 text-xl font-bold text-red-500 animate-bounce-playful">
              ⚠️ {error}
            </p>
          )}
        </div>

        {/* Couleur */}
        <div className="mb-6">
          <label className="block text-2xl font-bold text-foreground mb-3">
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

        {/* Emoji */}
        <div className="mb-8">
          <label className="block text-2xl font-bold text-foreground mb-3">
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
                    ? "bg-white shadow-lg scale-110 ring-4 ring-(--player-color)"
                    : "hover:bg-white/50"
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        {/* Boutons */}
        <div className="flex flex-col gap-4">
          <div className="flex gap-4">
            <button
              onClick={handleCancel}
              onMouseEnter={playHoverSound}
              className="flex-1 bg-gray-300 text-gray-700 font-bold text-2xl py-4 px-8 rounded-full shadow-xl transform hover:scale-105 transition-all active:scale-95 font-display"
            >
              ❌ Annuler
            </button>
            <button
              onClick={handleSave}
              onMouseEnter={playHoverSound}
              className="flex-1 text-white font-bold text-2xl py-4 px-8 rounded-full shadow-xl transform hover:scale-105 transition-all active:scale-95 font-display"
              style={{
                backgroundColor: color,
              }}
            >
              {submitLabel}
            </button>
          </div>

          {children}
        </div>
      </div>
    </Modal>
  );
}
