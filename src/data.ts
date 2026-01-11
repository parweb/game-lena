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
    id: "exemple-jeu",
    title: "Jeu d'Exemple",
    description: "Démo du système de points!",
    thumbnail: "🎮",
    path: "/games/exemple-jeu.html",
    difficulty: "easy",
  },
  {
    id: "koala-basic",
    title: "Koala et Biquette",
    description: "Trouve les lettres pour former des mots!",
    thumbnail: "🐨",
    path: "/games/jeu-koala-biquette.html",
    previewImage: "/api/preview/koala-basic",
    difficulty: "easy",
  },
  {
    id: "koala-advanced",
    title: "Koala et Biquette Pro",
    description: "Version avancée avec plein de fonctionnalités!",
    thumbnail: "⭐",
    path: "/games/jeu-koala-biquette-advanced.html",
    previewImage: "/api/preview/koala-advanced",
    difficulty: "medium",
  },
];
