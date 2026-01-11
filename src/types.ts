export interface User {
  id: string;
  name: string;
  avatar: string;
  color: string;
  points: number;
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
