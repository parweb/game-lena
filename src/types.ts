export interface User {
  id: string;
  name: string;
  avatar: string;
  color: string;
  points: number;
  lastActivity?: number; // Timestamp de la dernière activité
  streakDays?: number; // Nombre de jours consécutifs de jeu
  lastPlayDate?: string; // Date du dernier jeu au format YYYY-MM-DD
}

export interface Game {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  path: string;
  previewImage?: string;
  difficulty: 'easy' | 'medium' | 'hard';
}
