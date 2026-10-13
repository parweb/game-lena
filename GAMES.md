# Écrire un jeu

Un jeu est un fichier HTML autonome, `games/<id>.html`, affiché par l'application dans une iframe. Il charge le **kit** (`games/_kit/`), qui fournit ce que tous les jeux ont en commun : l'envoi des événements à l'application, l'aide et la pause, les confettis, le son, les sauvegardes, les polices et le gabarit visuel.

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
    <!-- L'explication du jeu : fermée, l'application l'ouvre avec son bouton « Aide » -->
    <div id="help">
      <div class="help-panel">
        <h1>Mon jeu</h1>
        <p class="subtitle">Ce qu'il faut faire</p>
        <div class="rules">
          <p>🎯 Une règle par ligne</p>
        </div>
        <button>Jouer !</button>
      </div>
    </div>

    ...

    <script>
      function startGame() {
        GameAPI.gameStarted();
        // ...
      }

      // La partie commence dès l'ouverture du jeu
      startGame();
    </script>
  </body>
</html>
```

## Démarrage, aide et pause

**Le jeu s'ouvre sur la partie.** Pas d'écran de démarrage ni de bouton « Jouer » à presser : le script lance la première manche lui-même.

**L'explication est dans l'aide.** C'est l'élément `#help` du jeu. Il reste fermé ; le bouton « Aide » de l'en-tête de l'application demande au kit de l'ouvrir, et n'importe quel bouton qu'il contient (ou la touche Échap) le referme. Un jeu n'ouvre pas son aide lui-même et n'a pas de bouton pour cela.

**Le jeu attend pendant l'aide, sans rien avoir à faire.** Le kit, chargé avant le code du jeu, fournit `requestAnimationFrame`, `setTimeout`, `setInterval`, `performance.now()` et `Date.now()` : pendant l'aide il les suspend, arrête les animations CSS du jeu, le son et le clavier, puis tout reprend où il en était. Ce qu'il ne peut pas suspendre : les transitions CSS, `new Date()` et l'API Web Animations (`element.animate`). N'y mettez pas le temps du jeu.

**Rien ne se perd avant le premier geste.** Le jeu démarre sans que le joueur ait touché l'écran. Si attendre peut faire perdre (un serpent qui avance vers le mur), le jeu reste immobile jusqu'au premier appui ou à la première touche, comme le fait Serpent.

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

| Événement              | Points | Garde-fou                        |
| ---------------------- | ------ | -------------------------------- |
| Ouverture du jeu       | 5      | une fois, par l'application      |
| `GAME_STARTED`         | 0      | —                                |
| `ACTION_PERFORMED`     | 2      | 30 par niveau                    |
| `ITEM_COLLECTED`       | 10     | 10 par niveau                    |
| `LEVEL_COMPLETED`      | 20     | 10 niveaux différents par manche |
| `ACHIEVEMENT_UNLOCKED` | 30     | 2 succès différents par manche   |
| `GAME_COMPLETED`       | 50     | une fois par manche              |

Une **manche** commence à `gameStarted()` et se termine à `gameCompleted()` ; un **niveau** se termine à `levelCompleted()`, et les actions et objets se comptent à neuf dans le suivant.

Les garde-fous ne règlent pas ce que rapporte un jeu : ils arrêtent un jeu qui s'emballerait. **Une partie normale ne doit jamais les atteindre**, sinon les points s'arrêtent sans explication pour l'enfant.

- un niveau déjà payé ne l'est pas une seconde fois s'il est rejoué ;
- la victoire ne rapporte rien si la manche n'a rien rapporté d'autre.

### Règles à suivre

- **Ne signalez que la réussite.** Une erreur, une mauvaise bulle ou une fausse note ne sont pas des actions.
- **Un niveau réussi demande d'avoir réussi.** Dans un jeu à questions, ne signalez le niveau que si au moins la moitié des réponses sont bonnes.
- **Numérotez les niveaux.** `levelCompleted(1)` répété ne paie qu'une fois par manche.
- **Rejouer, c'est une nouvelle manche.** Appelez `gameStarted()` à chaque nouvelle partie, y compris depuis le bouton « Rejouer » de fin de partie.
- **Payez le résultat, pas le geste.** Un mot reconstitué, pas chaque lettre posée ; une pièce de puzzle amenée à sa place, pas chaque déplacement. Un geste qu'on peut répéter sans avancer ne doit rien rapporter.
- **Quand on peut réessayer jusqu'à trouver, ne payez que ce qui est trouvé du premier coup** (ou presque). Sinon essayer toutes les réponses rapporte autant que savoir : c'est le cas dans Intrus, Mots Mélangés et Dessin par points.
- **Une petite réussite fréquente est une action, une réussite plus rare un objet.** Une bonne réponse, une bulle, une lettre, une mélodie : action. Un mot entier, une étoile du labyrinthe, une manche gagnée contre l'ordinateur, une série de bonnes réponses : objet.
- **Dans un jeu sans fin**, terminez une manche de temps en temps (tous les cinq mots dans Koala et Biquette, toutes les quinze étoiles dans Cube qui tombe). Passé les plafonds d'une manche, plus rien n'est payé : pour l'enfant, les points s'arrêtent.

### Afficher les points

Un jeu n'a pas de score en points à lui. S'il en affiche un, ce sont les points que l'application vient de créditer, les mêmes que ceux de son en-tête :

```js
let points = 0;
GameKit.onPoints((earned) => {
  // appelé chaque fois qu'un événement du jeu est payé
  points += earned;
  scoreEl.textContent = `⭐ ${points}`;
});
```

Le jeu peut afficher ce qui lui appartient (coups joués, temps, mots trouvés), mais pas un nombre de points calculé avec son propre barème : l'enfant verrait deux comptes qui ne s'accordent pas. **L'étoile ⭐ est réservée aux points** : dans la barre de score d'un jeu, elle affiche ceux de l'application ; un autre compteur prend une autre icône (🎯, 🏆, 🍎). Ouvert hors de l'application, un jeu ne reçoit rien et son score reste à zéro.

### Vérifier les points d'un jeu

Chaque jeu a sa **manche parfaite** dans `scripts/perfect-runs.ts` : un petit pilote qui joue une manche entière par le code du jeu, sans une erreur. `bun run check-points` le lance en temps accéléré (trois niveaux de Mémoire en une seconde), paie ses événements au vrai barème et vérifie que :

- tout ce que le jeu signale est payé : aucun garde-fou n'est atteint ;
- la manche se termine par une victoire payée ;
- elle rapporte la valeur notée pour ce jeu, qui est sa valeur de référence : la changer se décide, elle ne dérive pas ;
- si le jeu affiche des points, ce sont ceux de l'application, au point près ;
- le bouton « Rejouer » ouvre une nouvelle manche ;
- la même manche **mal jouée** (mauvaises réponses, essais au hasard) ne rapporte rien.

```ts
memoire: {
  points: 24 * 2 + 3 * 20 + 50, // 24 paires, 3 niveaux, la victoire
  play: `async ({ until }) => {
    // les variables globales du jeu sont accessibles
    await until(() => !lockBoard, "plateau libre");
    ...
  }`,
},
```

Un jeu sans manche parfaite fait échouer la vérification. La commande affiche, pour chaque jeu, ce qu'une manche signale et rapporte : c'est le tableau à regarder pour comparer les jeux entre eux.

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

L'aide, le son et le plein écran ont leur bouton dans l'en-tête de l'application, au même endroit pour tous les jeux. Un jeu n'en a aucun, et pas de réglage de son à lui : il n'aurait pas la permission de passer en plein écran, et l'enfant aurait deux réglages à couper.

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

`_kit/template.css` contient le gabarit des jeux à écrans : boutons (`.btn`, `.btn-play`, `.btn-restart`), barre de score (`#hud`, `.hud-item`), canvas des confettis. Un jeu du gabarit ne redéfinit pas ces règles : il donne ses couleurs par des variables dans `:root`.

| Variable                 | Rôle                               | Valeur par défaut                           |
| ------------------------ | ---------------------------------- | ------------------------------------------- |
| `--kit-page-bg`          | Fond de la page                    | obligatoire                                 |
| `--kit-play-bg`          | Fond du bouton « Jouer »           | obligatoire                                 |
| `--kit-btn-hover-shadow` | Ombre d'un bouton survolé          | `0 8px 25px rgba(0, 0, 0, 0.2)`             |
| `--kit-restart-bg`       | Fond du bouton « Recommencer »     | `linear-gradient(135deg, #ff7043, #ff8a65)` |
| `--kit-hud-bg`           | Fond de la barre de score          | `rgba(255, 255, 255, 0.7)`                  |
| `--kit-hud-border`       | Bordure basse de la barre de score | `3px solid rgba(255, 255, 255, 0.9)`        |
| `--kit-buttons-margin`   | Marge au-dessus des boutons de fin | `15px`                                      |

`_kit/help.css` habille l'aide (`#help`, `.help-panel`, `.help-emojis`, `.rules`, son bouton) et contient la règle qui arrête les animations pendant la pause. `kit.css` l'importe. Un jeu de taille fixe qui ne veut pas de la remise à zéro de `kit.css` (Koala et Biquette, Cube qui tombe) inclut `help.css` seule. L'aide prend les couleurs du jeu par ces variables, toutes facultatives ; un jeu qui veut une aide à lui (Calcul Mental, Suites Logiques) remplace ces règles dans sa feuille.

| Variable                | Rôle                         | Valeur par défaut                    |
| ----------------------- | ---------------------------- | ------------------------------------ |
| `--kit-help-bg`         | Fond de l'aide               | un dégradé bleu clair et mauve       |
| `--panel`               | Fond du panneau              | `rgba(255, 255, 255, 0.92)`          |
| `--panel-border`        | Bordure du panneau           | `#ffffff`                            |
| `--ink`                 | Couleur du texte             | `#3d1f5c`                            |
| `--kit-panel-shadow`    | Ombre du panneau             | `0 16px 50px rgba(0, 0, 0, 0.2)`     |
| `--kit-panel-max-width` | Largeur maximale du panneau  | `500px`                              |
| `--kit-title-shadow`    | Ombre du titre               | `2px 2px 0 rgba(255, 255, 255, 0.5)` |
| `--kit-rules-bg`        | Fond de l'encadré des règles | `rgba(124, 77, 255, 0.1)`            |
| `--kit-play-bg`         | Fond du bouton de l'aide     | un dégradé violet                    |

Les jeux du gabarit déclarent aussi `--bg-top`, `--bg-bottom`, `--ink`, `--panel` et `--panel-border`, que leurs propres règles utilisent.

## Ce que les tests garantissent

`test/games.test.ts` lit le source de chaque jeu du catalogue :

- il charge le kit ;
- il ne dépend d'aucun serveur extérieur ;
- il n'enveloppe pas et ne garde pas ses appels à `GameAPI` ;
- il ne recopie pas les confettis, ne crée pas son contexte audio, n'écrit pas dans `localStorage` ;
- il n'a pas son propre bouton de son ou de plein écran ;
- il a son aide (`#help`), pas d'écran de démarrage, et ne l'ouvre pas lui-même ;
- il ne signale pas une erreur comme une action à payer.

`bun run check-games` ouvre ensuite chaque jeu dans Chrome : il démarre seul et sans erreur, signale son début de manche, ouvre son aide à la demande et attend derrière elle (animations, minuteries et horloge arrêtées) puis reprend, dessine les confettis, suit le réglage du son et range ses sauvegardes au bon endroit. Les jeux dont un comportement précis a été corrigé y ont leur scénario (`SCENARIOS` dans `scripts/check-games.ts`).

`bun run check-points` joue une manche parfaite et une manche ratée de chaque jeu (voir plus haut), et `bun run check` enchaîne toutes ces vérifications.

Avant de toucher au kit ou au gabarit, `bun run snapshot save avant --games` puis, après, `bun run snapshot compare avant --games` : la comparaison relève les styles calculés de chaque élément de chaque jeu et dit si le rendu a changé.
