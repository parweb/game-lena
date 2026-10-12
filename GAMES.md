# Écrire un jeu

Un jeu est un fichier HTML autonome, `games/<id>.html`, affiché par l'application dans une iframe. Il charge le **kit** (`games/_kit/`), qui fournit ce que tous les jeux ont en commun : l'envoi des événements à l'application, les confettis, le son, les sauvegardes, les polices et le gabarit visuel.

## Ajouter un jeu

1. Créer `games/<id>.html`.
2. Le déclarer dans `shared/catalog.ts` sous le même `id` (titre, description, emoji, difficulté).
3. Lancer `bun run previews` pour générer `public/previews/<id>.png`.
4. Lancer `bun test` puis `bun run check-games <id>`.

L'id sert à tout : nom du fichier, de la preview, URL `/play/<id>`, clés de sauvegarde. Les tests refusent un jeu sans fichier, sans preview ou absent du catalogue.

## Squelette

```html
<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Mon jeu</title>
    <script src="_kit/kit.js"></script>
    <link rel="stylesheet" href="_kit/kit.css" />
    <!-- pour un jeu bâti sur le gabarit à écrans -->
    <link rel="stylesheet" href="_kit/template.css" />
    <style>
      /* thème et règles propres au jeu */
    </style>
  </head>
  <body>
    ...
  </body>
</html>
```

## Signaler ce qui se passe : `GameAPI`

Le jeu dit ce qui s'est passé, l'application décide de ce que ça vaut. Un jeu n'envoie jamais de points.

| Appel                                | Quand                                                    |
| ------------------------------------ | -------------------------------------------------------- |
| `GameAPI.gameStarted()`              | Au début de chaque partie, y compris en rejouant         |
| `GameAPI.actionPerformed("nom")`     | Une petite action réussie (bonne réponse, paire trouvée) |
| `GameAPI.itemCollected("nom")`       | Un objet attrapé, une étape plus rare qu'une action      |
| `GameAPI.levelCompleted(numéro)`     | Un niveau réussi, avec son numéro                        |
| `GameAPI.achievementUnlocked("nom")` | Un succès exceptionnel                                   |
| `GameAPI.gameCompleted()`            | La victoire. Jamais une défaite ni un abandon            |

Ces appels sont toujours sûrs : hors de l'application (jeu ouvert seul), ils ne font rien.

### Le barème

Le barème est défini une seule fois, dans `shared/protocol.ts`, et il est le même pour tous les jeux.

| Événement              | Points | Payé au plus, par manche    |
| ---------------------- | ------ | --------------------------- |
| Ouverture du jeu       | 5      | une fois, par l'application |
| `GAME_STARTED`         | 0      | —                           |
| `ACTION_PERFORMED`     | 2      | 15 fois                     |
| `ITEM_COLLECTED`       | 10     | 5 fois                      |
| `LEVEL_COMPLETED`      | 20     | 5 niveaux différents        |
| `ACHIEVEMENT_UNLOCKED` | 30     | 2 succès différents         |
| `GAME_COMPLETED`       | 50     | 1 fois                      |

Une **manche** commence à `gameStarted()` et se termine à `gameCompleted()`. Dans une manche :

- au-delà du maximum, un événement est simplement ignoré ;
- un niveau déjà payé ne l'est pas une seconde fois s'il est rejoué ;
- la victoire ne rapporte rien si la manche n'a rien rapporté d'autre.

Une manche vaut donc au plus 230 points, quel que soit le jeu.

### Règles à suivre

- **Ne signalez que la réussite.** Une erreur, une mauvaise bulle ou une fausse note ne sont pas des actions.
- **Un niveau réussi demande d'avoir réussi.** Dans un jeu à questions, ne signalez le niveau que si au moins la moitié des réponses sont bonnes.
- **Numérotez les niveaux.** `levelCompleted(1)` répété ne paie qu'une fois par manche.
- **Rejouer, c'est une nouvelle manche.** Appelez `gameStarted()` à chaque nouvelle partie.
- **Dans un jeu sans fin**, terminez une manche de temps en temps (tous les cinq mots dans Koala et Biquette).

## Le reste du kit : `GameKit`

### Confettis

```js
GameKit.confetti();
GameKit.confetti({ colors: ["#43a047", "#fdd835", "#1e88e5"], count: 120 });
```

Le kit dessine dans le `<canvas id="confettiCanvas">` du jeu s'il existe, sinon dans un canvas plein écran qu'il crée.

### Son

```js
const context = GameKit.audio.context(); // à appeler depuis un geste de l'utilisateur
const oscillator = context.createOscillator();
const gain = context.createGain();
oscillator.connect(gain);
gain.connect(GameKit.audio.output); // et non context.destination
```

`GameKit.audio.output` se coupe quand le son est coupé dans l'application : le bouton son vaut pour tous les jeux. Un jeu ne crée pas son propre `AudioContext`.

Le bouton son et le bouton plein écran sont dans l'en-tête de l'application, au même endroit pour tous les jeux. Un jeu n'a ni l'un ni l'autre, et pas de réglage de son à lui : il n'aurait pas la permission de passer en plein écran, et l'enfant aurait deux réglages à couper.

### Sauvegardes

```js
const best = GameKit.storage.get("bestScore", 0);
GameKit.storage.set("bestScore", 120);
```

Les valeurs sont rangées par jeu et par joueur : chaque enfant a son record. Un jeu n'écrit pas lui-même dans `localStorage`.

### Jeux de taille fixe

Un jeu dessiné dans un canvas de taille fixe (800 × 600 pour Koala et Biquette et Cube qui tombe) doit rester entier dans une petite fenêtre et jouable au doigt :

```js
GameKit.fit(canvas); // réduit et recentre l'élément quand la fenêtre est plus petite que lui

canvas.addEventListener("pointerdown", (event) => {
  const { x, y } = GameKit.pointerPosition(event, canvas); // coordonnées du canvas
});
```

Utilisez les événements `pointer*` (souris et doigt), et `touch-action: none` sur le canvas pour que le doigt déplace les objets du jeu et non la page.

## Styles

`_kit/kit.css` est la base de tous les jeux : la remise à zéro commune (`box-sizing`, page sans marge ni défilement, pas de sélection de texte) et les polices locales, **Baloo 2** (texte), **Chewy** et **Rubik Bubbles** (titres). Aucun jeu ne charge quoi que ce soit depuis Internet.

`_kit/template.css` contient le gabarit des jeux à écrans : écran de démarrage (`#startScreen`, `.start-panel`, `.rules`), boutons (`.btn`, `.btn-play`, `.btn-restart`), barre de score (`#hud`, `.hud-item`), canvas des confettis. Un jeu du gabarit ne redéfinit pas ces règles : il donne ses couleurs par des variables dans `:root`.

| Variable                 | Rôle                               | Valeur par défaut                           |
| ------------------------ | ---------------------------------- | ------------------------------------------- |
| `--kit-page-bg`          | Fond de la page                    | obligatoire                                 |
| `--kit-start-bg`         | Fond de l'écran de démarrage       | obligatoire                                 |
| `--kit-panel-shadow`     | Ombre du panneau de démarrage      | obligatoire                                 |
| `--kit-rules-bg`         | Fond de l'encadré des règles       | obligatoire                                 |
| `--kit-play-bg`          | Fond du bouton « Jouer »           | obligatoire                                 |
| `--kit-panel-max-width`  | Largeur maximale du panneau        | `500px`                                     |
| `--kit-title-shadow`     | Ombre du titre                     | `2px 2px 0 rgba(255, 255, 255, 0.5)`        |
| `--kit-btn-hover-shadow` | Ombre d'un bouton survolé          | `0 8px 25px rgba(0, 0, 0, 0.2)`             |
| `--kit-restart-bg`       | Fond du bouton « Recommencer »     | `linear-gradient(135deg, #ff7043, #ff8a65)` |
| `--kit-hud-bg`           | Fond de la barre de score          | `rgba(255, 255, 255, 0.7)`                  |
| `--kit-hud-border`       | Bordure basse de la barre de score | `3px solid rgba(255, 255, 255, 0.9)`        |
| `--kit-buttons-margin`   | Marge au-dessus des boutons de fin | `15px`                                      |

Les jeux du gabarit déclarent aussi `--bg-top`, `--bg-bottom`, `--ink`, `--panel` et `--panel-border`, que leurs propres règles utilisent.

## Ce que les tests garantissent

`test/games.test.ts` lit le source de chaque jeu du catalogue :

- il charge le kit ;
- il ne dépend d'aucun serveur extérieur ;
- il n'enveloppe pas et ne garde pas ses appels à `GameAPI` ;
- il ne recopie pas les confettis, ne crée pas son contexte audio, n'écrit pas dans `localStorage` ;
- il n'a pas son propre bouton de son ou de plein écran ;
- il ne signale pas une erreur comme une action à payer.

`bun run check-games` ouvre ensuite chaque jeu dans Chrome : il démarre sans erreur, signale son début de manche, dessine les confettis, suit le réglage du son et range ses sauvegardes au bon endroit. Les jeux dont un comportement précis a été corrigé y ont leur scénario (`SCENARIOS` dans `scripts/check-games.ts`).

Avant de toucher au kit ou au gabarit, `bun run snapshot save avant --games` puis, après, `bun run snapshot compare avant --games` : la comparaison relève les styles calculés de chaque élément de chaque jeu et dit si le rendu a changé.
