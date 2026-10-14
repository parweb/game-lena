# Écrire un jeu avec le kit (GameKit)

Un jeu est un fichier HTML autonome, `games/<id>.html`, affiché par l'application dans une iframe. Il charge le **kit**, `GameKit` (`games/_kit/`), qui porte pour tous les jeux ce qui doit être pareil partout : le déroulement de la partie, ses étoiles et son bilan, la barre de score, l'aide et la pause, les sons et la voix, les confettis, les sauvegardes, les polices et le gabarit visuel.

**Les joueurs ont de 3 à 6 ans.** Ils ne lisent pas, ou à peine, et comptent jusqu'à dix ou vingt. Le kit est fait pour eux, et un jeu écrit avec lui n'a pas à y penser : une réussite donne une étoile, se tromper ne coûte rien, finir est toujours fêté.

## Ajouter un jeu

1. Créer `games/<id>.html`, en partant du squelette ci-dessous.
2. Le déclarer dans `shared/catalog.ts` sous le même `id` (titre, description, emoji, difficulté). Le titre du catalogue est aussi celui de `<title>` et du `<h1>` de l'aide, mot pour mot.
3. Écrire sa manche parfaite dans `scripts/perfect-runs.ts` (voir [Vérifier les étoiles d'un jeu](#vérifier-les-étoiles-dun-jeu)).
4. Lancer `bun run previews <id>` : la preview `public/previews/<id>.png` et son empreinte dans `public/previews/previews.json`.
5. Lancer `bun run check <id>` : typage, format et tests, puis `check-games --all` et `check-stars` pour ce jeu seulement. C'est la boucle rapide pendant qu'on écrit le jeu.

L'id sert à tout : nom du fichier, de la preview, URL `/play/<id>`, clés de sauvegarde. Les tests refusent un jeu sans fichier, sans preview à jour, sans manche parfaite ou absent du catalogue, et un fichier de jeu que le catalogue ne connaît pas.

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
      :root {
        /* les trois couleurs obligatoires du gabarit */
        --kit-page-bg: linear-gradient(180deg, #bfe6ff, #e7f6ff);
        --kit-play-bg: linear-gradient(135deg, #ef5350, #ff8a65);
        --ink: #4a2a12;
      }
      /* règles propres au jeu */
    </style>
  </head>
  <body>
    <!-- L'explication du jeu : fermée, l'application l'ouvre avec son bouton « Aide » -->
    <div id="help">
      <div class="help-panel">
        <h1>Mon jeu</h1>
        <p class="subtitle">Ce qu'il faut faire !</p>
        <div class="help-emojis">🔴 🟦 🔺</div>
        <div class="rules">
          <p>👆 Touche la bonne forme</p>
        </div>
        <button class="btn btn-play">Jouer !</button>
      </div>
    </div>

    <!-- La barre de score : les étoiles, le niveau, ce qui est fait -->
    <div id="hud">
      <div class="hud-item">
        <span class="hud-icon">⭐</span>
        <span data-kit="stars">0</span>
      </div>
      <div class="hud-level">Niveau <span data-kit="level">1</span></div>
      <div class="hud-item">
        <span class="hud-icon">🔺</span>
        <span id="progress">0 / 3</span>
      </div>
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

**L'explication est dans l'aide.** C'est l'élément `#help` du jeu. Il reste fermé ; le bouton « Aide » de l'en-tête de l'application demande au kit de l'ouvrir, et n'importe quel bouton qu'il contient (ou la touche Échap) le referme. Un jeu n'ouvre pas son aide lui-même et n'a pas de bouton pour cela. `GameKit.help.open()` et `GameKit.help.close()` existent pour les outils de vérification (`scripts/`), pas pour les jeux.

**L'aide parle à un enfant qui ne lit pas encore.** Une règle par ligne, chacune derrière un emoji qui la montre ; une illustration dans `.help-emojis`, que le kit anime. On dit « Touche », pas « Clique » : l'enfant joue souvent sur une tablette. La ponctuation est française, avec une espace avant `!`, `?` et `;`. L'étoile ⭐ est réservée au compte d'étoiles : elle ne sert pas de puce.

**Le jeu attend pendant l'aide, sans rien avoir à faire.** Le kit, chargé avant le code du jeu, fournit `requestAnimationFrame`, `setTimeout`, `setInterval`, `performance.now()` et `Date.now()` : pendant l'aide il les suspend, arrête les animations CSS du jeu, le son, la voix et le clavier, puis tout reprend où il en était. Ce qu'il ne peut pas suspendre : les transitions CSS, `new Date()` et l'API Web Animations (`element.animate`). N'y mettez pas le temps du jeu.

**Rien ne se perd avant le premier geste.** Le jeu démarre sans que le joueur ait touché l'écran. Si attendre peut faire perdre (un serpent qui avance vers le mur), le jeu reste immobile jusqu'au premier appui ou à la première touche, comme le fait Serpent.

## La partie, tenue par le kit

Le jeu dit ce qu'il est, une fois. Le kit ouvre la partie, lance chaque niveau, passe au suivant, et relance tout quand on rejoue : **un jeu ne dit jamais qu'une partie commence**, ne tient ni le numéro du niveau, ni le compte de ses étoiles.

```js
GameKit.game({
  levels: LEVELS.length, // s'il a des niveaux
  reset() {
    wordsCompleted = 0; // ce qui dure toute la partie, remis à zéro quand on rejoue
  },
  load(level) {
    // lancer le niveau `level` (1, 2, 3…), ou la partie s'il n'y a pas de niveaux
  },
});
```

Tout est facultatif, et trois formes couvrent tous les jeux :

| Le jeu…                                               | Il déclare                          | Et signale                                          |
| ----------------------------------------------------- | ----------------------------------- | --------------------------------------------------- |
| a des niveaux (Mémoire, Labyrinthe, et la plupart)    | `GameKit.game({ levels, load })`    | `GameKit.levelEnd()` à la fin de chaque niveau      |
| a une fin, sans niveaux (Quiz, Simon, Serpent, Cube)  | `GameKit.game({ load: startGame })` | `GameKit.gameEnd({ won })` quand la partie se finit |
| n'a pas de fin (Koala et Biquette, Morpion, Carnaval) | `GameKit.game({})`, ou avec `load`  | seulement `levelDone()` et `runDone()`              |

`GameKit.levelDone()` et `GameKit.runDone()` paient ce qui se gagne en chemin, sans bilan (voir [Sans bilan](#sans-bilan--paliers-et-manches)). Les jeux sans fin n'ont que ceux-là, mais un jeu qui finit s'en sert aussi : un palier toutes les cinq questions du Quiz ou toutes les cinq suites de Simon, une manche à chaque vague du Cube qui tombe ou tous les vingt-cinq fruits du Serpent.

`GameKit.level` donne le niveau en cours. `GameKit.restart()` recommence tout : c'est ce qu'appelle un bouton « Recommencer » propre au jeu.

## Les étoiles

Le jeu dit ce qui s'est passé, l'application compte. Un jeu n'a pas de barème et n'envoie jamais de nombre ; le kit non plus ne connaît pas le barème.

| Appel                             | Quand                                            | Étoiles |
| --------------------------------- | ------------------------------------------------ | ------- |
| `GameKit.star("Paire trouvée")`   | L'enfant a réussi quelque chose                  | 1       |
| `GameKit.levelEnd()`              | Un niveau est réussi (le bilan s'ouvre)          | 3       |
| `GameKit.gameEnd({ won: true })`  | La partie est gagnée (le bilan s'ouvre)          | 5       |
| `GameKit.levelDone()`             | Un palier est franchi, sans bilan                | 3       |
| `GameKit.runDone()`               | Une manche est gagnée, et le jeu continue        | 5       |
| `GameKit.stars`                   | Les étoiles gagnées depuis le début de la partie |         |
| `GameKit.onStars((n) => { ... })` | L'application vient de créditer `n` étoiles      |         |

Ces appels sont toujours sûrs. Hors de l'application (jeu ouvert seul), rien n'est payé, mais le bilan s'ouvre quand même et ses boutons mènent où ils doivent. Ouvrir un jeu donne aussi une étoile, créditée par l'application.

### Pour des enfants de 3 à 6 ans

- **Une réussite, une étoile.** Pas de valeurs à retenir : une paire trouvée, une lettre posée, une bulle éclatée, c'est une étoile. Le mot dit en argument (« Paire trouvée ») sert aux notifications.
- **Une réussite s'entend.** Un jeu qui donne des étoiles joue un son quand l'enfant réussit : `GameKit.audio.success()`, ou ses propres notes avec `tone()` et `notes()`.
- **Se tromper ne coûte rien.** On ne retire jamais rien, et une erreur n'annule pas la réussite qui suit. Si le jeu laisse réessayer jusqu'à trouver, l'étoile est donnée quand c'est trouvé, même au quatrième essai : à cet âge on apprend en essayant. Aucun jeu ne compte les erreurs.
- **Un niveau ne se perd pas.** Il n'y a ni temps écoulé, ni vies, ni « Perdu ! » : on finit le niveau, en réessayant autant qu'il faut.
- **Finir est toujours fêté.** Un niveau terminé donne ses trois étoiles et une partie menée au bout ses cinq, quel que soit le nombre de bonnes réponses.
- **L'étoile va à ce qui est réussi, pas au geste.** Une pièce de puzzle amenée à sa place, pas chaque déplacement ; la paire trouvée, pas chaque carte retournée. Un geste qu'on peut répéter sans avancer ne donne rien.
- **Ne donnez pas d'étoile pour une erreur**, même pour encourager : les messages du jeu sont là pour ça.

### L'étoile gagnée

Le jeu n'a rien à dessiner. Quand l'application crédite des étoiles, le kit les montre là où l'enfant vient d'agir : elles apparaissent sous son doigt, s'élèvent et s'effacent. Trois pour un niveau, cinq pour une partie finie. Le kit en montre au plus cinq à la fois (`MAX_STARS_SHOWN`) : ce n'est pas le barème, un crédit plus grand compte tout entier. C'est la même dans tous les jeux.

### La barre de score

La barre du gabarit a trois places, dans le même ordre partout :

```html
<div id="hud">
  <!-- à gauche : les étoiles de la partie, remplies par le kit -->
  <div class="hud-item">
    <span class="hud-icon">⭐</span>
    <span data-kit="stars">0</span>
  </div>
  <!-- au milieu : le niveau en cours, rempli par le kit -->
  <div class="hud-level">Niveau <span data-kit="level">1</span></div>
  <!-- à droite : ce qui est fait sur ce qu'il y a à faire, tenu par le jeu -->
  <div class="hud-item">
    <span class="hud-icon">🔺</span>
    <span id="progress">0 / 3</span>
  </div>
</div>
```

Le kit remplit `data-kit="stars"` et `data-kit="level"` : le jeu n'a ni compte à tenir, ni affichage à mettre à jour, ni rien à remettre à zéro quand on rejoue. Un jeu sans niveaux (Quiz, Simon, Serpent, Morpion) n'a pas de `.hud-level`. Le compteur de droite est au jeu, avec une icône de son thème (🔺, 🐾, 🍎).

Les étoiles de la barre sont celles de la partie : ce que l'application a crédité depuis qu'elle a commencé, l'étoile de lancement comprise à l'ouverture du jeu. « Rejouer » les remet à zéro. L'en-tête de l'application montre, lui, le total du joueur (`GameStarsMessage` dans `shared/protocol.ts`).

**L'étoile ⭐ est réservée à ce compte.** Un autre compteur (coups joués, objectif du niveau, mots trouvés) prend une autre icône, et aucun jeu n'affiche de « points » : l'enfant verrait deux comptes qui ne s'accordent pas. **Aucun jeu ne chronomètre l'enfant**, et aucun n'affiche d'erreurs (❌).

### Le bilan : fin d'un niveau, fin de la partie

Le même panneau dans tous les jeux, avec les mêmes boutons à la même place et le même son. Le jeu dit ce qui vient de se terminer ; il n'a ni panneau, ni styles, ni boutons à brancher.

```js
function onLevelComplete() {
  GameKit.levelEnd({ stats: [[shapesPlaced, "formes rangées"]] });
}
```

`GameKit.levelEnd()` paie le niveau en cours, et la partie si c'était le dernier. Il propose « Niveau suivant » et « Recommencer », ou « Rejouer » après le dernier niveau, et s'en occupe : il rappelle `load` avec le bon numéro. Un jeu sans niveaux appelle `GameKit.gameEnd({ won })` quand la partie se termine, gagnée ou non.

**Le bilan ne note pas l'enfant.** Pas d'étoiles de note, pas de « Temps », pas d'« Erreurs » : une stat dit ce qui a été réussi (`[n, "formes rangées"]`, `[n, "Mots trouvés"]`).

| Option             | Rôle                                                                 |
| ------------------ | -------------------------------------------------------------------- |
| `won`              | La partie est menée au bout : elle est payée (`gameEnd`)             |
| `retry: false`     | Pas de « Recommencer » : un mot trouvé ne se refait pas (`levelEnd`) |
| `title`, `message` | Les textes, si ceux du kit ne conviennent pas                        |
| `score`            | Un nombre ou un texte court, écrit en grand                          |
| `stats`            | `[[valeur, libellé], …]`                                             |
| `note`             | Une phrase de plus, sous le message                                  |
| `nextLabel`        | « Niveau suivant » par défaut (`levelEnd`)                           |
| `confetti`         | `false` pour ne pas fêter, `{ colors }` pour la palette du jeu       |

Le kit connaît encore deux options de `levelEnd`, `lost` (le niveau est raté et se refait) et `unpaid` (le niveau est fini sans être payé). Aucun jeu ne s'en sert, et les tests les refusent : pour un enfant de 3 à 6 ans, un niveau ne se perd pas.

**Ce qui est payé sonne** : un niveau réussi joue le son du niveau, le dernier niveau et la partie gagnée celui de la victoire. Une partie finie sans être gagnée (le serpent qui se cogne) se tait. Le bilan fait aussi taire la voix.

Pour un panneau qui ne rentre dans aucun de ces deux cas (les cinq manches gagnées du morpion, avec « Continuer »), `GameKit.result({ title, message, score, note, stats, buttons, confetti, sound })` montre le même panneau avec les boutons qu'on lui donne. `buttons` est une liste de `{ label, kind, action }`, où `kind` vaut `"next"` (la couleur de « Niveau suivant ») ou `"again"` (celle de « Recommencer ») ; `sound` vaut `"level"` ou `"win"`, et sans lui le panneau se tait. Le morpion est le seul jeu à s'en servir.

### Sans bilan : paliers et manches

Ce qui se gagne en chemin ne passe pas par le bilan : le jeu le signale et continue.

```js
wordsCompleted++;
GameKit.levelDone(); // un palier : un mot formé, cinq fruits mangés, une manche de morpion
if (wordsCompleted % 5 === 0) GameKit.runDone(); // une manche gagnée, la suivante commence
```

- **Le kit numérote les paliers** : chacun est payé une fois dans la manche.
- **Terminez une manche de temps en temps** (tous les cinq mots dans Koala et Biquette, toutes les quinze étoiles dans Cube qui tombe) : `runDone()` la paie et ouvre la suivante, sans remettre à zéro les étoiles affichées.

Le barème est dans `shared/protocol.ts`, avec deux garde-fous qui arrêtent un jeu qui s'emballerait : 60 réussites par niveau, 10 niveaux par manche. **Une partie normale ne doit jamais les atteindre**, sinon les étoiles s'arrêtent sans explication.

### Vérifier les étoiles d'un jeu

Chaque jeu a sa **manche parfaite** dans `scripts/perfect-runs.ts` : un petit pilote qui joue une manche entière par le code du jeu, sans une erreur. `bun run check-stars` le lance en temps accéléré, paie ses événements au vrai barème et vérifie que :

- tout ce que le jeu signale est payé : aucun garde-fou n'est atteint ;
- la manche se termine par une victoire payée ;
- elle compte le nombre de réussites et de niveaux noté pour ce jeu, qui est sa référence : le changer se décide, il ne dérive pas ;
- les étoiles de la barre du kit (`[data-kit="stars"]`) sont celles de l'application, à l'unité près ; la clé `score` désigne un autre élément où le jeu en affiche (`#score` dans Cube qui tombe) ;
- « Rejouer » ouvre une nouvelle manche, y compris depuis une manche entamée et après une manche jouée autrement : l'application n'a alors plus rien en compte ;
- la manche **jouée autrement** (`poor` : mauvaises réponses, essais au hasard) rapporte ce qui est prévu.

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

Une entrée a ces clés, et seulement celles-là :

| Clé         | Rôle                                                                              |
| ----------- | --------------------------------------------------------------------------------- |
| `play`      | Le pilote                                                                         |
| `successes` | Les réussites de la manche : un nombre, ou `[min, max]` quand le hasard s'en mêle |
| `levels`    | Les niveaux (ou paliers) terminés                                                 |
| `score`     | Facultatif : un autre élément qui affiche les étoiles                             |
| `poor`      | Facultatif : `{ play, successes, levels, win }`, la manche jouée autrement        |

`poor` dit ce que rapporte cette manche-là : rien si `successes`, `levels` et `win` sont absents, une partie (quelques réussites, des niveaux), ou autant que la manche parfaite quand le jeu laisse réessayer jusqu'à trouver. Tous les jeux n'en ont pas : huit n'en ont pas (memoire, ombres, bulles, pendu, labyrinthe, taquin, koala-biquette, trackpad-carnival).

Le pilote est une vraie fonction, envoyée telle quelle dans la page du jeu : elle y lit les variables du jeu par leur nom, mais ne voit rien du fichier où elle est écrite. Elle reçoit `wait(ms)`, `until(test, quoi)` et `result(quoi)`, qui attendent en temps de jeu. Pour un jeu où l'on fait glisser, le pilote joue de vrais gestes : `pointerdown`, `pointermove` puis `pointerup` sur les éléments, comme un doigt.

Le fichier est en `@ts-nocheck` : la forme des entrées est vérifiée par `scripts/lib/perfect-runs-check.ts`, avant que `check-stars` ne joue et dans `test/tooling.test.ts`. Une clé inconnue, un mauvais type, un jeu absent du catalogue ou un jeu sans manche parfaite font échouer la vérification. La commande affiche, pour chaque jeu, ce qu'une manche signale et rapporte : c'est le tableau à regarder pour comparer les jeux entre eux. `CHECK_SPEED` règle l'accélération du temps (20 par défaut), `CHECK_JOBS` le nombre de jeux joués à la fois (3).

## Le reste du kit : `GameKit`

### Petits outils

```js
GameKit.shuffle(cartes); // une copie de la liste, dans le désordre
```

Un jeu n'écrit pas son propre mélange, et ne trie pas au hasard (`sort(() => Math.random() - 0.5)`) : ce tri favorise certains ordres.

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

Les mêmes sons dans tous les jeux. Le bilan joue lui-même `level` et `win` : un jeu ne les appelle que pour ce qui se gagne sans bilan (une manche de morpion, une parade du Carnaval). Une mauvaise réponse qui tremble ou rougit joue aussi `error()`.

L'application ne joue aucun son pour les événements du jeu : les réussites et le bilan sonnent dans le jeu, par le kit. Ses propres sons sont ceux de ses boutons.

Pour un son qui n'est qu'au jeu, deux outils suffisent presque toujours :

```js
// Une note qui s'éteint toute seule ; plusieurs hauteurs pour qu'elle glisse
GameKit.audio.tone(523);
GameKit.audio.tone([600, 1200, 300], { at: [0.05, 0.15], duration: 0.2 }); // une bulle qui éclate
// Une suite de notes
GameKit.audio.notes([523, 659, 784], { step: 0.1, duration: 0.2 });
```

| Option     | Rôle                                                        | Par défaut        |
| ---------- | ----------------------------------------------------------- | ----------------- |
| `duration` | Durée de la note, en secondes ; nulle, elle prend le défaut | `0.3`             |
| `type`     | `"sine"`, `"triangle"`, `"square"`, `"sawtooth"`            | `"sine"`          |
| `volume`   | De 0 à 1 ; à 0, la note est à peine audible                 | `0.2`             |
| `delay`    | Dans combien de secondes                                    | `0`               |
| `at`       | Quand atteindre chaque hauteur suivante (`tone`)            | intervalles égaux |
| `step`     | Écart entre deux notes (`notes`)                            | `0.12`            |

Le kit prépare le son au premier geste de l'enfant (un navigateur ne le laisse démarrer qu'ainsi) : un jeu peut ensuite en jouer à n'importe quel moment. Tout passe par une sortie qui se coupe quand le son est coupé dans l'application : le bouton son vaut pour tous les jeux. `GameKit.audio.muted` dit si le son est coupé.

Pour ce que `tone()` ne sait pas faire (l'instrument du Piano des animaux : un filtre, une harmonique), `GameKit.audio.context()` donne le contexte audio et `GameKit.audio.output` le nœud où brancher le son, à la place de `context.destination`. Un jeu ne crée pas son propre `AudioContext`, et seul le piano se sert de ces deux-là.

L'aide, le son et le plein écran ont leur bouton dans l'en-tête de l'application, au même endroit pour tous les jeux. Un jeu n'en a aucun, et pas de réglage de son à lui : il n'aurait pas la permission de passer en plein écran, et l'enfant aurait deux réglages à couper.

### La voix

```js
GameKit.audio.say("Que mange le lapin ?"); // lire une phrase à voix haute
GameKit.audio.hush(); // la faire taire
```

Pour l'enfant qui ne lit pas, `say()` lit une phrase en français. Elle se tait d'elle-même quand le son est coupé, quand l'aide s'ouvre et quand le bilan s'ouvre ; une nouvelle phrase coupe la précédente. Un jeu ne passe pas par `speechSynthesis` lui-même : sa voix ne suivrait aucun de ces réglages. Le Quiz des animaux lit ainsi ses questions.

### Sauvegardes

```js
const best = GameKit.storage.get("bestStars", 0);
GameKit.storage.set("bestStars", 12);
```

Les valeurs sont rangées par jeu et par joueur (`game-lena-game:<jeu>:<joueur>:<nom>`) : chaque enfant a son record. Sans joueur sélectionné (jeu ouvert seul), elles vont au joueur `invite`. Un jeu n'écrit pas lui-même dans `localStorage`.

### Jeux de taille fixe

Un jeu dessiné dans un canvas de taille fixe (800 × 600 pour Koala et Biquette et Cube qui tombe) doit rester entier dans une petite fenêtre et jouable au doigt :

```js
GameKit.fit(canvas); // réduit et recentre l'élément quand la fenêtre est plus petite que lui

canvas.addEventListener("pointerdown", (event) => {
  const { x, y } = GameKit.pointerPosition(event, canvas); // coordonnées du canvas
});
```

### Gestes

Tous les jeux écoutent les événements `pointer*`, qui couvrent la souris et le doigt ; aucun n'écoute `touch*`, qui doublerait chaque geste. Mettez `touch-action: none` sur ce que le doigt déplace, pour qu'il bouge les objets du jeu et non la page. La page reste zoomable : pas de `user-scalable` dans la balise `viewport`.

## Styles

`_kit/kit.css` est la base de tous les jeux, sans exception : la remise à zéro commune (`box-sizing`, page sans marge ni défilement, pas de sélection de texte), les polices locales (importées de `_kit/fonts.css` : **Baloo 2** pour le texte, **Chewy** et **Rubik Bubbles** pour les titres), puis l'habillage de ce que le kit affiche lui-même : l'aide, le bilan et l'étoile gagnée. Aucun jeu ne charge quoi que ce soit depuis Internet.

Elle porte aussi les deux gestes d'une réponse, que chaque jeu pose sur ses propres éléments : la mauvaise tremble, la bonne saute.

```css
.carte.wrong {
  animation: kit-shake 0.4s ease;
}
.carte.correct {
  animation: kit-pop 0.5s ease;
}
```

`_kit/template.css` contient le gabarit des jeux à écrans : la page (fond et couleur du texte), les boutons (`.btn`, `.btn-play`), la barre de score (`#hud`, `.hud-item`, `.hud-icon`, `.hud-level`), la rangée de boutons du morpion (`.buttons-row`) et deux animations (`floatIn`, `bounce`). Tous les jeux sont bâtis dessus, sauf trois : Koala et Biquette et Cube qui tombe, dessinés dans un canvas, et le Carnaval du trackpad, qui a sa propre scène. Un jeu du gabarit ne redéfinit pas ces règles : il donne ses couleurs par des variables dans `:root`.

| Variable                 | Rôle                                                 | Valeur par défaut                           |
| ------------------------ | ---------------------------------------------------- | ------------------------------------------- |
| `--kit-page-bg`          | Fond de la page                                      | obligatoire                                 |
| `--ink`                  | Couleur du texte de la page                          | obligatoire                                 |
| `--kit-play-bg`          | Fond de `.btn-play`, le bouton « Jouer ! » de l'aide | obligatoire                                 |
| `--kit-btn-hover-shadow` | Ombre d'un bouton survolé                            | `0 8px 25px rgba(0, 0, 0, 0.2)`             |
| `--kit-hud-bg`           | Fond de la barre de score                            | `rgba(255, 255, 255, 0.7)`                  |
| `--kit-hud-border`       | Bordure basse de la barre de score                   | `3px solid rgba(255, 255, 255, 0.9)`        |
| `--kit-level-bg`         | Fond du niveau, au milieu de la barre                | `linear-gradient(135deg, #7c4dff, #b388ff)` |
| `--kit-level-ink`        | Couleur du niveau                                    | `white`                                     |
| `--kit-buttons-margin`   | Marge au-dessus de `.buttons-row` (morpion)          | `15px`                                      |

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

Le bilan de fin de niveau ou de partie (`#kit-result`, créé par le kit) prend les mêmes couleurs de panneau, plus `--kit-accent` pour ses chiffres (violet par défaut), `--kit-next-bg` pour le bouton « Niveau suivant » (vert par défaut) et `--kit-restart-bg` pour « Recommencer » et « Rejouer » (orange par défaut).

Les jeux du gabarit déclarent aussi `--panel` et `--panel-border`, et la plupart `--bg-top` et `--bg-bottom`, que leurs propres règles utilisent.

## Ce que les tests garantissent

`test/games.test.ts` lit le source de chaque jeu du catalogue.

Ce que le kit fournit, un jeu ne le refait pas :

- il charge le kit et sa feuille (`kit.js`, `kit.css`) ;
- il ne dépend d'aucun serveur extérieur ;
- il parle à l'application par `GameKit`, sans enveloppe ni garde ;
- il se déclare au kit, une fois, et n'ouvre ni ne ferme sa manche, ne numérote pas ses paliers, ne dit pas au bilan où l'on en est (seul `retry: false` est permis) ;
- il ne recopie pas les confettis, ne montre pas lui-même sa barre de score, ne réécrit ni le mélange ni la voix, et ne trie pas au hasard ;
- il ne chronomètre pas l'enfant : ni `GameKit.timer`, ni `data-kit="time"`, ni secondes comptées ;
- il est bâti sur le gabarit, sauf Koala et Biquette, Cube qui tombe et le Carnaval du trackpad ;
- il ne crée pas de contexte audio et ne contourne pas la sortie du kit ; ses sons sont ceux du kit ou de `tone()` et `notes()` (seul le piano règle ses oscillateurs) ;
- il a son aide (`#help`), pas d'écran de démarrage, et ne l'ouvre pas lui-même ;
- s'il passe par le bilan du kit, il ne garde rien d'un panneau de fin à lui ;
- sa mauvaise réponse tremble et sa bonne réponse saute comme dans le kit (sauf quelques jeux nommés dans le test), et une mauvaise réponse qui tremble ou rougit joue `error()` ;
- chaque animation qu'il utilise est définie, et chaque variante de bouton (`btn-…`) a son style ;
- il n'a pas son propre bouton de son ou de plein écran, et n'écrit pas dans `localStorage`.

Les étoiles :

- une étoile affichée est celle du kit (`data-kit="stars"` ou `GameKit.stars`), et aucun jeu ne compte en « points » ;
- aucun jeu ne donne d'étoile pour une erreur ; dans Mémoire, seule la paire trouvée en donne, et dans Serpent un fruit n'est signalé qu'une fois ;
- les étoiles d'une vague de Cube qui tombe restent sous le garde-fou.

Pour des enfants de 3 à 6 ans :

- le titre est le même au catalogue, dans `<title>` et dans le `<h1>` de l'aide ;
- le bilan ne note pas (`rating`) et rien ne compte les erreurs (« Erreurs », ❌ dans la barre) ;
- aucun niveau ne se perd : ni `lost`, ni `unpaid`, ni « Trop lent », « Temps écoulé », « Perdu ! » ou « Oh non » ;
- une réussite s'entend ;
- la barre d'un jeu du gabarit commence par ⭐ et les étoiles du kit ;
- l'aide ne dit pas « Clique », met une espace avant `!`, `?` et `;`, n'utilise pas ⭐ et prend l'illustration du kit ;
- les gestes sont ceux du pointeur (aucun `touch*`), et la page se zoome (pas de `user-scalable`).

Les autres tests :

- `shared/catalog.test.ts` : chaque jeu du catalogue a son fichier et sa preview, chaque fichier de jeu est au catalogue, les ids sont uniques, les titres et descriptions suivent la typographie française ;
- `test/kit-protocol.test.ts` : `kit.js` parle le langage de `shared/protocol.ts` (il n'envoie que des `GAME_EVENT`, chacun des événements du contrat et rien d'autre, comprend `SHOW_HELP` et `GAME_STARS`) et range ses données sous les clés de `src/lib/storageKeys.ts`, joueur `invite` compris ;
- `test/previews.test.ts` : chaque preview a été prise depuis la dernière modification de son jeu et du kit ;
- `test/tooling.test.ts` : les manches parfaites sont bien formées, une par jeu, leur vérification relève une entrée mal formée, et aucun binaire `bun` de `node_modules` ne masque celui du système.

`bun run check-games` ouvre ensuite chaque jeu dans Chrome : il démarre seul et sans erreur, signale son début de manche, encaisse au clavier les touches qu'un jeu peut écouter (aucune erreur, et plus rien n'atteint le jeu derrière le bilan), ouvre son aide à la demande et attend derrière elle (animations, minuteries et horloge arrêtées) puis reprend, dessine les confettis, montre les étoiles créditées sous le geste, suit le réglage du son et range ses sauvegardes au bon endroit. Il vérifie aussi ce que le kit tient pour le jeu : la barre de score montre le niveau et les étoiles du kit, le son est prêt au premier geste avec un seul contexte audio, chaque son du kit se joue, la voix existe, et les bilans sonnent quand ils paient et se taisent sinon. Sur tablette, aucun bouton ne sort de l'écran. `--desktop` (par défaut), `--tablet` et `--portrait` choisissent l'écran, `--all` les prend tous les trois. Les jeux dont un comportement précis a été corrigé y ont leur scénario (`SCENARIOS` dans `scripts/check-games.ts`).

`bun run check-stars` joue la manche parfaite de chaque jeu, et celle jouée autrement quand le jeu en a une (voir plus haut). `bun run check <ids…>` enchaîne typage, format, tests, `check-games --all` et `check-stars` pour ces jeux ; `bun run check` seul vérifie tout, application comprise.

Avant de toucher au kit ou au gabarit, `bun run snapshot save avant --games` puis, après, `bun run snapshot compare avant --games` : la comparaison relève les styles calculés de chaque élément de chaque jeu et dit si le rendu a changé. Un changement visuel voulu se termine par `bun run previews`, qui refait les previews périmées.
