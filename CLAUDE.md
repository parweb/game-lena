# Game Léna

Plateforme de mini-jeux web pour enfants de 3 à 6 ans : une application React qui affiche des jeux HTML autonomes dans une iframe.

## À lire d'abord

- [README.md](README.md) : les commandes et l'organisation du dépôt.
- [ARCHITECTURE.md](ARCHITECTURE.md) : l'application, l'état, le serveur, le hors-ligne, les vérifications.
- [GAMES.md](GAMES.md) : écrire ou modifier un jeu avec le kit (`GameKit`), et ce qui convient à des 3-6 ans.

## Bun partout

- `bun <fichier>` plutôt que `node` ou `ts-node` ; `bun install`, `bun run <script>`, `bunx <paquet>` plutôt que npm, yarn, pnpm ou npx.
- `bun test` pour les tests (`bun:test`), pas jest ni vitest.
- `Bun.serve()` pour le serveur, pas express ; les imports HTML de Bun pour l'application, pas vite.
- `Bun.file` plutôt que `node:fs` pour lire et écrire un fichier.
- Bun charge `.env` tout seul : pas de dotenv.

## Lancer

`bun dev` lance `bun --hot server/index.ts` sur http://localhost:10111 (`PORT` pour un autre port). `bun start` lance le serveur en production.

## Vérifier

- `bun run verify` : typage, format et tests, en quelques secondes.
- `bun run check <ids…>` : `verify`, puis ces jeux seulement dans Chrome (`check-games --all` et `check-stars`). La boucle à utiliser quand on touche à quelques jeux.
- `bun run check` : tout, application comprise, avant de terminer un changement.

Après un changement visuel d'un jeu ou du kit, `bun run previews` refait les previews périmées ; `test/previews.test.ts` échoue tant qu'il en reste.

## Règles du dépôt

- Le code, les commentaires et la documentation sont en français.
- Un jeu ne touche pas au kit (`games/_kit/`) et ne refait pas ce qu'il fournit : il passe par `GameKit`.
- Les commits sont en français, au format `domaine : ce qui change` (par exemple `kit : …`, `application : …`, `outillage : …`).
