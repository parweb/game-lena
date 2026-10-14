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
    description: "Trouve les lettres pour former des mots!",
    thumbnail: "🐨",
    difficulty: "easy",
  },
  {
    id: "falling-cube",
    title: "Cube qui tombe",
    description:
      "Esquive les cubes et attrape les étoiles! Teste tes réflexes!",
    thumbnail: "📦",
    difficulty: "easy",
  },
  {
    id: "trackpad-carnival",
    title: "Carnaval Trackpad",
    description: "Suis les portes rigolotes pour apprendre le trackpad!",
    thumbnail: "🤪",
    difficulty: "easy",
  },
  {
    id: "memoire",
    title: "Jeu de Mémoire",
    description: "Retourne les cartes et trouve toutes les paires d'animaux!",
    thumbnail: "🧠",
    difficulty: "medium",
  },
  {
    id: "calcul-mental",
    title: "Calcul Mental",
    description:
      "Deviens un champion des maths avec additions, soustractions et multiplications!",
    thumbnail: "🔢",
    difficulty: "medium",
  },
  {
    id: "mots-melanges",
    title: "Mots Mélangés",
    description:
      "Remets les lettres dans le bon ordre pour reconstituer les mots!",
    thumbnail: "🔤",
    difficulty: "hard",
  },
  {
    id: "suite-logique",
    title: "Suites Logiques",
    description:
      "Trouve l'élément manquant dans les suites de formes et couleurs!",
    thumbnail: "🧩",
    difficulty: "hard",
  },
  {
    id: "attrape-couleurs",
    title: "Attrape les Couleurs",
    description:
      "Attrape les bonnes bulles de couleur avant qu'elles ne disparaissent!",
    thumbnail: "🎨",
    difficulty: "easy",
  },
  {
    id: "piano-animaux",
    title: "Piano des Animaux",
    description: "Écoute et reproduis les mélodies jouées par les animaux!",
    thumbnail: "🎹",
    difficulty: "medium",
  },
  {
    id: "labyrinthe",
    title: "Labyrinthe Magique",
    description:
      "Guide le magicien à travers le labyrinthe pour atteindre le château!",
    thumbnail: "🏰",
    difficulty: "easy",
  },
  {
    id: "simon",
    title: "Simon des Couleurs",
    description:
      "Reproduis la séquence de couleurs! Regarde, écoute et répète.",
    thumbnail: "🔴",
    difficulty: "medium",
  },
  {
    id: "pendu",
    title: "Le Pendu",
    description:
      "Devine les mots cachés lettre par lettre avant que le bonhomme ne soit complet!",
    thumbnail: "✏️",
    difficulty: "hard",
  },
  {
    id: "taquin",
    title: "Le Taquin",
    description: "Remets les pièces dans le bon ordre en les faisant glisser!",
    thumbnail: "🎯",
    difficulty: "medium",
  },
  {
    id: "ombres",
    title: "Jeu des Ombres",
    description: "Associe chaque objet à son ombre! Observe bien les formes.",
    thumbnail: "👤",
    difficulty: "easy",
  },
  {
    id: "morpion",
    title: "Le Morpion",
    description: "Aligne 3 symboles avant l'ordinateur! Qui sera le champion?",
    thumbnail: "❌",
    difficulty: "medium",
  },
  {
    id: "tri-selectif",
    title: "Tri Sélectif",
    description:
      "Apprends à trier les déchets dans les bonnes poubelles! Protège la planète!",
    thumbnail: "♻️",
    difficulty: "easy",
  },
  {
    id: "serpent",
    title: "Le Serpent Gourmand",
    description:
      "Guide le serpent pour manger les fruits sans te mordre la queue!",
    thumbnail: "🐍",
    difficulty: "hard",
  },
  {
    id: "quiz-animaux",
    title: "Quiz des Animaux",
    description:
      "Teste tes connaissances sur les animaux! Habitat, nourriture et plus.",
    thumbnail: "🦊",
    difficulty: "medium",
  },
  {
    id: "attrape-mots",
    title: "Attrape-Mots",
    description:
      "Attrape les bonnes lettres qui tombent du ciel pour former les mots!",
    thumbnail: "📖",
    difficulty: "hard",
  },
  {
    id: "bulles",
    title: "Bulles Magiques",
    description:
      "Éclate les bulles dans l'ordre des nombres! Apprends à compter en t'amusant.",
    thumbnail: "🫧",
    difficulty: "easy",
  },
  {
    id: "dessin-points",
    title: "Dessin par Points",
    description:
      "Relie les points dans l'ordre pour découvrir des dessins cachés!",
    thumbnail: "✍️",
    difficulty: "easy",
  },
  {
    id: "intrus",
    title: "Trouve l'Intrus",
    description:
      "Trouve l'élément qui n'appartient pas au groupe! Ouvre l'œil!",
    thumbnail: "🔍",
    difficulty: "medium",
  },
  {
    id: "compter",
    title: "Compte avec moi",
    description: "Compte les animaux et touche le bon nombre!",
    thumbnail: "🧮",
    difficulty: "easy",
  },
  {
    id: "boite-formes",
    title: "La Boîte à Formes",
    description: "Glisse chaque forme dans le trou qui lui va!",
    thumbnail: "🔺",
    difficulty: "easy",
  },
  {
    id: "nourrir",
    title: "À Table les Animaux",
    description: "Donne à chaque animal ce qu'il aime manger!",
    thumbnail: "🥕",
    difficulty: "easy",
  },
  {
    id: "cherche-trouve",
    title: "Cherche et Trouve",
    description: "Ouvre l'œil et trouve tous les animaux cachés!",
    thumbnail: "🐞",
    difficulty: "medium",
  },
  {
    id: "histoires",
    title: "Raconte dans l'Ordre",
    description: "Remets les images de l'histoire dans le bon ordre!",
    thumbnail: "🐣",
    difficulty: "medium",
  },
  {
    id: "petit-grand",
    title: "Du Plus Petit au Plus Grand",
    description: "Range les objets du plus petit au plus grand!",
    thumbnail: "📏",
    difficulty: "medium",
  },
  {
    id: "pizzeria",
    title: "La Pizzeria",
    description: "Prépare la pizza que le client a commandée!",
    thumbnail: "🍕",
    difficulty: "medium",
  },
  {
    id: "bain",
    title: "L'Heure du Bain",
    description: "Frotte avec l'éponge pour laver les animaux tout sales!",
    thumbnail: "🛁",
    difficulty: "easy",
  },
  {
    id: "habille",
    title: "Quel Temps Fait-il ?",
    description: "Habille l'ourson selon la météo!",
    thumbnail: "☂️",
    difficulty: "easy",
  },
  {
    id: "coloriage",
    title: "Coloriage Magique",
    description: "Colorie le dessin comme le modèle!",
    thumbnail: "🖍️",
    difficulty: "easy",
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
