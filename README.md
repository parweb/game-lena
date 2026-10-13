# Game Léna

Mini-jeux éducatifs pour enfants de 3 à 6 ans : une application React (profils, étoiles, badges, défis de la semaine) qui embarque des jeux HTML autonomes, utilisable hors ligne.

## Commandes

```bash
bun install          # installer les dépendances
bun dev              # serveur de développement sur http://localhost:10111
bun start            # serveur en mode production
bun run check        # toute la vérification, environ deux minutes
bun run verify       # typage, format et tests
bun run check-app    # parcours complet de l'application dans Chrome
bun run check-games  # démarrage, aide et pause de chaque jeu dans Chrome
bun run check-stars  # une manche parfaite de chaque jeu, payée en étoiles
bun run snapshot     # save puis compare : le rendu n'a pas changé
bun run previews     # générer les previews manquantes des jeux
```

## Organisation

| Dossier    | Contenu                                                         |
| ---------- | --------------------------------------------------------------- |
| `src/`     | Application React, rangée par fonctionnalité                    |
| `games/`   | Un fichier HTML autonome par jeu, et le kit commun dans `_kit/` |
| `shared/`  | Catalogue des jeux et barème des étoiles                        |
| `server/`  | Serveur Bun : application, jeux, previews, service worker       |
| `scripts/` | Previews et vérifications dans Chrome                           |

- [ARCHITECTURE.md](ARCHITECTURE.md) : comment l'ensemble est construit, où vit l'état, comment vérifier un changement.
- [GAMES.md](GAMES.md) : écrire un jeu avec le kit (`GameKit`), les étoiles, ce qui convient à des 3-6 ans.
