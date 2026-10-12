import type { User } from "../types";
import {
  playVictorySound,
  playSparkleSound,
  playClickSound,
  playHoverSound,
} from "../utils/sounds";
import { useEffect, useState, useMemo } from "react";
import { useUsersWithPoints } from "../hooks/useUsersWithPoints";
import { useNavigate } from "react-router-dom";
import { navigateWithTransition } from "../utils/navigation";
import { AddUserModal } from "./AddUserModal";
import { OnboardingOverlay } from "./OnboardingOverlay";
import { onboardingDoneStore } from "../store/preferences";
import { addUser } from "../store/usersStore";
import {
  getBadge,
  getNextBadge,
  getProgressToNextBadge,
} from "../utils/badges";

interface UserSelectionProps {
  onSelectUser: (user: User) => void;
}

const floatingEmojis = [
  "🎈",
  "🎪",
  "🎠",
  "🎡",
  "🎢",
  "🎭",
  "🎨",
  "🎯",
  "🎲",
  "🎳",
];

export function UserSelection({ onSelectUser }: UserSelectionProps) {
  const users = useUsersWithPoints();
  const navigate = useNavigate();
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(
    () => !onboardingDoneStore.get(),
  );

  const floatingPositions = useMemo(
    () =>
      floatingEmojis.map(() => ({
        left: Math.random() * 100,
        top: Math.random() * 100,
        duration: 4 + Math.random() * 4,
      })),
    [],
  );

  useEffect(() => {
    playVictorySound();
  }, []);

  const handleUserClick = (user: User) => {
    playSparkleSound();
    setTimeout(() => onSelectUser(user), 200);
  };

  const handleEditClick = (e: React.MouseEvent, user: User) => {
    e.stopPropagation();
    playClickSound();
    setTimeout(
      () => navigateWithTransition(navigate, `/edit-profile/${user.id}`),
      100,
    );
  };

  const handleAddUser = (name: string, avatar: string, color: string) => {
    addUser(name, avatar, color);
    setShowAddUserModal(false);
  };

  const handleAddUserClick = () => {
    playClickSound();
    setShowAddUserModal(true);
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center p-4 md:p-8 overflow-hidden">
      {/* Floating decorative emojis */}
      {floatingEmojis.map((emoji, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="absolute text-6xl opacity-20 pointer-events-none animate-float-soft"
          style={{
            left: `${floatingPositions[i]?.left ?? 0}%`,
            top: `${floatingPositions[i]?.top ?? 0}%`,
            animationDelay: `${i * 0.5}s`,
            animationDuration: `${floatingPositions[i]?.duration ?? 4}s`,
          }}
        >
          {emoji}
        </div>
      ))}

      {/* Magical Title */}
      <div
        className="relative mb-20 text-center animate-pop-in"
        style={{ animationDelay: "0.2s" }}
      >
        <div className="absolute -inset-4 bg-gradient-to-r from-[#FF6B9D] via-[#C06FF0] to-[#6BA3FF] rounded-full blur-3xl opacity-30 animate-pulse"></div>
        <h1
          className="relative text-4xl md:text-6xl lg:text-8xl xl:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B9D] via-[#C06FF0] to-[#6BA3FF] mb-6 animate-bounce-playful"
          style={{ fontFamily: "Fredoka, cursive" }}
        >
          🎮 BIENVENUE! 🎮
        </h1>
        <p
          className="relative text-4xl font-bold text-[#2D1B4E] animate-wiggle"
          style={{ fontFamily: "Baloo 2, cursive", animationDuration: "2s" }}
        >
          Qui veut s'amuser aujourd'hui? ✨
        </p>
      </div>

      {/* Leaderboard / Podium */}
      {users.length > 1 &&
        (() => {
          const ranked = [...users].sort((a, b) => b.points - a.points);
          const podiumEmojis = ["🥇", "🥈", "🥉"];
          return (
            <div
              className="relative mb-16 w-full max-w-3xl animate-pop-in"
              style={{ animationDelay: "0.3s" }}
            >
              <h2
                className="text-4xl font-black text-center text-[#2D1B4E] mb-6"
                style={{ fontFamily: "Fredoka, cursive" }}
              >
                🏆 Classement Famille 🏆
              </h2>
              <div
                className="card-candy p-6"
                style={{ borderColor: "#FFD700" }}
              >
                {ranked.slice(0, 3).map((user, i) => (
                  <div
                    key={user.id}
                    className="flex items-center gap-4 py-3"
                    style={
                      i < ranked.slice(0, 3).length - 1
                        ? { borderBottom: "2px solid #f0e6ff" }
                        : {}
                    }
                  >
                    <span className="text-4xl w-12 text-center">
                      {podiumEmojis[i] ?? `${i + 1}.`}
                    </span>
                    <span className="text-4xl">{user.avatar}</span>
                    <span
                      className="text-2xl font-black flex-1"
                      style={{
                        color: user.color,
                        fontFamily: "Fredoka, cursive",
                      }}
                    >
                      {user.name}
                    </span>
                    <span
                      className="text-xl font-bold"
                      style={{ fontFamily: "Fredoka, cursive" }}
                    >
                      {getBadge(user.points).emoji}
                    </span>
                    <span
                      className="text-2xl font-black text-[#B8860B]"
                      style={{ fontFamily: "Fredoka, cursive" }}
                    >
                      ⭐ {user.points}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

      {/* User Cards Grid */}
      <div className="relative grid grid-cols-2 md:grid-cols-4 gap-10 max-w-7xl w-full mb-16">
        {users.map((user, index) => (
          <div
            key={user.id}
            className="group relative outline-none animate-pop-in"
            style={{ animationDelay: `${0.4 + index * 0.1}s` }}
          >
            {/* Magic glow effect */}
            <div
              className="absolute -inset-2 rounded-[3rem] opacity-0 group-hover:opacity-100 transition-opacity duration-300 animate-pulse-glow"
              style={{
                background: `radial-gradient(circle at 50% 50%, ${user.color}40, transparent 70%)`,
              }}
            ></div>

            {/* Edit Button */}
            <button
              onClick={(e) => handleEditClick(e, user)}
              onMouseEnter={playHoverSound}
              className="absolute -top-3 -right-3 z-20 bg-white text-3xl p-3 rounded-full shadow-xl border-4 transform hover:scale-110 transition-all active:scale-95"
              style={{ borderColor: user.color }}
              title="Modifier le profil"
            >
              ✏️
            </button>

            {/* Card */}
            <button
              onClick={() => handleUserClick(user)}
              onMouseEnter={playHoverSound}
              aria-label={`Choisir ${user.name}`}
              className="card-candy relative overflow-hidden w-full text-left"
              style={{
                borderColor: user.color,
                backgroundColor: "white",
              }}
            >
              {/* Colorful blob background */}
              <div
                className="absolute -top-1/2 -right-1/2 w-full h-full rounded-full opacity-30 group-hover:opacity-50 transition-opacity blur-3xl"
                style={{ backgroundColor: user.color }}
              ></div>

              {/* Content */}
              <div className="relative p-8">
                {/* Avatar with bounce */}
                <div className="text-9xl mb-6 transform transition-all group-hover:scale-125 group-hover:animate-jello">
                  {user.avatar}
                </div>

                {/* Name badge */}
                <div
                  className="rounded-full py-4 px-6 font-black text-3xl text-white shadow-xl transform group-hover:scale-110 transition-transform"
                  style={{
                    backgroundColor: user.color,
                    fontFamily: "Fredoka, cursive",
                  }}
                >
                  {user.name}
                </div>

                {/* Points display */}
                <div className="mt-4 bg-white/90 backdrop-blur-sm rounded-full py-2 px-4 border-4 border-[#FFD93D] shadow-lg">
                  <p
                    className="text-2xl font-black text-[#B8860B]"
                    style={{ fontFamily: "Fredoka, cursive" }}
                  >
                    ⭐ {user.points} points
                  </p>
                </div>

                {/* Badge */}
                {(() => {
                  const badge = getBadge(user.points);
                  const next = getNextBadge(user.points);
                  const progress = getProgressToNextBadge(user.points);
                  return (
                    <div className="mt-3 text-center">
                      <p
                        className="text-xl font-bold"
                        style={{
                          fontFamily: "Fredoka, cursive",
                          color: badge.color,
                        }}
                      >
                        {badge.emoji} {badge.label}
                      </p>
                      {next && (
                        <div className="mt-1">
                          <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${progress}%`,
                                backgroundColor: next.color,
                              }}
                            />
                          </div>
                          <p
                            className="text-xs text-gray-500 mt-1"
                            style={{ fontFamily: "Baloo 2, cursive" }}
                          >
                            {next.emoji} {next.label} dans{" "}
                            {next.minPoints - user.points} pts
                          </p>
                        </div>
                      )}
                      {/* Streak */}
                      {(user.streakDays ?? 0) > 0 && (
                        <div className="mt-2 inline-flex items-center gap-1 bg-gradient-to-r from-orange-400 to-red-500 text-white rounded-full py-1 px-3 shadow-md">
                          <span className="text-base">🔥</span>
                          <span
                            className="text-sm font-black"
                            style={{ fontFamily: "Fredoka, cursive" }}
                          >
                            {user.streakDays} jour
                            {(user.streakDays ?? 0) > 1 ? "s" : ""}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Decorative corner sparkles */}
              <div className="absolute top-4 right-4 text-4xl opacity-0 group-hover:opacity-100 transition-opacity animate-spin-wobble">
                ⭐
              </div>
              <div
                className="absolute bottom-4 left-4 text-4xl opacity-0 group-hover:opacity-100 transition-opacity animate-spin-wobble"
                style={{ animationDelay: "0.5s" }}
              >
                ✨
              </div>
              <div className="absolute top-4 left-4 text-3xl opacity-0 group-hover:opacity-100 transition-opacity animate-bounce-playful">
                🎵
              </div>
              <div
                className="absolute bottom-4 right-4 text-3xl opacity-0 group-hover:opacity-100 transition-opacity animate-bounce-playful"
                style={{ animationDelay: "0.3s" }}
              >
                🎪
              </div>
            </button>
          </div>
        ))}

        {/* Add User Button */}
        <div
          className="group relative outline-none animate-pop-in"
          style={{ animationDelay: `${0.4 + users.length * 0.1}s` }}
        >
          <button
            onClick={handleAddUserClick}
            onMouseEnter={playHoverSound}
            className="card-candy relative overflow-hidden w-full h-full flex flex-col items-center justify-center text-left"
            style={{
              borderColor: "#9370DB",
              backgroundColor: "white",
              minHeight: "400px",
            }}
          >
            {/* Colorful blob background */}
            <div
              className="absolute -top-1/2 -right-1/2 w-full h-full rounded-full opacity-30 group-hover:opacity-50 transition-opacity blur-3xl"
              style={{ backgroundColor: "#9370DB" }}
            ></div>

            {/* Content */}
            <div className="relative text-center">
              {/* Plus icon with bounce */}
              <div className="text-9xl mb-6 transform transition-all group-hover:scale-125 group-hover:animate-jello">
                ➕
              </div>

              {/* Text badge */}
              <div
                className="rounded-full py-4 px-6 font-black text-3xl text-white shadow-xl transform group-hover:scale-110 transition-transform"
                style={{
                  backgroundColor: "#9370DB",
                  fontFamily: "Fredoka, cursive",
                }}
              >
                NOUVEAU JOUEUR
              </div>
            </div>

            {/* Decorative corner sparkles */}
            <div className="absolute top-4 right-4 text-4xl opacity-0 group-hover:opacity-100 transition-opacity animate-spin-wobble">
              ⭐
            </div>
            <div
              className="absolute bottom-4 left-4 text-4xl opacity-0 group-hover:opacity-100 transition-opacity animate-spin-wobble"
              style={{ animationDelay: "0.5s" }}
            >
              ✨
            </div>
            <div className="absolute top-4 left-4 text-3xl opacity-0 group-hover:opacity-100 transition-opacity animate-bounce-playful">
              🎵
            </div>
            <div
              className="absolute bottom-4 right-4 text-3xl opacity-0 group-hover:opacity-100 transition-opacity animate-bounce-playful"
              style={{ animationDelay: "0.3s" }}
            >
              🎪
            </div>
          </button>
        </div>
      </div>

      {/* Add User Modal */}
      {showAddUserModal && (
        <AddUserModal
          onSave={handleAddUser}
          onCancel={() => setShowAddUserModal(false)}
        />
      )}

      {/* Onboarding overlay for first-time visitors */}
      {showOnboarding && (
        <OnboardingOverlay onComplete={() => setShowOnboarding(false)} />
      )}

      {/* Bouton discret Espace Parents */}
      <button
        onClick={() => {
          playClickSound();
          setTimeout(() => navigateWithTransition(navigate, "/parents"), 100);
        }}
        className="mt-4 text-sm text-gray-400 hover:text-gray-600 transition-colors opacity-60 hover:opacity-100"
        style={{ fontFamily: "Baloo 2, cursive" }}
      >
        👨‍👩‍👧‍👦 Espace Parents
      </button>
    </div>
  );
}
