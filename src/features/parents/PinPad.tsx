import { useEffect, useRef, useState } from "react";
import { playClickSound } from "../../lib/sounds";

interface PinPadProps {
  title: string;
  subtitle: string;
  // Affiché quand onComplete refuse le code
  errorMessage?: string;
  // Appelé avec les 4 chiffres saisis ; retourne false si le code est refusé
  onComplete: (pin: string) => boolean;
}

// Pavé numérique pour saisir un code à 4 chiffres
export function PinPad({
  title,
  subtitle,
  errorMessage,
  onComplete,
}: PinPadProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  const handleDigitClick = (digit: string) => {
    playClickSound();
    if (pin.length < 4) {
      const newPin = pin + digit;
      setPin(newPin);
      setError(false);

      if (newPin.length === 4 && !onComplete(newPin)) {
        setError(true);
        resetTimer.current = setTimeout(() => {
          setPin("");
          setError(false);
        }, 800);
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
        <h2 className="text-3xl font-bold text-foreground mb-2 font-display">
          {title}
        </h2>
        <p className="text-lg text-gray-500 mb-8 font-body">{subtitle}</p>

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

        {error && errorMessage && (
          <p className="text-red-500 text-sm mb-4 font-bold font-body">
            {errorMessage}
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
                className={`h-14 rounded-2xl text-2xl font-bold transition-all ${
                  digit === ""
                    ? "invisible"
                    : digit === "←"
                      ? "bg-gray-200 text-gray-600 hover:bg-gray-300 active:scale-95"
                      : "bg-purple-100 text-purple-700 hover:bg-purple-200 active:scale-95"
                } font-display`}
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
