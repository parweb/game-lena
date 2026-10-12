# Game Léna

Mini-jeux éducatifs pour enfants : une application React (profils, points, badges, défis de la semaine) qui embarque des jeux HTML autonomes.

## Commandes

```bash
bun install        # installer les dépendances
bun dev            # serveur de développement sur http://localhost:10111
bun start          # serveur en mode production
bun test           # tests
bun run previews   # générer les previews manquantes des jeux (Chrome requis)
```

## Organisation

| Dossier    | Contenu                                                                    |
| ---------- | -------------------------------------------------------------------------- |
| `src/`     | Application React (pages, composants, stores localStorage)                 |
| `games/`   | Un fichier HTML autonome par jeu (`<id>.html`) et `game-api.js`            |
| `shared/`  | Catalogue des jeux et contrat de points, communs au shell et aux scripts   |
| `server/`  | Serveur Bun : application, jeux, previews, fichiers PWA                    |
| `scripts/` | Génération des previews                                                    |
| `public/`  | Previews, manifest, service worker                                         |

## Ajouter un jeu

1. Créer `games/<id>.html` et y inclure `<script src="game-api.js"></script>` (voir [POINTS_API.md](POINTS_API.md)).
2. Déclarer le jeu dans `shared/catalog.ts` avec le même id.
3. Lancer `bun run previews`, puis `bun test` : un test vérifie que le catalogue, les fichiers et les previews correspondent.

L'état de l'application est décrit dans [ARCHITECTURE.md](ARCHITECTURE.md).
