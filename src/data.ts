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
    description: "Esquive les cubes et attrape les étoiles! Teste tes réflexes!",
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
    difficulty: "medium",
  },
  {
    id: "calcul-mental",
    title: "Calcul Mental",
    description: "Deviens un champion des maths avec additions, soustractions et multiplications!",
    thumbnail: "🔢",
    path: "/games/jeu-calcul-mental.html",
    difficulty: "medium",
  },
  {
    id: "mots-melanges",
    title: "Mots Mélangés",
    description: "Remets les lettres dans le bon ordre pour reconstituer les mots!",
    thumbnail: "🔤",
    path: "/games/jeu-mots-melanges.html",
    difficulty: "hard",
  },
  {
    id: "suite-logique",
    title: "Suites Logiques",
    description: "Trouve l'élément manquant dans les suites de formes et couleurs!",
    thumbnail: "🧩",
    path: "/games/jeu-suite-logique.html",
    difficulty: "hard",
  },
];
