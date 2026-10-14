# Game Léna

Mini-jeux éducatifs pour enfants de 3 à 6 ans : une application React (profils, étoiles, badges, défis de la semaine) qui embarque des jeux HTML autonomes, utilisable hors ligne.

## Commandes

```bash
bun install                  # installer les dépendances
bun dev                      # serveur de développement sur http://localhost:10111
bun start                    # serveur en mode production
bun run verify               # typage, format et tests
bun run check <ids…>         # verify, puis ces jeux seulement dans Chrome
bun run check                # toute la vérification, environ deux minutes et demie
bun run check-app            # parcours complet de l'application dans Chrome
bun run check-games          # démarrage, aide et pause de chaque jeu dans Chrome
bun run check-stars          # une manche parfaite de chaque jeu, payée en étoiles
bun run snapshot save <nom>  # photographier le rendu, puis « compare <nom> » après un changement
bun run previews             # refaire les previews manquantes ou périmées des jeux
bun run format               # formater le code
```

## Espace parents

L'espace parents (`/parents`) est protégé par un code à quatre chiffres, **1234** par défaut, à changer depuis l'espace lui-même. Il permet de remettre toute la progression à zéro ; supprimer un joueur demande aussi ce code.

## Organisation

| Dossier    | Contenu                                                         |
| ---------- | --------------------------------------------------------------- |
| `src/`     | Application React, rangée par fonctionnalité                    |
| `games/`   | Un fichier HTML autonome par jeu, et le kit commun dans `_kit/` |
| `shared/`  | Catalogue des jeux et barème des étoiles                        |
| `server/`  | Serveur Bun : application, jeux, previews, service worker       |
| `scripts/` | Previews, manches parfaites et vérifications dans Chrome        |
| `test/`    | Tests transverses : conventions des jeux, kit, previews, outils |
| `public/`  | Previews, manifest, service worker, page hors ligne             |

- [ARCHITECTURE.md](ARCHITECTURE.md) : comment l'ensemble est construit, où vit l'état, comment vérifier un changement.
- [GAMES.md](GAMES.md) : écrire un jeu avec le kit (`GameKit`), les étoiles, ce qui convient à des 3-6 ans.
