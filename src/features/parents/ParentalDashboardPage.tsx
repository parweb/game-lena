import { useState } from "react";
import { useAppNavigate } from "../../app/useAppNavigate";
import { playClickSound, playWhooshSound } from "../../lib/sounds";
import { resetAllProgress } from "../players/usersStore";
import { useUsers } from "../players/useUsers";
import { getBadge } from "../players/badges";
import { checkParentalPin, setParentalPin } from "../../lib/preferences";
import { PinPad } from "./PinPad";
import { useStore } from "../../lib/useStore";
import { historyStore } from "../progress/gameHistoryStore";
import { currentStreak } from "../progress/streak";
import { dateKey, formatRelativeDate } from "../../lib/dates";

export function ParentalDashboardPage() {
  const go = useAppNavigate();
  const [authenticated, setAuthenticated] = useState(false);
  const users = useUsers();
  const history = useStore(historyStore);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  // Changement de code : null, puis le nouveau code à confirmer
  const [pinChange, setPinChange] = useState<{ newPin?: string } | null>(null);
  const [pinChanged, setPinChanged] = useState(false);

  const handleBack = () => {
    playWhooshSound();
    go("/", { delay: 100 });
  };

  const handleResetStars = () => {
    playClickSound();
    resetAllProgress();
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
        <PinPad
          title="🔒 Espace Parents"
          subtitle="Entrez le code PIN"
          errorMessage="Code incorrect"
          onComplete={(pin) => {
            const valid = checkParentalPin(pin);
            if (valid) setAuthenticated(true);
            return valid;
          }}
        />
      </div>
    );
  }

  if (pinChange) {
    const { newPin } = pinChange;
    return (
      <div className="relative">
        <button
          onClick={() => {
            playClickSound();
            setPinChange(null);
          }}
          className="absolute top-6 left-6 z-10 bg-white/80 backdrop-blur-sm rounded-full p-3 shadow-lg hover:scale-110 transition-transform active:scale-95"
          title="Annuler"
        >
          <span className="text-2xl">⬅️</span>
        </button>
        {newPin === undefined ? (
          <PinPad
            key="new"
            title="🔑 Nouveau code"
            subtitle="Choisissez un code à 4 chiffres"
            onComplete={(pin) => {
              setPinChange({ newPin: pin });
              return true;
            }}
          />
        ) : (
          <PinPad
            key="confirm"
            title="🔑 Nouveau code"
            subtitle="Saisissez-le une seconde fois"
            errorMessage="Les deux codes sont différents"
            onComplete={(pin) => {
              if (pin !== newPin || !setParentalPin(pin)) return false;
              setPinChange(null);
              setPinChanged(true);
              return true;
            }}
          />
        )}
      </div>
    );
  }

  const totalStars = users.reduce((sum, u) => sum + (u.stars || 0), 0);
  // Le plus actif : celui qui a joué le plus de parties (parmi les dernières
  // que retient l'historique) ; personne tant qu'aucune partie n'est jouée
  const playsOf = (userId: string) => history[userId]?.length ?? 0;
  const mostActive = users.reduce<(typeof users)[number] | null>(
    (best, u) => (playsOf(u.id) > (best ? playsOf(best.id) : 0) ? u : best),
    null,
  );
  const today = dateKey();

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50 p-6">
      {/* En-tête */}
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8 animate-pop-in">
          <button
            onClick={handleBack}
            className="bg-white/80 backdrop-blur-sm rounded-full p-3 shadow-lg hover:scale-110 transition-transform active:scale-95"
            title="Retour"
          >
            <span className="text-2xl">⬅️</span>
          </button>
          <h1 className="text-4xl font-bold text-foreground font-display">
            👨‍👩‍👧‍👦 Espace Parents
          </h1>
          <div className="w-12" /> {/* Pour centrer le titre */}
        </div>

        {/* Statistiques globales */}
        <div className="card-candy p-6 mb-8 animate-pop-in [animation-delay:0.1s]">
          <h2 className="text-2xl font-bold text-foreground mb-4 font-display">
            📊 Statistiques Famille
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-yellow-100 to-orange-100 rounded-2xl p-4 text-center">
              <p className="text-sm text-gray-600 mb-1 font-body">
                Étoiles au total
              </p>
              <p className="text-3xl font-bold text-gold font-display">
                ⭐ {totalStars}
              </p>
            </div>
            <div className="bg-gradient-to-br from-purple-100 to-pink-100 rounded-2xl p-4 text-center">
              <p className="text-sm text-gray-600 mb-1 font-body">
                Joueur le plus actif
              </p>
              {mostActive ? (
                <p
                  className="text-2xl font-bold font-display"
                  style={{
                    color: mostActive.color,
                  }}
                >
                  {mostActive.avatar} {mostActive.name}
                </p>
              ) : (
                <p className="text-lg text-gray-400 font-display">
                  Aucune partie jouée
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Liste des enfants */}
        <div className="space-y-4 mb-8 animate-pop-in [animation-delay:0.2s]">
          <h2 className="text-2xl font-bold text-foreground font-display">
            👧 Profils des enfants
          </h2>

          {users.map((user) => {
            const badge = getBadge(user.stars);
            const streak = currentStreak(
              user.lastPlayDate,
              user.streakDays,
              today,
            );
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
                    className="text-xl font-bold truncate font-display"
                    style={{
                      color: user.color,
                    }}
                  >
                    {user.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    <span
                      className="text-sm font-bold font-body"
                      style={{
                        color: badge.color,
                      }}
                    >
                      {badge.emoji} {badge.label}
                    </span>
                    <span className="text-sm font-bold text-gold font-body">
                      ⭐ {user.stars}
                    </span>
                    {streak > 0 && (
                      <span className="inline-flex items-center gap-1 bg-gradient-to-r from-orange-400 to-red-500 text-white rounded-full py-0.5 px-2 text-xs font-bold">
                        🔥 {streak} jour{streak > 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-1 font-body">
                    Dernière activité : {formatRelativeDate(user.lastActivity)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Actions */}
        <div className="animate-pop-in [animation-delay:0.3s]">
          {pinChanged && (
            <p
              role="status"
              className="text-center text-lg font-bold text-success mb-4 font-display"
            >
              ✅ Code modifié
            </p>
          )}
          <button
            onClick={() => {
              playClickSound();
              setPinChanged(false);
              setPinChange({});
            }}
            className="w-full card-candy p-4 mb-4 text-center hover:scale-[1.02] active:scale-[0.98] border-candy-purple"
          >
            <span className="text-lg font-bold text-candy-purple font-display">
              🔑 Changer le code
            </span>
          </button>
          {!showResetConfirm ? (
            <button
              onClick={() => {
                playClickSound();
                setShowResetConfirm(true);
              }}
              className="w-full card-candy p-4 text-center hover:scale-[1.02] active:scale-[0.98] border-red-500"
            >
              <span className="text-lg font-bold text-red-500 font-display">
                🗑️ Réinitialiser toutes les étoiles et les records
              </span>
            </button>
          ) : (
            <div className="card-candy p-6 text-center border-red-500">
              <p className="text-lg font-bold text-red-600 mb-4 font-display">
                ⚠️ Êtes-vous sûr ? Cette action est irréversible.
              </p>
              <p className="text-sm text-gray-500 mb-2 font-body">
                Pour tous les joueurs, seront remis à zéro : les étoiles, les
                séries de jours, les défis de la semaine (récompenses
                comprises), les records et sauvegardes des jeux.
              </p>
              <p className="text-sm text-gray-500 mb-6 font-body">
                Les joueurs et la liste de leurs parties sont gardés, sans leurs
                étoiles.
              </p>
              <div className="flex gap-4 justify-center">
                <button
                  onClick={() => {
                    playClickSound();
                    setShowResetConfirm(false);
                  }}
                  className="px-8 py-3 rounded-full bg-gray-200 text-gray-700 font-bold hover:bg-gray-300 transition-all active:scale-95 font-display"
                >
                  Annuler
                </button>
                <button
                  onClick={handleResetStars}
                  className="px-8 py-3 rounded-full bg-red-500 text-white font-bold hover:bg-red-600 transition-all active:scale-95 font-display"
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
