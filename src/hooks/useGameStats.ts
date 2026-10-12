import { useMemo } from "react";
import { historyStore, computeGameStats } from "../store/gameHistoryStore";
import type { GameStatsSummary } from "../store/gameHistoryStore";
import { useStore } from "../lib/useStore";

// Statistiques de jeu d'un utilisateur, toujours à jour
export function useGameStats(userId: string): GameStatsSummary {
  const history = useStore(historyStore);
  return useMemo(
    () => computeGameStats(history[userId] ?? []),
    [history, userId],
  );
}
