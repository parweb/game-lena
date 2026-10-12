import { useMemo } from "react";
import { challengesStore, currentWeekData } from "./challengeStore";
import type { ChallengeData } from "./challengeStore";
import { useStore } from "../../lib/useStore";

// Progression des défis d'un utilisateur pour la semaine en cours
export function useChallengeData(userId: string): ChallengeData {
  const challenges = useStore(challengesStore);
  return useMemo(
    () => currentWeekData(challenges, userId),
    [challenges, userId],
  );
}
