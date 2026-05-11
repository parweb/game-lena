import { useNavigate } from "react-router-dom";
import { navigateWithTransition } from "../utils/navigation";

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-400 via-pink-300 to-yellow-200 flex items-center justify-center p-4">
      <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl p-8 md:p-12 max-w-md w-full text-center">
        <div className="text-8xl mb-4">🗺️</div>
        <h1
          className="text-3xl md:text-4xl font-bold text-purple-600 mb-3"
          style={{ fontFamily: "Fredoka, sans-serif" }}
        >
          Oups !
        </h1>
        <p
          className="text-lg text-gray-600 mb-8"
          style={{ fontFamily: "Fredoka, sans-serif" }}
        >
          Cette page n'existe pas... Tu t'es peut-être perdu(e) en chemin !
        </p>
        <button
          onClick={() => navigateWithTransition(navigate, "/")}
          className="px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold text-lg rounded-full shadow-lg hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          style={{ fontFamily: "Fredoka, sans-serif" }}
        >
          Retour à l'accueil
        </button>
      </div>
    </div>
  );
}
