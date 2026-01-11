import type { User, Game } from './types';

export const users: User[] = [
  {
    id: 'lena',
    name: 'Léna',
    avatar: '🦄',
    color: '#FF69B4'
  },
  {
    id: 'noah',
    name: 'Noah',
    avatar: '🚀',
    color: '#4169E1'
  },
  {
    id: 'youenn',
    name: 'Youenn',
    avatar: '🦖',
    color: '#32CD32'
  },
  {
    id: 'lucca',
    name: 'Lucca',
    avatar: '🦁',
    color: '#FFD700'
  }
];

export const games: Game[] = [
  {
    id: 'koala-basic',
    title: 'Koala et Biquette',
    description: 'Trouve les lettres pour former des mots!',
    thumbnail: '🐨',
    path: '/games/jeu-koala-biquette.html',
    previewImage: '/previews/koala-basic.png',
    difficulty: 'easy'
  },
  {
    id: 'koala-advanced',
    title: 'Koala et Biquette Pro',
    description: 'Version avancée avec plein de fonctionnalités!',
    thumbnail: '⭐',
    path: '/games/jeu-koala-biquette-advanced.html',
    previewImage: '/previews/koala-advanced.png',
    difficulty: 'medium'
  }
];
