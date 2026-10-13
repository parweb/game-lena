# Écrire un jeu avec le kit (GameKit)

Un jeu est un fichier HTML autonome, `games/<id>.html`, affiché par l'application dans une iframe. Il charge le **kit**, `GameKit` (`games/_kit/`), qui porte pour tous les jeux ce qui doit être pareil partout : le déroulement de la partie, ses étoiles et son bilan, la barre de score, l'aide et la pause, les sons, les confettis, les sauvegardes, les polices et le gabarit visuel.

**Les joueurs ont de 3 à 6 ans.** Ils ne lisent pas, ou à peine, et comptent jusqu'à dix ou vingt. Le kit est fait pour eux, et un jeu écrit avec lui n'a pas à y penser : une réussite donne une étoile, se tromper ne coûte rien, finir est toujours fêté.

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

    <!-- La barre de score : le kit remplit ce qui porte data-kit -->
    <div id="hud">
      <div class="hud-item">
        <span class="hud-icon">⭐</span>
        <span data-kit="stars">0</span>
      </div>
      <div class="hud-level">Niveau <span data-kit="level">1</span></div>
    </div>

    ...

    <script>
      function loadLevel(level) {
        // construire le niveau `level` : 1, 2, 3…
      }

      // Le jeu se déclare, une fois : le kit ouvre la partie et lance le niveau 1
      GameKit.game({ levels: 3, load: loadLevel });
    </script>
  </body>
</html>
```

## Démarrage, aide et pause

**Le jeu s'ouvre sur la partie.** Pas d'écran de démarrage ni de bouton « Jouer » à presser : en se déclarant (`GameKit.game`), le jeu laisse le kit lancer la première manche.

**L'explication est dans l'aide.** C'est l'élément `#help` du jeu. Il reste fermé ; le bouton « Aide » de l'en-tête de l'application demande au kit de l'ouvrir, et n'importe quel bouton qu'il contient (ou la touche Échap) le referme. Un jeu n'ouvre pas son aide lui-même et n'a pas de bouton pour cela.

**Le jeu attend pendant l'aide, sans rien avoir à faire.** Le kit, chargé avant le code du jeu, fournit `requestAnimationFrame`, `setTimeout`, `setInterval`, `performance.now()` et `Date.now()` : pendant l'aide il les suspend, arrête les animations CSS du jeu, le son et le clavier, puis tout reprend où il en était. Ce qu'il ne peut pas suspendre : les transitions CSS, `new Date()` et l'API Web Animations (`element.animate`). N'y mettez pas le temps du jeu.

**Rien ne se perd avant le premier geste.** Le jeu démarre sans que le joueur ait touché l'écran. Si attendre peut faire perdre (un serpent qui avance vers le mur), le jeu reste immobile jusqu'au premier appui ou à la première touche, comme le fait Serpent.

## La partie, tenue par le kit

Le jeu dit ce qu'il est, une fois. Le kit ouvre la partie, lance chaque niveau, passe au suivant, et relance tout quand on rejoue : **un jeu ne dit jamais qu'une partie commence**, ne tient ni le numéro du niveau, ni le compte de ses étoiles, ni son chronomètre.

```js
GameKit.game({
  levels: LEVELS.length, // s'il a des niveaux
  reset() {
    totalErrors = 0; // ce qui dure toute la partie, remis à zéro quand on rejoue
  },
  load(level) {
    // lancer le niveau `level` (1, 2, 3…), ou la partie s'il n'y a pas de niveaux
  },
});
```

Tout est facultatif, et trois formes couvrent tous les jeux :

| Le jeu…                               | Il déclare                          | Et signale                                               |
| ------------------------------------- | ----------------------------------- | -------------------------------------------------------- |
| a des niveaux (Mémoire, Labyrinthe)   | `GameKit.game({ levels, load })`    | `GameKit.levelEnd()` à la fin de chaque niveau           |
| a une fin, sans niveaux (Quiz, Simon) | `GameKit.game({ load: startGame })` | `GameKit.gameEnd({ won })` quand la partie se termine    |
| n'a pas de fin (Koala, Carnaval)      | `GameKit.game({})`, ou avec `load`  | `GameKit.levelDone()` et `GameKit.runDone()`, sans bilan |

`GameKit.level` donne le niveau en cours. `GameKit.restart()` recommence tout : c'est ce qu'appelle un bouton « Recommencer » propre au jeu.

## Les étoiles

Le jeu dit ce qui s'est passé, l'application compte. Un jeu n'a pas de barème et n'envoie jamais de nombre.

| Appel                             | Quand                                            | Étoiles |
| --------------------------------- | ------------------------------------------------ | ------- |
| `GameKit.star("Paire trouvée")`   | L'enfant a réussi quelque chose                  | 1       |
| `GameKit.levelEnd()`              | Un niveau est réussi (le bilan s'ouvre)          | 3       |
| `GameKit.gameEnd({ won: true })`  | La partie est gagnée (le bilan s'ouvre)          | 5       |
| `GameKit.levelDone()`             | Un palier est franchi, sans bilan                | 3       |
| `GameKit.runDone()`               | Une manche est gagnée, et le jeu continue        | 5       |
| `GameKit.stars`                   | Les étoiles gagnées depuis le début de la partie |         |
| `GameKit.onStars((n) => { ... })` | L'application vient de créditer `n` étoiles      |         |

Ces appels sont toujours sûrs : hors de l'application (jeu ouvert seul), ils ne font rien. Ouvrir un jeu donne aussi une étoile, créditée par l'application.

### Pour des enfants de 3 à 6 ans

- **Une réussite, une étoile.** Pas de valeurs à retenir : une paire trouvée, une lettre posée, une bulle éclatée, c'est une étoile. Le mot dit en argument (« Paire trouvée ») sert aux notifications.
- **Se tromper ne coûte rien.** On ne retire jamais rien, et une erreur n'annule pas la réussite qui suit. Si le jeu laisse réessayer jusqu'à trouver, l'étoile est donnée quand c'est trouvé, même au quatrième essai : à cet âge on apprend en essayant.
- **Finir est toujours fêté.** Un niveau terminé donne ses trois étoiles et une partie menée au bout ses cinq, quel que soit le nombre de bonnes réponses.
- **L'étoile va à ce qui est réussi, pas au geste.** Une pièce de puzzle amenée à sa place, pas chaque déplacement ; la paire trouvée, pas chaque carte retournée. Un geste qu'on peut répéter sans avancer ne donne rien.
- **Ne donnez pas d'étoile pour une erreur**, même pour encourager : les messages du jeu sont là pour ça.

### L'étoile gagnée

Le jeu n'a rien à dessiner. Quand l'application crédite une étoile, le kit la montre là où l'enfant vient d'agir : elle apparaît sous son doigt, s'élève et s'efface. Trois pour un niveau, cinq pour une partie finie. C'est la même dans tous les jeux.

### La barre de score

Le kit remplit les éléments qui le demandent. Le jeu n'a ni compte à tenir, ni affichage à mettre à jour, ni rien à remettre à zéro quand on rejoue :

```html
<span data-kit="stars">0</span>
<!-- les étoiles de la partie, à côté d'une icône ⭐ -->
<span data-kit="level">1</span>
<!-- le niveau en cours -->
<span data-kit="time">0:00</span>
<!-- le chronomètre du niveau -->
```

Les étoiles affichées sont celles que l'application vient de créditer, les mêmes que celles de son en-tête. Le chronomètre repart de zéro à chaque niveau et s'arrête au bilan ; le jeu le lance quand le niveau commence vraiment (`GameKit.timer.start()`, après l'aperçu des cartes dans Mémoire), peut l'arrêter (`GameKit.timer.stop()`) et le lire (`GameKit.timer.seconds`). Il attend avec le jeu pendant l'aide.

**L'étoile ⭐ est réservée à ce compte.** Un autre compteur (coups joués, objectif du niveau, mots trouvés) prend une autre icône (🎯, 🏆, 🍎), et aucun jeu n'affiche de « points » : l'enfant verrait deux comptes qui ne s'accordent pas.

### Le bilan : fin d'un niveau, fin de la partie

Le même panneau dans tous les jeux, avec les mêmes boutons à la même place et le même son. Le jeu dit ce qui vient de se terminer ; il n'a ni panneau, ni styles, ni boutons à brancher.

```js
function onLevelComplete() {
  GameKit.levelEnd({
    rating: errors === 0 ? 3 : errors <= 2 ? 2 : 1,
    stats: [
      [GameKit.formatTime(GameKit.timer.seconds), "Temps"],
      [errors, "Erreurs"],
    ],
  });
}
```

`GameKit.levelEnd()` paie le niveau en cours, et la partie si c'était le dernier. Il propose « Niveau suivant » et « Recommencer », ou « Rejouer » après le dernier niveau, et s'en occupe : il rappelle `load` avec le bon numéro. Un jeu sans niveaux appelle `GameKit.gameEnd({ won })` quand la partie se termine, gagnée ou non.

| Option             | Rôle                                                                 |
| ------------------ | -------------------------------------------------------------------- |
| `won`              | La partie est menée au bout : elle est payée (`gameEnd`)             |
| `lost`             | Le niveau est raté : rien n'est payé, on le refait (`levelEnd`)      |
| `unpaid`           | Le niveau est fini sans être réussi : rien n'est payé (`levelEnd`)   |
| `retry: false`     | Pas de « Recommencer » : un mot trouvé ne se refait pas (`levelEnd`) |
| `title`, `message` | Les textes, si ceux du kit ne conviennent pas                        |
| `rating`           | De 1 à 3 : les étoiles du bilan                                      |
| `score`            | Un nombre ou un texte court, écrit en grand                          |
| `stats`            | `[[valeur, libellé], …]`                                             |
| `note`             | Une phrase de plus, sous le message                                  |
| `nextLabel`        | « Niveau suivant » par défaut (`levelEnd`)                           |
| `confetti`         | `false` pour ne pas fêter, `{ colors }` pour la palette du jeu       |

Les étoiles du bilan (`rating`) disent comment le niveau s'est passé ; elles ne changent rien à ce qu'il rapporte. **Ce qui est payé sonne** : un niveau réussi joue le son du niveau, le dernier niveau et la partie gagnée celui de la victoire ; un niveau raté et une partie perdue se taisent.

Pour un panneau qui ne rentre dans aucun de ces deux cas (la manche de morpion, avec « Continuer »), `GameKit.result({ title, message, stats, buttons, sound })` montre le même panneau avec les boutons qu'on lui donne.

### Sans bilan : paliers et manches

Un jeu sans fin n'ouvre pas de bilan : il signale ce qui se gagne en chemin.

```js
wordsCompleted++;
GameKit.levelDone(); // un palier : un mot formé, cinq fruits mangés, une manche de morpion
if (wordsCompleted % 5 === 0) GameKit.runDone(); // une manche gagnée, la suivante commence
```

- **Le kit numérote les paliers** : chacun est payé une fois dans la manche.
- **Terminez une manche de temps en temps** (tous les cinq mots dans Koala et Biquette, toutes les quinze étoiles dans Cube qui tombe) : `runDone()` la paie et ouvre la suivante, sans remettre à zéro les étoiles affichées.

Le barème est dans `shared/protocol.ts`, avec deux garde-fous qui arrêtent un jeu qui s'emballerait : 60 réussites par niveau, 10 niveaux par manche. **Une partie normale ne doit jamais les atteindre**, sinon les étoiles s'arrêtent sans explication.

### Vérifier les étoiles d'un jeu

Chaque jeu a sa **manche parfaite** dans `scripts/perfect-runs.ts` : un petit pilote qui joue une manche entière par le code du jeu, sans une erreur. `bun run check-stars` le lance en temps accéléré (trois niveaux de Mémoire en une seconde), paie ses événements au vrai barème et vérifie que :

- tout ce que le jeu signale est payé : aucun garde-fou n'est atteint ;
- la manche se termine par une victoire payée ;
- elle compte le nombre de réussites et de niveaux noté pour ce jeu, qui est sa référence : le changer se décide, il ne dérive pas ;
- si le jeu affiche des étoiles, ce sont celles de l'application, à l'unité près ;
- « Rejouer » ouvre une nouvelle manche, y compris depuis une manche entamée et après une défaite : l'application n'a alors plus rien en compte ;
- la même manche **jouée autrement** rapporte ce qui est prévu : rien si l'on n'a rien réussi, autant que la manche parfaite si l'on a seulement tâtonné.

```ts
memoire: {
  successes: 24, // les paires des trois niveaux
  levels: 3,
  play: async ({ until, result }) => {
    // les variables globales du jeu sont accessibles par leur nom
    await until(() => !lockBoard, "plateau libre");
    ...
    // le bilan du kit, et son bouton « Niveau suivant »
    (await result("bilan du niveau")).querySelector(".kit-next")?.click();
  },
},
```

Le pilote est une vraie fonction, envoyée telle quelle dans la page du jeu : elle y lit les variables du jeu par leur nom, mais ne voit rien du fichier où elle est écrite. Elle reçoit `wait(ms)`, `until(test, quoi)` et `result(quoi)`, qui attendent en temps de jeu.

Un jeu sans manche parfaite fait échouer la vérification. La commande affiche, pour chaque jeu, ce qu'une manche signale et rapporte : c'est le tableau à regarder pour comparer les jeux entre eux.

## Le reste du kit : `GameKit`

### Petits outils

```js
GameKit.shuffle(cartes); // une copie de la liste, dans le désordre
GameKit.formatTime(65); // « 1:05 »
```

Un jeu n'écrit pas les siens : sept jeux avaient leur mélange, cinq leur affichage du temps.

### Confettis

```js
GameKit.confetti();
GameKit.confetti({ colors: ["#43a047", "#fdd835", "#1e88e5"], count: 120 });
```

Le kit les dessine dans un canvas plein écran qu'il crée lui-même. Le bilan les lance tout seul : un jeu n'appelle `confetti()` que pour fêter autre chose.

### Sons

```js
GameKit.audio.success(); // l'enfant a réussi quelque chose
GameKit.audio.error(); // ce n'est pas ça : un son bref, qui ne gronde pas
GameKit.audio.level(); // un palier est passé
GameKit.audio.win(); // la partie est gagnée
```

Les mêmes sons dans tous les jeux. Le bilan joue lui-même `level` et `win` : un jeu ne les appelle que pour ce qui se gagne sans bilan (une parade du Carnaval).

Pour un son qui n'est qu'au jeu, deux outils suffisent presque toujours :

```js
// Une note qui s'éteint toute seule ; plusieurs hauteurs pour qu'elle glisse
GameKit.audio.tone(523);
GameKit.audio.tone([600, 1200, 300], { at: [0.05, 0.15], duration: 0.2 }); // une bulle qui éclate
// Une suite de notes
GameKit.audio.notes([523, 659, 784], { step: 0.1, duration: 0.2 });
```

| Option     | Rôle                                             | Par défaut        |
| ---------- | ------------------------------------------------ | ----------------- |
| `duration` | Durée de la note, en secondes                    | `0.3`             |
| `type`     | `"sine"`, `"triangle"`, `"square"`, `"sawtooth"` | `"sine"`          |
| `volume`   | De 0 à 1                                         | `0.2`             |
| `delay`    | Dans combien de secondes                         | `0`               |
| `at`       | Quand atteindre chaque hauteur suivante (`tone`) | intervalles égaux |
| `step`     | Écart entre deux notes (`notes`)                 | `0.12`            |

Le kit prépare le son au premier geste de l'enfant (un navigateur ne le laisse démarrer qu'ainsi) : un jeu peut ensuite en jouer à n'importe quel moment. Tout passe par une sortie qui se coupe quand le son est coupé dans l'application : le bouton son vaut pour tous les jeux.

Pour ce que `tone()` ne sait pas faire (l'instrument du Piano des animaux : un filtre, une harmonique), `GameKit.audio.context()` donne le contexte audio et `GameKit.audio.output` le nœud où brancher le son, à la place de `context.destination`. Un jeu ne crée pas son propre `AudioContext`.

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

`_kit/kit.css` est la base de tous les jeux, sans exception : la remise à zéro commune (`box-sizing`, page sans marge ni défilement, pas de sélection de texte), les polices locales, **Baloo 2** (texte), **Chewy** et **Rubik Bubbles** (titres), puis l'habillage de ce que le kit affiche lui-même : l'aide, le bilan et l'étoile gagnée. Aucun jeu ne charge quoi que ce soit depuis Internet.

Elle porte aussi les deux gestes d'une réponse, que chaque jeu pose sur ses propres éléments : la mauvaise tremble, la bonne saute.

```css
.carte.wrong {
  animation: kit-shake 0.4s ease;
}
.carte.correct {
  animation: kit-pop 0.5s ease;
}
```

`_kit/template.css` contient le gabarit des jeux à écrans : boutons (`.btn`, `.btn-play`, `.btn-restart`) et barre de score (`#hud`, `.hud-item`, `.hud-level`). Un jeu du gabarit ne redéfinit pas ces règles : il donne ses couleurs par des variables dans `:root`.

| Variable                 | Rôle                               | Valeur par défaut                           |
| ------------------------ | ---------------------------------- | ------------------------------------------- |
| `--kit-page-bg`          | Fond de la page                    | obligatoire                                 |
| `--kit-play-bg`          | Fond du bouton « Jouer »           | obligatoire                                 |
| `--kit-btn-hover-shadow` | Ombre d'un bouton survolé          | `0 8px 25px rgba(0, 0, 0, 0.2)`             |
| `--kit-restart-bg`       | Fond du bouton « Recommencer »     | `linear-gradient(135deg, #ff7043, #ff8a65)` |
| `--kit-hud-bg`           | Fond de la barre de score          | `rgba(255, 255, 255, 0.7)`                  |
| `--kit-hud-border`       | Bordure basse de la barre de score | `3px solid rgba(255, 255, 255, 0.9)`        |
| `--kit-buttons-margin`   | Marge au-dessus des boutons de fin | `15px`                                      |

`kit.css` habille l'aide (`#help`, `.help-panel`, `.help-emojis`, `.rules`, son bouton) et contient la règle qui arrête les animations pendant la pause. L'aide prend les couleurs du jeu par ces variables, toutes facultatives ; aucun jeu n'a plus d'aide à lui.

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

Le bilan de fin de niveau ou de partie (`#kit-result`, créé par le kit) prend les mêmes couleurs de panneau, plus `--kit-accent` pour ses chiffres (violet par défaut), `--kit-next-bg` pour le bouton « Niveau suivant » (vert par défaut) et `--kit-restart-bg` pour « Recommencer ».

Les jeux du gabarit déclarent aussi `--bg-top`, `--bg-bottom`, `--ink`, `--panel` et `--panel-border`, que leurs propres règles utilisent.

## Ce que les tests garantissent

`test/games.test.ts` lit le source de chaque jeu du catalogue :

- il charge le kit ;
- il ne dépend d'aucun serveur extérieur ;
- il parle à l'application par `GameKit`, sans enveloppe ni garde ;
- il se déclare au kit, une fois, et n'ouvre ni ne ferme sa manche, ne numérote pas ses paliers, ne dit pas au bilan où l'on en est ;
- il ne recopie ni les confettis ni les petits outils du kit (mélange, affichage du temps), ne compte pas les secondes, n'écrit pas dans `localStorage` ;
- ses sons sont ceux du kit ou des notes du kit : il ne crée ni contexte audio ni oscillateur (sauf le piano, pour ses touches) ;
- il n'a pas son propre bouton de son ou de plein écran ;
- il n'affiche pas de « points », et une étoile dans sa barre de score est celle que remplit le kit ;
- chaque animation qu'il utilise est définie, chaque variante de bouton (`btn-…`) a son style, et sa mauvaise réponse tremble comme dans le kit ;
- s'il passe par le bilan du kit, il ne garde rien d'un panneau de fin à lui ;
- il a son aide (`#help`), pas d'écran de démarrage, et ne l'ouvre pas lui-même ;
- il ne donne pas d'étoile pour une erreur.

`bun run check-games` ouvre ensuite chaque jeu dans Chrome : il démarre seul et sans erreur, signale son début de manche, encaisse au clavier les touches qu'un jeu peut écouter (aucune erreur, et plus rien n'atteint le jeu derrière le bilan), ouvre son aide à la demande et attend derrière elle (animations, minuteries et horloge arrêtées) puis reprend, dessine les confettis, suit le réglage du son et range ses sauvegardes au bon endroit. Il vérifie aussi ce que le kit tient pour le jeu : la barre de score montre le niveau et les étoiles du kit, le chronomètre compte, le son est prêt au premier geste, chaque son du kit se joue, et les bilans sonnent quand ils paient et se taisent sinon. Les jeux dont un comportement précis a été corrigé y ont leur scénario (`SCENARIOS` dans `scripts/check-games.ts`).

`bun run check-stars` joue une manche parfaite de chaque jeu, et une jouée autrement (voir plus haut), et `bun run check` enchaîne toutes ces vérifications.

Avant de toucher au kit ou au gabarit, `bun run snapshot save avant --games` puis, après, `bun run snapshot compare avant --games` : la comparaison relève les styles calculés de chaque élément de chaque jeu et dit si le rendu a changé.
