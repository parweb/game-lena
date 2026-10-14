# Architecture

Game Léna réunit deux choses : une application React, qui gère les joueurs, leurs étoiles et la liste des jeux, et des jeux HTML autonomes qu'elle affiche dans une iframe. Un contrat partagé les relie.

```
application (src/)                           jeu (games/<id>.html + games/_kit/)
┌──────────────────────────────┐            ┌─────────────────────────────┐
│ GamePlayer                   │   iframe   │ GameKit.levelEnd()          │
│   useGameMessages ◄──────────┼────────────┼── postMessage GAME_EVENT    │
│     scoreEvent (barème)      │            │                             │
│     awardStars               │            │ GameKit.audio / storage     │
│       stores ─► localStorage ┼────────────┼─► lit le réglage du son,    │
└──────────────────────────────┘            │   range ses sauvegardes     │
                                            └─────────────────────────────┘
```

## Dossiers

| Dossier    | Contenu                                                                                         |
| ---------- | ----------------------------------------------------------------------------------------------- |
| `shared/`  | Le contrat : catalogue des jeux et barème des étoiles. Importé par l'application et les scripts |
| `src/`     | L'application React                                                                             |
| `games/`   | Un fichier HTML par jeu, et le kit commun dans `games/_kit/`                                    |
| `server/`  | Le serveur Bun                                                                                  |
| `scripts/` | Previews des jeux, manches parfaites et vérifications dans Chrome                               |
| `test/`    | Tests transverses et faux environnement navigateur pour tester les stores                       |
| `public/`  | Previews et leurs empreintes, manifest, service worker, page hors ligne, image de fond          |

## Le contrat (`shared/`)

**`catalog.ts`** est le seul registre des jeux. L'id d'un jeu donne tout le reste : son fichier `games/<id>.html`, sa preview `public/previews/<id>.png`, sa route `/play/<id>`. Un id renommé garde son ancien nom dans `LEGACY_GAME_IDS`, pour que les anciens liens fonctionnent.

**`protocol.ts`** définit ce qu'un jeu peut signaler (`GAME_EVENTS` : une partie commence, une réussite, un niveau terminé, une partie finie), valide les messages reçus (`parseGameMessage`) et contient le barème. Il est fait pour des enfants de 3 à 6 ans : une réussite donne une étoile, un niveau trois, une partie finie cinq, et rien n'est jamais retiré (`EVENT_STARS`, `START_BONUS`, `scoreEvent` et ses garde-fous). Un jeu n'envoie pas de nombre ; `games/_kit/kit.js` n'a donc pas de copie du barème. Dans l'autre sens, `GAME_COMMANDS` liste ce que l'application peut demander à un jeu (`SHOW_HELP`, ouvrir son aide), et elle répond à chaque événement payé par les étoiles créditées (`GAME_STARS`) : le kit les montre dans le jeu, et un jeu qui affiche un compte affiche celui-là. La barre du jeu montre ainsi les étoiles de la partie, étoile de lancement comprise, et l'en-tête de l'application le total du joueur. Le détail est dans [GAMES.md](GAMES.md).

## L'application (`src/`)

```
src/
  frontend.tsx, index.html     point d'entrée
  app/                         routes, garde RequireUser, navigation, page introuvable
  features/
    players/                   joueurs : store, choix du joueur, formulaire, badges
    catalog/                   liste des jeux
    play/                      lecteur de jeu et son en-tête (aide, son, plein écran), écoute des messages, notifications d'étoiles
    progress/                  étoiles, défis de la semaine, séries, historique
    parents/                   espace parents
    onboarding/                premier lancement
  lib/                         createStore, migration, dates, sons, préférences
  ui/                          composants génériques : Modal, FloatingEmojis, SoundToggle
  styles/                      thème Tailwind, polices
```

Une fonctionnalité regroupe son store, ses hooks, ses composants et sa page. `lib/` et `ui/` ne dépendent d'aucune fonctionnalité.

### État

Tout l'état persistant passe par **`lib/createStore.ts`** : un store lie une clé `localStorage` à une valeur gardée en cache.

- `get()` rend la même référence tant que rien ne change, `set()` et `update()` écrivent et préviennent les abonnés.
- Une écriture faite ailleurs (autre onglet, iframe d'un jeu) est relue grâce à l'événement `storage`.
- Un contenu illisible, ou de la mauvaise forme (`validate`), est copié sous `<clé>.corrupted` avant de repartir de la valeur par défaut : rien n'est écrasé sans trace.
- Un contenu de la bonne forme dont certaines entrées sont fausses est réparé champ par champ (`repair(value, damaged)`) : les entrées invalides sont retirées, les champs faux remplacés, et l'original est copié sous `<clé>.corrupted`. Un champ simplement absent prend sa valeur par défaut sans compter comme un dommage. `readField`, `readStrings`, `isCount` et `isRecord` aident à écrire ces réparations.
- `lib/useStore.ts` branche un store sur React avec `useSyncExternalStore`.

| Clé `localStorage`                    | Contenu                                         | Module                                  |
| ------------------------------------- | ----------------------------------------------- | --------------------------------------- |
| `game-lena-users`                     | `{ userId: User }`, étoiles comprises (`stars`) | `features/players/usersStore.ts`        |
| `game-lena-selected-user-id`          | id du joueur sélectionné                        | `features/players/usersStore.ts`        |
| `game-lena-return-path`               | page où revenir après un changement de joueur   | `features/players/usersStore.ts`        |
| `game-lena-challenges`                | `{ userId: défis de la semaine }`               | `features/progress/challengeStore.ts`   |
| `game-lena-history`                   | `{ userId: parties }`, 100 par joueur           | `features/progress/gameHistoryStore.ts` |
| `game-lena-sound-muted`               | son coupé, lu aussi par le kit des jeux         | `lib/preferences.ts`                    |
| `game-lena-onboarding-done`           | premier lancement déjà vu                       | `lib/preferences.ts`                    |
| `game-lena-parental-pin`              | code de l'espace parents (1234 par défaut)      | `lib/preferences.ts`                    |
| `game-lena-schema-version`            | version du format des données                   | `lib/migrateStorage.ts`                 |
| `game-lena-game:<jeu>:<joueur>:<nom>` | sauvegardes des jeux                            | `games/_kit/kit.js`                     |
| `<clé>.corrupted`                     | copie d'un contenu illisible ou réparé          | `lib/createStore.ts`                    |

Toutes les clés sont déclarées dans `lib/storageKeys.ts`, avec `GUEST_PLAYER_ID` (`invite`) : le joueur sous lequel le kit range les sauvegardes d'un jeu ouvert sans joueur sélectionné.

Règles :

- **Les écritures sont immuables.** Un store ne modifie jamais l'objet qu'il a rendu : il en produit un nouveau, sans quoi React ne verrait pas le changement.
- **Les composants lisent par hooks** (`useUsers`, `useSelectedUser`, `useChallengeData`, `useGameStats`) et appellent les fonctions des stores pour écrire. Aucun composant ne touche à `localStorage`.
- **Les étoiles n'ont qu'une porte d'entrée**, `features/progress/progress.ts` : `awardStars` crédite le joueur, alimente les défis et l'historique quand les étoiles viennent d'un jeu, et émet l'événement `starsEarned` que les notifications écoutent. `startGameSession` enregistre une partie et crédite le bonus de lancement.
- **Un id de joueur ne contient que des lettres, des chiffres et des tirets** (`playerId()`) : il entre dans les clés des sauvegardes, où un « : » brouillerait la lecture.
- **Supprimer un joueur supprime tout ce qui lui appartient** : défis, historique, sauvegardes de jeux. Cela demande le code parental, et le dernier joueur ne se supprime pas.
- **« Réinitialiser », dans l'espace parents, remet tout le monde à zéro** (`resetAllProgress`) : étoiles et séries des joueurs, défis de la semaine, sauvegardes de tous les jeux (joueur `invite` compris) et copies `.corrupted`. L'historique garde ses parties, avec leurs étoiles à 0.

L'historique garde les 100 dernières parties de chaque joueur : plein, il dit « 100+ parties ». Un défi de série atteint dans la semaine reste acquis jusqu'à dimanche, même si un jour sans jeu a rompu la série depuis.

### Migration des données

`lib/migrateStorage.ts` s'exécute au démarrage, avant toute lecture. `game-lena-schema-version` dit où en sont les données ; chaque entrée de `MIGRATIONS` fait passer à la version suivante. Les migrations en attente s'enchaînent, et la version n'est écrite qu'à la fin, quand toutes ont réussi. Chacune écrit le nouveau format avant de retirer l'ancien, et peut être rejouée sans dommage : interrompues, elles sont reprises au démarrage suivant sans rien perdre ni compter deux fois. La version 4 a renommé les points en étoiles dans tout ce qui est enregistré (`points` → `stars` chez les joueurs, `pointsEarned` → `starsEarned` dans les défis et l'historique, `bestPoints` → `bestStars` dans les records des jeux), sans changer aucune valeur.

Pour changer la forme d'une donnée : ajouter une migration à la fin de la liste, avec son test.

### Navigation

Les routes sont dans `app/App.tsx`. Les pages qui demandent un joueur sont placées sous `app/RequireUser.tsx` : sans joueur sélectionné, la garde retient la page demandée et renvoie à l'accueil ; avec, elle fournit le joueur à la page (`useRequiredUser`). Sur la liste des jeux, « Retour » et le badge du joueur font la même chose : ils désélectionnent le joueur, et la garde ramène à l'accueil en retenant la page.

Toute navigation passe par `app/useAppNavigate.ts`, qui applique la transition de vue et, si on le demande, un court délai pour laisser le son du bouton démarrer. Les composants ne naviguent pas : ils appellent le rappel que leur page leur donne.

### Interface

Le thème est dans `styles/globals.css` : couleurs (`foreground`, `gold`, `sun`, `success`, `candy-*`) et polices (`font-display` pour Fredoka, `font-body` pour Baloo 2) sont des tokens Tailwind. Les composants les utilisent par leurs classes ; un `style` inline ne sert qu'aux valeurs calculées (la couleur d'un joueur, une progression, un délai qui dépend d'un rang). Les classes maison (`.card-candy`, `.btn-playful`, `.animate-*`) sont dans la couche `components` : un utilitaire posé sur le même élément (`border-[#FFD700]`, `[animation-delay:0.2s]`) passe devant elles. Hors de toute couche, elles l'emportaient sur tous les utilitaires et chaque exception devait s'écrire en ligne.

## Les jeux et leur kit (`games/`)

Chaque jeu reste un fichier HTML autonome : en ajouter un ne demande aucun outil de build. Ce qu'ils ont en commun vit dans `games/_kit/` :

| Fichier        | Rôle                                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kit.js`       | `GameKit` : le déroulement de la partie, ses étoiles, son bilan et sa barre de score, l'aide et la pause, les sons et la voix, les confettis, les sauvegardes |
| `kit.css`      | Remise à zéro commune, polices locales, habillage de l'aide, du bilan et de l'étoile gagnée, gestes d'une réponse                                             |
| `fonts.css`    | Déclaration des polices locales des jeux, importée par `kit.css`                                                                                              |
| `template.css` | Gabarit des jeux à écrans, thémé par des variables `--kit-*`                                                                                                  |
| `fonts/`       | Fichiers de polices, utilisés aussi par l'application                                                                                                         |

Ce qui vaut pour tous les jeux se règle dans l'en-tête du lecteur (`features/play/GameControls.tsx`), pas dans chaque jeu : l'aide, le son et le plein écran. Un jeu s'ouvre directement sur la partie ; son explication est son élément `#help`, que le bouton d'aide fait ouvrir par le kit (`SHOW_HELP`). Pendant ce temps le kit suspend le jeu : il fournit lui-même `requestAnimationFrame`, les minuteries et les horloges, si bien qu'aucun jeu n'a de pause à écrire. En plein écran, il ne reste que le jeu, sur tout l'écran : l'en-tête et le cadre s'effacent, et un petit bouton pour en sortir prend le coin bas droit, qu'aucun jeu n'utilise. C'est la page entière qui passe en plein écran, pas l'iframe : la partie continue, et les étoiles gagnées s'affichent toujours. Quitter le jeu quitte le plein écran. Ce que l'application affiche par-dessus le jeu (décor, notifications) ne lui prend aucun appui.

**Le kit tient la partie.** Un jeu se déclare une fois (`GameKit.game({ levels, reset, load })`) et dit ensuite ce qui se termine (`levelEnd`, `gameEnd`, et `levelDone` ou `runDone` pour ce qui se gagne sans bilan). Ouvrir une manche, numéroter les niveaux, passer au suivant, relancer quand on rejoue, compter et afficher les étoiles et le niveau, faire sonner le bilan : c'est le kit, de la même façon pour tous les jeux. Ce que l'application reçoit n'a pas changé : les quatre événements du contrat.

Le jeu et l'application sont de la même origine. Le kit en profite pour lire deux clés de l'application, le son coupé et le joueur sélectionné, plutôt que d'attendre des messages. `test/kit-protocol.test.ts` vérifie que le kit et `storageKeys.ts` parlent des mêmes clés, et que le kit parle le langage de `shared/protocol.ts`.

L'application ne joue aucun son pour les événements d'un jeu : les réussites et les bilans sonnent dans le jeu, par le kit (`features/play/useGameMessages.ts`). Les sons de l'application (`lib/sounds.ts`) sont ceux de ses boutons.

## Serveur (`server/`)

`index.ts` déclare les routes : l'application pour toute URL inconnue, `/games/*` et `/previews/*` en fichiers statiques, le manifest, la page hors ligne et le service worker. Les chemins sont relatifs au dépôt (`import.meta.dir`), pas au dossier d'où l'on lance le serveur. `static.ts` sert un fichier d'un dossier et répond 404 s'il n'existe pas ou sort du dossier. Ses fichiers (`fileResponse`) partent en `Cache-Control: no-cache` avec un ETag : le navigateur revalide à chaque fois, et un fichier inchangé ne coûte qu'un 304. Les fichiers bundlés par Bun, aux noms hachés, sont servis par Bun lui-même. Le port vient de `PORT`, 10111 par défaut.

### Hors ligne

`serviceWorker.ts` construit `/sw.js` : il place devant `public/sw.js` la liste des fichiers à mettre en cache et une version de cache. Les fichiers de l'application (la page `/`, ses scripts, ses styles, son icône et son image de fond) sont lus dans la page que sert le serveur, puisque Bun leur donne des noms hachés ; s'y ajoutent `offline.html`, le manifest, et tous les jeux avec leur kit. La version est l'empreinte de tout cela, des previews et de `public/sw.js` : qu'un de ces fichiers change, et le nouveau service worker s'installe et purge l'ancien cache. En production, `/sw.js` est construit une fois, au démarrage du serveur ; en développement, à chaque demande.

L'application et les jeux sont mis en cache dès l'installation : ils s'ouvrent hors ligne sans avoir été visités. Les previews, trop lourdes, ne le sont pas : le service worker les garde au passage et les sert depuis son cache en les rafraîchissant en arrière-plan (stale-while-revalidate). Polices comprises, rien n'est chargé depuis Internet.

Les jeux et les fichiers statiques sont servis depuis ce cache d'abord : après une mise en ligne, un appareil montre donc encore l'ancienne version à sa première visite, et la nouvelle à la suivante. Une navigation passe par le réseau ; hors ligne, toutes les pages de l'application (`/play/<id>`, `/parents`…) sont servies par la page `/` en cache, et React affiche la bonne. `offline.html` ne sert que si `/` manque au cache. En développement (`bun run dev`), le service worker demande au contraire le serveur d'abord, previews comprises, pour qu'un jeu modifié se voie dès le rechargement ; le cache n'y sert que hors ligne.

## Vérifier un changement

| Commande               | Ce qu'elle vérifie                                                                                                                                                                                                          |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run verify`       | Typage, format, tests unitaires                                                                                                                                                                                             |
| `bun run check <ids…>` | `verify`, puis ces jeux seulement dans `check-games --all` et `check-stars` : la boucle rapide quand on touche à quelques jeux                                                                                              |
| `bun run check`        | `verify`, les jeux dans leurs trois modes, leurs étoiles et l'application dans les siens, l'un après l'autre                                                                                                                |
| `bun run check-app`    | Le parcours de l'application dans Chrome, étape par étape (une étape interrompue n'arrête pas les suivantes), y compris la reprise de données d'une version précédente ; `--production` et `--tablet` pour ses autres modes |
| `bun run check-games`  | Chaque jeu démarre seul, ouvre son aide et s'y met en pause, et ce que le kit tient pour lui fonctionne (barre de score, sons, bilans) ; `--desktop`, `--tablet`, `--portrait`, `--all`                                     |
| `bun run check-stars`  | Une manche parfaite de chaque jeu, et une jouée autrement quand le jeu en a une, payées au vrai barème                                                                                                                      |
| `bun run snapshot`     | `save <nom>` puis `compare <nom>` : le rendu n'a pas changé (styles calculés de chaque écran)                                                                                                                               |
| `bun run previews`     | Régénère les previews manquantes et périmées ; `--list` les liste sans rien générer, `--force` les refait toutes, `<ids…>` refait celles-là                                                                                 |
| `bun run format`       | Formate le code avec Prettier (`format:check` vérifie sans écrire)                                                                                                                                                          |

`bun run check` affiche la durée de chaque étape et, quand une étape échoue, la fin de sa sortie. Ses étapes dans Chrome tournent l'une après l'autre : lancées ensemble, plusieurs Chrome se gênent et des vérifications échouent à tort.

Les scripts qui acceptent des ids de jeux refusent un id absent du catalogue (code de sortie 1). Toutes les commandes sauf `verify` et `format` lancent leur propre serveur et demandent Chrome (`CHROME_PATH` pour un autre emplacement). Chaque script a son port par défaut, et `check-app` un par mode (`DEFAULT_PORTS` dans `scripts/lib/options.ts`) : deux scripts lancés en même temps ne se gênent pas. `CHECK_PORT` remplace ce port ; `bun run check` décale les siens de 100, pour qu'on puisse lancer un script à la main pendant qu'il tourne. Un port déjà pris est refusé plutôt que de vérifier le serveur d'un autre.

`CHECK_PROFILE=1` affiche où passe le temps (`check-app`, `check-games`, `check-stars`). `CHECK_JOBS` règle le nombre de jeux vérifiés à la fois (`check-games`, `check-stars`), `CHECK_SPEED` l'accélération du temps de `check-stars`.

Les previews (`public/previews/<id>.png`) ont leur empreinte dans `public/previews/previews.json` : celle du fichier du jeu et celle du kit au moment de la photo. `test/previews.test.ts` échoue tant qu'une preview est absente ou périmée, et donne la commande pour la refaire.

Le fichier `bunfig.toml` désactive l'installation des dépendances pair : sans cela, le paquet npm `bun` s'installe et son binaire vide masque le vrai `bun` dans les scripts.
