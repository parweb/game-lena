import { useState, useEffect, useCallback, useRef } from "react";
import { getWeeklyChallenges, getChallengeProgress } from "../utils/challenges";
import type { Challenge } from "../utils/challenges";
import { getISOWeek } from "../utils/dates";
import {
  getChallengeData,
  claimChallengeReward,
} from "../store/challengeStore";
import { awardPoints } from "../store/progress";
import { playSparkleSound, playVictorySound } from "../utils/sounds";

interface WeeklyChallengesProps {
  userId: string;
  userColor: string;
}

export function WeeklyChallenges({ userId, userColor }: WeeklyChallengesProps) {
  const [challenges] = useState<Challenge[]>(() => getWeeklyChallenges());
  const [challengeData, setChallengeData] = useState(() =>
    getChallengeData(userId),
  );
  const [claimedAnimations, setClaimedAnimations] = useState<Set<string>>(
    new Set(),
  );
  const claimTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const weekNum = getISOWeek().week;

  // Rafraichir les donnees quand le store change
  const refreshData = useCallback(() => {
    setChallengeData(getChallengeData(userId));
  }, [userId]);

  useEffect(() => {
    refreshData();

    window.addEventListener("challengeDataUpdated", refreshData);
    return () => {
      window.removeEventListener("challengeDataUpdated", refreshData);
      clearTimeout(claimTimerRef.current);
    };
  }, [refreshData]);

  const handleClaimReward = (challenge: Challenge) => {
    const success = claimChallengeReward(userId, challenge.id);
    if (success) {
      awardPoints(userId, challenge.reward, {
        reason: `Defi complete: ${challenge.title}`,
      });
      playVictorySound();

      // Animation de reclamation
      setClaimedAnimations((prev) => new Set(prev).add(challenge.id));
      claimTimerRef.current = setTimeout(() => {
        setClaimedAnimations((prev) => {
          const next = new Set(prev);
          next.delete(challenge.id);
          return next;
        });
      }, 1500);

      // Rafraichir apres la reclamation
      refreshData();
    }
  };

  return (
    <div
      className="card-candy animate-pop-in max-w-4xl mx-auto mb-8"
      style={{
        borderColor: "#FFD700",
        borderWidth: "4px",
        background:
          "linear-gradient(135deg, #FFF9E6 0%, #FFF3CC 50%, #FFF9E6 100%)",
        animationDelay: "0.15s",
      }}
    >
      {/* En-tete */}
      <div className="flex items-center justify-between mb-5 px-2">
        <div className="flex items-center gap-3">
          <span className="text-4xl animate-bounce-playful" aria-hidden="true">
            🏅
          </span>
          <h2
            className="text-2xl md:text-3xl font-black text-[#2D1B4E]"
            style={{ fontFamily: "Fredoka, cursive" }}
          >
            Defis de la semaine
          </h2>
        </div>
        <span
          className="text-lg font-bold text-[#B8860B] bg-white/60 px-4 py-1 rounded-full"
          style={{ fontFamily: "Baloo 2, cursive" }}
        >
          Semaine {weekNum}
        </span>
      </div>

      {/* Liste des defis */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {challenges.map((challenge, index) => {
          const progress = getChallengeProgress(challengeData, challenge);
          const isCompleted = progress >= challenge.target;
          const isClaimed = challengeData.claimedRewards.includes(challenge.id);
          const isClaimAnimating = claimedAnimations.has(challenge.id);
          const percentage = Math.min((progress / challenge.target) * 100, 100);

          return (
            <div
              key={challenge.id}
              className="relative rounded-2xl p-4 transition-all"
              style={{
                background: isCompleted
                  ? "linear-gradient(135deg, #E8F5E9, #C8E6C9)"
                  : "white",
                border: isCompleted ? "3px solid #4CAF50" : "3px solid #E0E0E0",
                animationDelay: `${0.2 + index * 0.1}s`,
                transform: isClaimAnimating ? "scale(1.05)" : "scale(1)",
                transition: "transform 0.3s ease",
              }}
            >
              {/* Emoji et titre */}
              <div className="flex items-center gap-2 mb-2">
                <span
                  className={`text-3xl ${isCompleted ? "animate-bounce-playful" : ""}`}
                >
                  {challenge.emoji}
                </span>
                <div className="flex-1 min-w-0">
                  <h3
                    className="text-lg font-black text-[#2D1B4E] truncate"
                    style={{ fontFamily: "Fredoka, cursive" }}
                  >
                    {challenge.title}
                  </h3>
                  <p
                    className="text-sm font-bold text-gray-500 truncate"
                    style={{ fontFamily: "Baloo 2, cursive" }}
                  >
                    {challenge.description}
                  </p>
                </div>
              </div>

              {/* Barre de progression */}
              <div className="mb-2">
                <div className="flex justify-between items-center mb-1">
                  <span
                    className="text-sm font-black"
                    style={{
                      color: isCompleted ? "#4CAF50" : userColor,
                      fontFamily: "Fredoka, cursive",
                    }}
                  >
                    {Math.min(progress, challenge.target)}/{challenge.target}
                  </span>
                  {isCompleted && !isClaimed && (
                    <span className="text-xs font-bold text-[#4CAF50]">
                      Complete !
                    </span>
                  )}
                  {isClaimed && (
                    <span className="text-xs font-bold text-[#4CAF50]">
                      Recompense recue !
                    </span>
                  )}
                </div>
                <div
                  className="w-full h-3 rounded-full overflow-hidden"
                  style={{ backgroundColor: "#E0E0E0" }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: `${percentage}%`,
                      background: isCompleted
                        ? "linear-gradient(90deg, #4CAF50, #8BC34A)"
                        : `linear-gradient(90deg, ${userColor}, ${userColor}CC)`,
                    }}
                  />
                </div>
              </div>

              {/* Recompense / Bouton */}
              <div className="flex items-center justify-between">
                <span
                  className="text-sm font-bold"
                  style={{
                    color: "#B8860B",
                    fontFamily: "Baloo 2, cursive",
                  }}
                >
                  🎁 +{challenge.reward} points
                </span>

                {isCompleted && !isClaimed && (
                  <button
                    onClick={() => {
                      playSparkleSound();
                      handleClaimReward(challenge);
                    }}
                    className="text-sm font-black text-white py-1 px-3 rounded-full transform hover:scale-110 transition-all active:scale-95 shadow-lg"
                    style={{
                      background: "linear-gradient(135deg, #FFD700, #FFA000)",
                      fontFamily: "Fredoka, cursive",
                    }}
                  >
                    Recuperer !
                  </button>
                )}

                {isClaimed && <span className="text-2xl">✅</span>}
              </div>

              {/* Animation de completion */}
              {isClaimAnimating && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-6xl animate-pop-in">🎉</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
