import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { navigateWithTransition } from "../utils/navigation";
import { playClickSound, playWhooshSound } from "../utils/sounds";
import {
  getAllUsersArray,
  resetAllPoints,
  loadAllUsers,
  saveAllUsers,
} from "../store/usersStore";
import { getBadge } from "../utils/badges";
import type { User } from "../types";
import { STORAGE_KEYS } from "../lib/storageKeys";

const DEFAULT_PIN = "1234";

function getStoredPin(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.parentalPin) || DEFAULT_PIN;
  } catch {
    return DEFAULT_PIN;
  }
}

function formatRelativeDate(lastActivity?: number): string {
  if (!lastActivity) return "Jamais";

  const now = Date.now();
  const diff = now - lastActivity;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) return "Aujourd'hui";
  if (days === 1) return "Hier";
  return `Il y a ${days} jours`;
}

function PinEntry({ onSuccess }: { onSuccess: () => void }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

  const handleDigitClick = (digit: string) => {
    playClickSound();
    if (pin.length < 4) {
      const newPin = pin + digit;
      setPin(newPin);
      setError(false);

      if (newPin.length === 4) {
        if (newPin === getStoredPin()) {
          onSuccess();
        } else {
          setError(true);
          setTimeout(() => {
            setPin("");
            setError(false);
          }, 800);
        }
      }
    }
  };

  const handleDelete = () => {
    playClickSound();
    setPin(pin.slice(0, -1));
    setError(false);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-gradient-to-br from-purple-50 to-blue-50">
      <div className="card-candy p-10 max-w-sm w-full text-center animate-pop-in">
        <h2
          className="text-3xl font-black text-[#2D1B4E] mb-2"
          style={{ fontFamily: "Fredoka, cursive" }}
        >
          🔒 Espace Parents
        </h2>
        <p
          className="text-lg text-gray-500 mb-8"
          style={{ fontFamily: "Baloo 2, cursive" }}
        >
          Entrez le code PIN
        </p>

        {/* PIN dots */}
        <div className="flex justify-center gap-4 mb-8">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`w-5 h-5 rounded-full transition-all ${
                error
                  ? "bg-red-400 animate-bounce-playful"
                  : i < pin.length
                    ? "bg-purple-500 scale-110"
                    : "bg-gray-200"
              }`}
            />
          ))}
        </div>

        {error && (
          <p
            className="text-red-500 text-sm mb-4 font-bold"
            style={{ fontFamily: "Baloo 2, cursive" }}
          >
            Code incorrect
          </p>
        )}

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-3">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "←"].map(
            (digit, i) => (
              <button
                key={i}
                onClick={() => {
                  if (digit === "←") handleDelete();
                  else if (digit !== "") handleDigitClick(digit);
                }}
                disabled={digit === ""}
                className={`h-14 rounded-2xl text-2xl font-black transition-all ${
                  digit === ""
                    ? "invisible"
                    : digit === "←"
                      ? "bg-gray-200 text-gray-600 hover:bg-gray-300 active:scale-95"
                      : "bg-purple-100 text-purple-700 hover:bg-purple-200 active:scale-95"
                }`}
                style={{ fontFamily: "Fredoka, cursive" }}
              >
                {digit}
              </button>
            ),
          )}
        </div>
      </div>
    </div>
  );
}

export function ParentalDashboardPage() {
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    if (authenticated) {
      setUsers(getAllUsersArray());
    }
  }, [authenticated]);

  // Ecouter les changements du store
  useEffect(() => {
    const handleUpdate = () => setUsers(getAllUsersArray());
    window.addEventListener("usersStoreUpdated", handleUpdate);
    return () => window.removeEventListener("usersStoreUpdated", handleUpdate);
  }, []);

  const handleBack = () => {
    playWhooshSound();
    setTimeout(() => navigateWithTransition(navigate, "/"), 100);
  };

  const handleResetPoints = () => {
    playClickSound();
    resetAllPoints();
    // Aussi reset les streaks
    const allUsers = loadAllUsers();
    Object.values(allUsers).forEach((user) => {
      user.streakDays = 0;
      user.lastPlayDate = undefined;
    });
    saveAllUsers(allUsers);
    setUsers(getAllUsersArray());
    setShowResetConfirm(false);
  };

  if (!authenticated) {
    return (
      <div className="relative">
        <button
          onClick={handleBack}
          className="absolute top-6 left-6 z-10 bg-white/80 backdrop-blur-sm rounded-full p-3 shadow-lg hover:scale-110 transition-transform active:scale-95"
          title="Retour"
        >
          <span className="text-2xl">⬅️</span>
        </button>
        <PinEntry onSuccess={() => setAuthenticated(true)} />
      </div>
    );
  }

  const totalPoints = users.reduce((sum, u) => sum + (u.points || 0), 0);
  const mostActive =
    users.length > 0
      ? users.reduce(
          (best, u) => ((u.points || 0) > (best.points || 0) ? u : best),
          users[0]!,
        )
      : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50 p-6">
      {/* Header */}
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8 animate-pop-in">
          <button
            onClick={handleBack}
            className="bg-white/80 backdrop-blur-sm rounded-full p-3 shadow-lg hover:scale-110 transition-transform active:scale-95"
            title="Retour"
          >
            <span className="text-2xl">⬅️</span>
          </button>
          <h1
            className="text-4xl font-black text-[#2D1B4E]"
            style={{ fontFamily: "Fredoka, cursive" }}
          >
            👨‍👩‍👧‍👦 Espace Parents
          </h1>
          <div className="w-12" /> {/* Spacer */}
        </div>

        {/* Statistiques globales */}
        <div
          className="card-candy p-6 mb-8 animate-pop-in"
          style={{ animationDelay: "0.1s" }}
        >
          <h2
            className="text-2xl font-black text-[#2D1B4E] mb-4"
            style={{ fontFamily: "Fredoka, cursive" }}
          >
            📊 Statistiques Famille
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-yellow-100 to-orange-100 rounded-2xl p-4 text-center">
              <p
                className="text-sm text-gray-600 mb-1"
                style={{ fontFamily: "Baloo 2, cursive" }}
              >
                Points totaux
              </p>
              <p
                className="text-3xl font-black text-[#B8860B]"
                style={{ fontFamily: "Fredoka, cursive" }}
              >
                ⭐ {totalPoints}
              </p>
            </div>
            <div className="bg-gradient-to-br from-purple-100 to-pink-100 rounded-2xl p-4 text-center">
              <p
                className="text-sm text-gray-600 mb-1"
                style={{ fontFamily: "Baloo 2, cursive" }}
              >
                Joueur le plus actif
              </p>
              {mostActive ? (
                <p
                  className="text-2xl font-black"
                  style={{
                    fontFamily: "Fredoka, cursive",
                    color: mostActive.color,
                  }}
                >
                  {mostActive.avatar} {mostActive.name}
                </p>
              ) : (
                <p
                  className="text-lg text-gray-400"
                  style={{ fontFamily: "Fredoka, cursive" }}
                >
                  Aucun
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Liste des enfants */}
        <div
          className="space-y-4 mb-8 animate-pop-in"
          style={{ animationDelay: "0.2s" }}
        >
          <h2
            className="text-2xl font-black text-[#2D1B4E]"
            style={{ fontFamily: "Fredoka, cursive" }}
          >
            👧 Profils des enfants
          </h2>

          {users.map((user) => {
            const badge = getBadge(user.points);
            return (
              <div
                key={user.id}
                className="card-candy p-5 flex items-center gap-5"
                style={{ borderColor: user.color }}
              >
                {/* Avatar */}
                <div className="text-5xl flex-shrink-0">{user.avatar}</div>

                {/* Infos */}
                <div className="flex-1 min-w-0">
                  <h3
                    className="text-xl font-black truncate"
                    style={{
                      fontFamily: "Fredoka, cursive",
                      color: user.color,
                    }}
                  >
                    {user.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    <span
                      className="text-sm font-bold"
                      style={{
                        fontFamily: "Baloo 2, cursive",
                        color: badge.color,
                      }}
                    >
                      {badge.emoji} {badge.label}
                    </span>
                    <span
                      className="text-sm font-bold text-[#B8860B]"
                      style={{ fontFamily: "Baloo 2, cursive" }}
                    >
                      ⭐ {user.points} pts
                    </span>
                    {(user.streakDays ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 bg-gradient-to-r from-orange-400 to-red-500 text-white rounded-full py-0.5 px-2 text-xs font-bold">
                        🔥 {user.streakDays} jour
                        {(user.streakDays ?? 0) > 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                  <p
                    className="text-xs text-gray-400 mt-1"
                    style={{ fontFamily: "Baloo 2, cursive" }}
                  >
                    Derniere activite : {formatRelativeDate(user.lastActivity)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Actions */}
        <div className="animate-pop-in" style={{ animationDelay: "0.3s" }}>
          {!showResetConfirm ? (
            <button
              onClick={() => {
                playClickSound();
                setShowResetConfirm(true);
              }}
              className="w-full card-candy p-4 text-center hover:scale-[1.02] transition-transform active:scale-[0.98]"
              style={{ borderColor: "#EF4444" }}
            >
              <span
                className="text-lg font-black text-red-500"
                style={{ fontFamily: "Fredoka, cursive" }}
              >
                🗑️ Reinitialiser tous les points
              </span>
            </button>
          ) : (
            <div
              className="card-candy p-6 text-center"
              style={{ borderColor: "#EF4444" }}
            >
              <p
                className="text-lg font-black text-red-600 mb-4"
                style={{ fontFamily: "Fredoka, cursive" }}
              >
                ⚠️ Etes-vous sur ? Cette action est irreversible.
              </p>
              <p
                className="text-sm text-gray-500 mb-6"
                style={{ fontFamily: "Baloo 2, cursive" }}
              >
                Tous les points et les series de jours seront remis a zero.
              </p>
              <div className="flex gap-4 justify-center">
                <button
                  onClick={() => {
                    playClickSound();
                    setShowResetConfirm(false);
                  }}
                  className="px-8 py-3 rounded-full bg-gray-200 text-gray-700 font-black hover:bg-gray-300 transition-all active:scale-95"
                  style={{ fontFamily: "Fredoka, cursive" }}
                >
                  Annuler
                </button>
                <button
                  onClick={handleResetPoints}
                  className="px-8 py-3 rounded-full bg-red-500 text-white font-black hover:bg-red-600 transition-all active:scale-95"
                  style={{ fontFamily: "Fredoka, cursive" }}
                >
                  Confirmer
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer spacer */}
        <div className="h-12" />
      </div>
    </div>
  );
}
