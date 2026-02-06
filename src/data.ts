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
];
