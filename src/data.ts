import type { User, Game } from "./types";

export const users: User[] = [
  {
    id: "lena",
    name: "LÉNA",
    avatar: "🦄",
    color: "#4169E1",
    points: 0,
  },
  {
    id: "noah",
    name: "NOAH",
    avatar: "🚀",
    color: "#e14141",
    points: 0,
  },
  {
    id: "youenn",
    name: "YOUENN",
    avatar: "🦖",
    color: "#32CD32",
    points: 0,
  },
  {
    id: "lucca",
    name: "LUCCA",
    avatar: "🦁",
    color: "#FFD700",
    points: 0,
  },
];

export const games: Game[] = [
  {
    id: "koala-basic",
    title: "Koala et Biquette",
    description: "Trouve les lettres pour former des mots!",
    thumbnail: "🐨",
    path: "/games/jeu-koala-biquette-advanced.html",
    previewImage: "/api/preview/koala-advanced",
    difficulty: "easy",
  },
  {
    id: "falling-cube",
    title: "Cube qui tombe",
    description:
      "Esquive les cubes et attrape les étoiles! Teste tes réflexes!",
    thumbnail: "📦",
    path: "/games/failling-cube.html",
    previewImage: "/api/preview/falling-cube",
    difficulty: "easy",
  },
  {
    id: "trackpad-carnival",
    title: "Carnaval Trackpad",
    description: "Suis les portes rigolotes pour apprendre le trackpad!",
    thumbnail: "🤪",
    path: "/games/jeu-trackpad-carnaval.html",
    previewImage: "/api/preview/trackpad-carnival",
    difficulty: "easy",
  },
  {
    id: "memoire",
    title: "Jeu de Mémoire",
    description: "Retourne les cartes et trouve toutes les paires d'animaux!",
    thumbnail: "🧠",
    path: "/games/jeu-memoire.html",
    previewImage: "/api/preview/memoire",
    difficulty: "medium",
  },
  {
    id: "calcul-mental",
    title: "Calcul Mental",
    description:
      "Deviens un champion des maths avec additions, soustractions et multiplications!",
    thumbnail: "🔢",
    path: "/games/jeu-calcul-mental.html",
    previewImage: "/api/preview/calcul-mental",
    difficulty: "medium",
  },
  {
    id: "mots-melanges",
    title: "Mots Mélangés",
    description:
      "Remets les lettres dans le bon ordre pour reconstituer les mots!",
    thumbnail: "🔤",
    path: "/games/jeu-mots-melanges.html",
    previewImage: "/api/preview/mots-melanges",
    difficulty: "hard",
  },
  {
    id: "suite-logique",
    title: "Suites Logiques",
    description:
      "Trouve l'élément manquant dans les suites de formes et couleurs!",
    thumbnail: "🧩",
    path: "/games/jeu-suite-logique.html",
    previewImage: "/api/preview/suite-logique",
    difficulty: "hard",
  },
  {
    id: "attrape-couleurs",
    title: "Attrape les Couleurs",
    description:
      "Attrape les bonnes bulles de couleur avant qu'elles ne disparaissent!",
    thumbnail: "🎨",
    path: "/games/jeu-attrape-couleurs.html",
    previewImage: "/api/preview/attrape-couleurs",
    difficulty: "easy",
  },
  {
    id: "piano-animaux",
    title: "Piano des Animaux",
    description: "Écoute et reproduis les mélodies jouées par les animaux!",
    thumbnail: "🎹",
    path: "/games/jeu-piano-animaux.html",
    previewImage: "/api/preview/piano-animaux",
    difficulty: "medium",
  },
  {
    id: "labyrinthe",
    title: "Labyrinthe Magique",
    description:
      "Guide le magicien à travers le labyrinthe pour atteindre le château!",
    thumbnail: "🏰",
    path: "/games/jeu-labyrinthe.html",
    difficulty: "easy",
  },
  {
    id: "simon",
    title: "Simon des Couleurs",
    description:
      "Reproduis la séquence de couleurs! Regarde, écoute et répète.",
    thumbnail: "🔴",
    path: "/games/jeu-simon.html",
    difficulty: "medium",
  },
  {
    id: "pendu",
    title: "Le Pendu",
    description:
      "Devine les mots cachés lettre par lettre avant que le bonhomme ne soit complet!",
    thumbnail: "✏️",
    path: "/games/jeu-pendu.html",
    difficulty: "hard",
  },
  {
    id: "taquin",
    title: "Le Taquin",
    description: "Remets les pièces dans le bon ordre en les faisant glisser!",
    thumbnail: "🎯",
    path: "/games/jeu-taquin.html",
    difficulty: "medium",
  },
  {
    id: "ombres",
    title: "Jeu des Ombres",
    description: "Associe chaque objet à son ombre! Observe bien les formes.",
    thumbnail: "👤",
    path: "/games/jeu-ombres.html",
    difficulty: "easy",
  },
  {
    id: "morpion",
    title: "Le Morpion",
    description: "Aligne 3 symboles avant l'ordinateur! Qui sera le champion?",
    thumbnail: "❌",
    path: "/games/jeu-morpion.html",
    difficulty: "medium",
  },
  {
    id: "tri-selectif",
    title: "Tri Sélectif",
    description:
      "Apprends à trier les déchets dans les bonnes poubelles! Protège la planète!",
    thumbnail: "♻️",
    path: "/games/jeu-tri-selectif.html",
    difficulty: "easy",
  },
  {
    id: "serpent",
    title: "Le Serpent Gourmand",
    description:
      "Guide le serpent pour manger les fruits sans te mordre la queue!",
    thumbnail: "🐍",
    path: "/games/jeu-serpent.html",
    difficulty: "hard",
  },
  {
    id: "quiz-animaux",
    title: "Quiz des Animaux",
    description:
      "Teste tes connaissances sur les animaux! Habitat, nourriture et plus.",
    thumbnail: "🦊",
    path: "/games/jeu-quiz-animaux.html",
    difficulty: "medium",
  },
  {
    id: "attrape-mots",
    title: "Attrape-Mots",
    description:
      "Attrape les bonnes lettres qui tombent du ciel pour former les mots!",
    thumbnail: "📖",
    path: "/games/jeu-attrape-mots.html",
    difficulty: "hard",
  },
  {
    id: "bulles",
    title: "Bulles Magiques",
    description:
      "Éclate les bulles dans l'ordre des nombres! Apprends à compter en t'amusant.",
    thumbnail: "🫧",
    path: "/games/jeu-bulles.html",
    difficulty: "easy",
  },
  {
    id: "dessin-points",
    title: "Dessin par Points",
    description:
      "Relie les points dans l'ordre pour découvrir des dessins cachés!",
    thumbnail: "✍️",
    path: "/games/jeu-points.html",
    difficulty: "easy",
  },
  {
    id: "intrus",
    title: "Trouve l'Intrus",
    description:
      "Trouve l'élément qui n'appartient pas au groupe! Ouvre l'œil!",
    thumbnail: "🔍",
    path: "/games/jeu-intrus.html",
    difficulty: "medium",
  },
];
