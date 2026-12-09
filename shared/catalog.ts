// ============================================
// CATALOGUE DES JEUX
// ============================================
// Registre unique. L'id d'un jeu est aussi le nom de son fichier
// (games/<id>.html) et de sa preview (public/previews/<id>.png).

export type Difficulty = "easy" | "medium" | "hard";

export interface Game {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  difficulty: Difficulty;
}

export const games: Game[] = [
  {
    id: "koala-biquette",
    title: "Koala et Biquette",
    description: "Trouve les lettres pour former des mots !",
    thumbnail: "🐨",
    difficulty: "medium",
  },
  {
    id: "falling-cube",
    title: "Cube qui tombe",
    description: "Esquive les cubes et attrape les étoiles !",
    thumbnail: "📦",
    difficulty: "medium",
  },
  {
    id: "trackpad-carnival",
    title: "Carnaval du trackpad",
    description: "Suis les portes rigolotes pour apprendre le trackpad !",
    thumbnail: "🤪",
    difficulty: "easy",
  },
  {
    id: "memoire",
    title: "Jeu de mémoire",
    description: "Retourne les cartes et trouve les paires d'animaux !",
    thumbnail: "🧠",
    difficulty: "medium",
  },
  {
    id: "calcul-mental",
    title: "Calcul mental",
    description: "Compte, ajoute et enlève pour trouver le bon nombre !",
    thumbnail: "🔢",
    difficulty: "medium",
  },
  {
    id: "mots-melanges",
    title: "Mots mélangés",
    description: "Remets les lettres dans l'ordre pour retrouver le mot !",
    thumbnail: "🔤",
    difficulty: "hard",
  },
  {
    id: "suite-logique",
    title: "Suites logiques",
    description:
      "Trouve ce qui manque dans la suite de formes et de couleurs !",
    thumbnail: "🧩",
    difficulty: "medium",
  },
  {
    id: "attrape-couleurs",
    title: "Attrape les couleurs",
    description: "Attrape les bulles de la bonne couleur !",
    thumbnail: "🎨",
    difficulty: "easy",
  },
  {
    id: "piano-animaux",
    title: "Piano des animaux",
    description: "Écoute et rejoue les mélodies des animaux !",
    thumbnail: "🎹",
    difficulty: "medium",
  },
  {
    id: "labyrinthe",
    title: "Labyrinthe magique",
    description: "Guide le magicien à travers le labyrinthe jusqu'au château !",
    thumbnail: "🏰",
    difficulty: "medium",
  },
  {
    id: "simon",
    title: "Simon des couleurs",
    description: "Regarde, écoute et rejoue la suite de couleurs !",
    thumbnail: "🔴",
    difficulty: "medium",
  },
  {
    id: "pendu",
    title: "Le pendu",
    description: "Devine le mot caché, lettre par lettre !",
    thumbnail: "✏️",
    difficulty: "hard",
  },
  {
    id: "taquin",
    title: "Le taquin",
    description: "Fais glisser les pièces pour remettre l'image en ordre !",
    thumbnail: "🎯",
    difficulty: "hard",
  },
  {
    id: "ombres",
    title: "Jeu des ombres",
    description: "Retrouve l'ombre de chaque objet !",
    thumbnail: "👤",
    difficulty: "easy",
  },
  {
    id: "morpion",
    title: "Le morpion",
    description: "Aligne trois symboles avant l'ordinateur !",
    thumbnail: "❌",
    difficulty: "medium",
  },
  {
    id: "tri-selectif",
    title: "Tri sélectif",
    description: "Mets chaque déchet dans la bonne poubelle !",
    thumbnail: "♻️",
    difficulty: "easy",
  },
  {
    id: "serpent",
    title: "Le serpent gourmand",
    description: "Guide le serpent pour manger tous les fruits !",
    thumbnail: "🐍",
    difficulty: "medium",
  },
  {
    id: "quiz-animaux",
    title: "Quiz des animaux",
    description: "Écoute la question et touche la bonne image !",
    thumbnail: "🦊",
    difficulty: "medium",
  },
  {
    id: "attrape-mots",
    title: "Attrape-mots",
    description: "Attrape les lettres qui tombent pour former le mot !",
    thumbnail: "📖",
    difficulty: "hard",
  },
  {
    id: "bulles",
    title: "Bulles magiques",
    description: "Éclate les bulles dans l'ordre des nombres !",
    thumbnail: "🫧",
    difficulty: "medium",
  },
  {
    id: "dessin-points",
    title: "Dessin par points",
    description: "Relie les points dans l'ordre pour découvrir le dessin !",
    thumbnail: "✍️",
    difficulty: "medium",
  },
  {
    id: "intrus",
    title: "Trouve l'intrus",
    description: "Trouve celui qui n'est pas comme les autres !",
    thumbnail: "🔍",
    difficulty: "medium",
  },
  {
    id: "compter",
    title: "Compte avec moi",
    description: "Compte les animaux et touche le bon nombre !",
    thumbnail: "🧮",
    difficulty: "easy",
  },
  {
    id: "boite-formes",
    title: "La boîte à formes",
    description: "Glisse chaque forme dans le trou qui lui va !",
    thumbnail: "🔺",
    difficulty: "easy",
  },
  {
    id: "nourrir",
    title: "À table les animaux",
    description: "Donne à chaque animal ce qu'il aime manger !",
    thumbnail: "🥕",
    difficulty: "easy",
  },
  {
    id: "cherche-trouve",
    title: "Cherche et trouve",
    description: "Ouvre l'œil et trouve tous les animaux cachés !",
    thumbnail: "🐞",
    difficulty: "medium",
  },
  {
    id: "histoires",
    title: "Raconte dans l'ordre",
    description: "Remets les images de l'histoire dans le bon ordre !",
    thumbnail: "🐣",
    difficulty: "medium",
  },
  {
    id: "petit-grand",
    title: "Du plus petit au plus grand",
    description: "Range les objets du plus petit au plus grand !",
    thumbnail: "📏",
    difficulty: "easy",
  },
  {
    id: "pizzeria",
    title: "La pizzeria",
    description: "Prépare la pizza que le client a commandée !",
    thumbnail: "🍕",
    difficulty: "medium",
  },
  {
    id: "bain",
    title: "L'heure du bain",
    description: "Frotte avec l'éponge pour laver les animaux tout sales !",
    thumbnail: "🛁",
    difficulty: "easy",
  },
  {
    id: "habille",
    title: "Quel temps fait-il ?",
    description: "Habille l'ourson selon la météo !",
    thumbnail: "☂️",
    difficulty: "easy",
  },
  {
    id: "coloriage",
    title: "Coloriage magique",
    description: "Colorie comme le modèle, ou comme tu veux !",
    thumbnail: "🖍️",
    difficulty: "easy",
  },
  {
    id: "syllabes",
    title: "J'écris des syllabes",
    description: "Assemble les consonnes et les voyelles pour écrire !",
    thumbnail: "✍️",
    difficulty: "medium",
  },
];
// Anciens ids encore présents dans les données enregistrées
// (historique, défis, liens /play/...)
const LEGACY_GAME_IDS: Record<string, string> = {
  "koala-basic": "koala-biquette",
};

export function normalizeGameId(id: string): string {
  return LEGACY_GAME_IDS[id] ?? id;
}

export function findGame(id: string): Game | undefined {
  const gameId = normalizeGameId(id);
  return games.find((game) => game.id === gameId);
}

export function gameFileName(id: string): string {
  return `${id}.html`;
}

export function previewFileName(id: string): string {
  return `${id}.png`;
}

export function gamePath(id: string): string {
  return `/games/${gameFileName(id)}`;
}

export function previewPath(id: string): string {
  return `/previews/${previewFileName(id)}`;
}
