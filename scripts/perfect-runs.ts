// @ts-nocheck — les pilotes lisent et modifient les variables des jeux par
// leur nom (LEVELS, lockBoard, loadLevel…), que TypeScript ne connaît pas. Ce
// sont de vraies fonctions, formatées et relues à l'import ; ce qu'elles font
// est vérifié en les exécutant, à chaque `bun run check-stars`.
//
// Une manche parfaite de chaque jeu, jouée par son code.
//
// `play` est envoyé tel quel dans la page du jeu (son texte, pas sa
// fermeture : il ne voit rien de ce fichier), où les variables globales du jeu
// sont accessibles ; il reçoit de quoi attendre (en temps de jeu, accéléré) :
//   wait(ms)                 laisser passer du temps
//   until(test, quoi)        attendre qu'une condition soit vraie, ou échouer
//   result(quoi)             attendre le bilan du kit, et le recevoir
// Il rend la main quand la manche est gagnée.
//
// `successes` et `levels` disent ce que cette manche fait gagner : le nombre
// de réussites (une fourchette quand le hasard du jeu le fait varier, selon
// la longueur des mots par exemple) et de niveaux terminés. La victoire s'y
// ajoute. Ce sont les valeurs de référence du jeu : les changer se décide.
//
// Les étoiles qu'un jeu affiche sont celles de l'application, à l'unité près :
// check-stars le vérifie de lui-même dans la barre du kit ([data-kit="stars"]).
// `score` désigne un autre élément où le jeu en affiche, s'il en a un.
//
// `poor` joue la même manche autrement (mauvaises réponses, essais au
// hasard) et dit ce qu'elle rapporte : rien si rien n'est précisé, une partie
// (quelques réussites, des niveaux), ou autant qu'une manche parfaite quand
// le jeu laisse essayer jusqu'à réussir.
//
// La forme des entrées (clés, types, un jeu du catalogue par entrée et une
// entrée par jeu) est vérifiée par scripts/lib/perfect-runs-check.ts.
export interface Tools {
  wait(ms: number): Promise<void>;
  until(test: () => unknown, what: string, timeout?: number): Promise<void>;
  result(what?: string): Promise<Element>;
}

export type Driver = (tools: Tools) => Promise<void>;

export interface PerfectRun {
  play: Driver;
  successes: number | [number, number];
  levels: number;
  score?: string;
  poor?: { play: Driver; successes?: number; levels?: number; win?: boolean };
}

export const PERFECT_RUNS: Record<string, PerfectRun> = {
  // 6, 8 puis 10 paires, trois niveaux, la victoire. Joué autrement : deux
  // cartes différentes retournées avant chaque bonne paire ; elles se
  // recachent, on réessaie, et chaque paire trouvée rapporte autant
  memoire: {
    successes: 24,
    levels: 3,
    play: async ({ until, result }) => {
      for (let level = 0; level < LEVELS.length; level++) {
        await until(
          () =>
            grid.querySelectorAll(".card").length === LEVELS[level].pairs * 2 &&
            !lockBoard,
          "cartes du niveau " + (level + 1),
        );
        const pairs = {};
        for (const card of grid.querySelectorAll(".card")) {
          (pairs[card.dataset.emoji] ??= []).push(card);
        }
        for (const [first, second] of Object.values(pairs)) {
          await until(
            () => !lockBoard && flippedCards.length === 0,
            "plateau libre",
          );
          first.click();
          second.click();
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        for (let level = 0; level < LEVELS.length; level++) {
          await until(
            () =>
              grid.querySelectorAll(".card").length ===
                LEVELS[level].pairs * 2 && !lockBoard,
            "cartes du niveau " + (level + 1),
          );
          const pairs = {};
          for (const card of grid.querySelectorAll(".card")) {
            (pairs[card.dataset.emoji] ??= []).push(card);
          }
          const all = Object.values(pairs);
          for (let pair = 0; pair < all.length; pair++) {
            const [first, second] = all[pair];
            // Une carte de cette paire avec une carte de la suivante
            if (pair < all.length - 1) {
              await until(
                () => !lockBoard && flippedCards.length === 0,
                "plateau libre",
              );
              first.click();
              all[pair + 1][0].click();
            }
            await until(
              () => !lockBoard && flippedCards.length === 0,
              "cartes recachées",
            );
            first.click();
            second.click();
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 24,
      levels: 3,
      win: true,
    },
  },

  // 3 à 7 ombres par niveau, cinq niveaux, la victoire. Joué autrement : une
  // mauvaise ombre avant la bonne, pour chaque objet ; on réessaie, et chaque
  // ombre trouvée rapporte autant
  ombres: {
    successes: 25,
    levels: 5,
    play: async ({ until, result }) => {
      for (let level = 0; level < LEVELS.length; level++) {
        await until(
          () =>
            objectsRow.children.length === LEVELS[level].count &&
            matchedCount === 0 &&
            !lockBoard,
          "objets du niveau " + (level + 1),
        );
        for (const object of [...objectsRow.children]) {
          await until(() => !lockBoard, "plateau libre");
          object.click();
          [...shadowsRow.children]
            .find((shadow) => shadow.dataset.emoji === object.dataset.emoji)
            .click();
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        for (let level = 0; level < LEVELS.length; level++) {
          await until(
            () =>
              objectsRow.children.length === LEVELS[level].count &&
              matchedCount === 0 &&
              !lockBoard,
            "objets du niveau " + (level + 1),
          );
          for (const object of [...objectsRow.children]) {
            await until(() => !lockBoard, "plateau libre");
            object.click();
            const shadows = [...shadowsRow.querySelectorAll(":not(.matched)")];
            const wrong = shadows.find(
              (shadow) => shadow.dataset.emoji !== object.dataset.emoji,
            );
            if (wrong) {
              wrong.click();
              await until(() => !lockBoard, "nouvel essai");
            }
            shadows
              .find((shadow) => shadow.dataset.emoji === object.dataset.emoji)
              .click();
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 25,
      levels: 5,
      win: true,
    },
  },

  // 5, 7, 10, 15 puis 20 bulles à éclater dans l'ordre, cinq niveaux, la
  // victoire. Joué autrement : la dernière bulle touchée avant chaque bonne ;
  // elle tremble sans éclater, et chaque bulle éclatée rapporte autant
  bulles: {
    successes: 57,
    levels: 5,
    play: async ({ until, result }) => {
      for (let level = 0; level < LEVELS.length; level++) {
        await until(
          () => bubbles.length === LEVELS[level].count && poppedTotal === 0,
          "bulles du niveau " + (level + 1),
        );
        for (let num = 1; num <= LEVELS[level].count; num++) {
          bubbles.find((bubble) => bubble.num === num).el.click();
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        for (let level = 0; level < LEVELS.length; level++) {
          const count = LEVELS[level].count;
          await until(
            () => bubbles.length === count && poppedTotal === 0,
            "bulles du niveau " + (level + 1),
          );
          const last = bubbles.find((bubble) => bubble.num === count).el;
          for (let num = 1; num <= count; num++) {
            if (num < count) last.click();
            bubbles.find((bubble) => bubble.num === num).el.click();
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 57,
      levels: 5,
      win: true,
    },
  },

  // Cinq mots : chaque bonne lettre, chaque mot, la victoire. Le nombre de
  // lettres différentes dépend des mots tirés. Joué autrement : toutes les
  // lettres absentes du premier mot (le bonhomme se dessine en entier, on ne
  // perd pas), puis deux de ses lettres, qui rapportent autant. Deux
  // seulement : chaque mot en a au moins trois, et ce que rapporte un mot
  // entier dépend du mot tiré
  pendu: {
    successes: [15, 60],
    levels: 5,
    play: async ({ until, result }) => {
      for (let word = 1; word <= WORDS_TO_WIN; word++) {
        await until(
          () => !roundOver && guessedLetters.size === 0,
          "mot " + word,
        );
        for (const letter of new Set(currentWord)) guessLetter(letter);
        const bilan = await result("message du mot");
        if (word < WORDS_TO_WIN) bilan.querySelector(".kit-next").click();
      }
    },
    poor: {
      play: async ({ until }) => {
        await until(
          () => !roundOver && guessedLetters.size === 0 && currentWord !== "",
          "premier mot",
        );
        const keys = [...keyboardEl.querySelectorAll(".key")];
        for (const key of keys) {
          if (!currentWord.includes(key.dataset.letter)) key.click();
        }
        for (const letter of [...new Set(currentWord)].slice(0, 2)) {
          keys.find((key) => key.dataset.letter === letter).click();
        }
        if (roundOver) throw new Error("mot trouvé avec deux lettres");
      },
      successes: 2,
    },
  },

  // Dix questions : chaque bonne réponse, deux paliers de cinq, la victoire
  "quiz-animaux": {
    successes: 10,
    levels: 2,
    play: async ({ until, result }) => {
      for (let question = 0; question < QUESTIONS_PER_GAME; question++) {
        await until(
          () =>
            currentQuestion === question &&
            !answered &&
            answersGrid.children.length > 0,
          "question " + (question + 1),
        );
        answersGrid.children[questions[question].correct].click();
      }
      await result("résultats");
    },
    // Une mauvaise image avant la bonne, à chaque question : on réessaie
    // jusqu'à trouver, et chaque réponse trouvée rapporte autant
    poor: {
      play: async ({ until, result }) => {
        for (let question = 0; question < QUESTIONS_PER_GAME; question++) {
          await until(
            () =>
              currentQuestion === question &&
              !answered &&
              answersGrid.children.length > 0,
            "question " + (question + 1),
          );
          answersGrid.children[
            (questions[question].correct + 1) % answersGrid.children.length
          ].click();
          answersGrid.children[questions[question].correct].click();
        }
        await result("résultats");
      },
      successes: 10,
      levels: 2,
      win: true,
    },
  },

  // Dix intrus trouvés, deux niveaux de cinq, la victoire. Trouvés après une
  // erreur, ils rapportent autant : on a le droit d'essayer
  intrus: {
    successes: 10,
    levels: 2,
    play: async ({ until, result }) => {
      for (let question = 0; question < TOTAL_QUESTIONS; question++) {
        await until(
          () =>
            currentQuestion === question &&
            !lockBoard &&
            emojiGrid.children.length > 0,
          "question " + (question + 1),
        );
        [...emojiGrid.querySelectorAll(".emoji-card")]
          .find(
            (card) => card.textContent.trim() === questions[question].intrus,
          )
          .click();
        // Le bilan du niveau, et son bouton « Niveau suivant »
        if ((question + 1) % QUESTIONS_PER_LEVEL === 0) {
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      }
    },
    poor: {
      play: async ({ until, result }) => {
        for (let question = 0; question < TOTAL_QUESTIONS; question++) {
          await until(
            () =>
              currentQuestion === question &&
              !lockBoard &&
              emojiGrid.children.length > 0,
            "question " + (question + 1),
          );
          const cards = [...emojiGrid.querySelectorAll(".emoji-card")];
          const right = cards.find(
            (card) => card.textContent.trim() === questions[question].intrus,
          );
          cards.find((card) => card !== right).click();
          await until(() => !lockBoard, "nouvel essai");
          right.click();
          if ((question + 1) % QUESTIONS_PER_LEVEL === 0) {
            (await result("bilan du niveau"))
              .querySelector(".kit-next")
              ?.click();
          }
        }
      },
      successes: 10,
      levels: 2,
      win: true,
    },
  },

  // 8, 10 puis 12 objets à trier, trois niveaux, la victoire. Le score affiché
  // est celui de l'application
  "tri-selectif": {
    successes: 30,
    levels: 3,
    play: async ({ until, result }) => {
      for (let level = 0; level < LEVELS.length; level++) {
        for (let index = 0; index < LEVELS[level].count; index++) {
          await until(
            () =>
              GameKit.level - 1 === level &&
              currentObjectIndex === index &&
              !lockBoard &&
              currentObjects.length === LEVELS[level].count,
            "objet " + (index + 1) + " du niveau " + (level + 1),
          );
          document
            .querySelector('.bin[data-bin="' + currentObjects[index].bin + '"]')
            .click();
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        await until(
          () => level === LEVELS.length - 1 || GameKit.level - 1 === level + 1,
          "niveau suivant",
        );
      }
    },
    // Le premier niveau en se trompant d'abord à chaque objet : on réessaie
    // jusqu'à trouver, et chaque objet trié rapporte autant
    poor: {
      play: async ({ until, result }) => {
        for (let index = 0; index < LEVELS[0].count; index++) {
          await until(
            () => currentObjectIndex === index && !lockBoard,
            "objet " + (index + 1),
          );
          [...document.querySelectorAll(".bin")]
            .find((bin) => bin.dataset.bin !== currentObjects[index].bin)
            .click();
          document
            .querySelector('.bin[data-bin="' + currentObjects[index].bin + '"]')
            .click();
        }
        await result("bilan du niveau");
      },
      successes: 8,
      levels: 1,
    },
  },

  // 10, 15 puis 20 bulles de la bonne couleur, trois niveaux, la victoire
  "attrape-couleurs": {
    successes: 45,
    levels: 3,
    play: async ({ until, wait, result }) => {
      for (let level = 0; level < LEVELS.length; level++) {
        await until(
          () => GameKit.level - 1 === level && gameRunning,
          "niveau " + (level + 1),
        );
        while (gameRunning && score < LEVELS[level].goal) {
          const bubble = bubbles.find(
            (candidate) => candidate.alive && candidate.color === targetColor,
          );
          if (bubble) onBubbleClick(bubble);
          else await wait(100);
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    // Vingt bulles de la mauvaise couleur : rien n'est gagné, rien n'est
    // perdu, le niveau attend toujours ses bulles (il n'a plus de limite de temps)
    poor: {
      play: async ({ until, wait }) => {
        await until(() => gameRunning, "début");
        let popped = 0;
        while (popped < 20) {
          const bubble = bubbles.find(
            (candidate) => candidate.alive && candidate.color !== targetColor,
          );
          if (bubble) {
            onBubbleClick(bubble);
            popped++;
          }
          await wait(100);
        }
        if (!gameRunning) throw new Error("niveau terminé sans réussite");
      },
    },
  },

  // Cinq mots : chaque lettre attrapée dans l'ordre, chaque mot, la victoire.
  // Le nombre de lettres dépend des mots tirés
  "attrape-mots": {
    successes: [15, 45],
    levels: 5,
    play: async ({ until, wait, result }) => {
      for (let word = 0; word < TOTAL_WORDS; word++) {
        await until(
          () => currentWordIndex === word && gameRunning,
          "mot " + (word + 1),
        );
        while (gameRunning && currentWordIndex === word) {
          const letter = fallingLetters.find(
            (candidate) =>
              candidate.alive &&
              candidate.letter === currentWord[nextLetterIndex],
          );
          if (letter) onLetterClick(letter);
          else await wait(100);
        }
        // Chaque mot a son bilan, et son bouton « Mot suivant »
        (await result("bilan du mot")).querySelector(".kit-next")?.click();
      }
    },
    // Trente lettres qui ne sont pas la bonne : rien n'est gagné, et la
    // partie continue (il n'y a plus de vies à perdre)
    poor: {
      play: async ({ until, wait }) => {
        await until(() => gameRunning, "début");
        let wrong = 0;
        while (wrong < 30) {
          const letter = fallingLetters.find(
            (candidate) =>
              candidate.alive &&
              candidate.letter !== currentWord[nextLetterIndex],
          );
          if (letter) {
            onLetterClick(letter);
            wrong++;
          }
          await wait(100);
        }
        if (!gameRunning) throw new Error("partie arrêtée sans réussite");
      },
    },
  },

  // Cinq mélodies par niveau, trois niveaux, la victoire. L'étoile du jeu
  // affiche les étoiles de l'application
  "piano-animaux": {
    successes: 15,
    levels: 3,
    play: async ({ until, result }) => {
      for (let level = 0; level < LEVELS.length; level++) {
        for (let melody = 0; melody < LEVELS[level].totalSequences; melody++) {
          await until(
            () =>
              GameKit.level - 1 === level &&
              currentSequenceIndex === melody &&
              isListening &&
              !isPlaying,
            "mélodie " + (melody + 1) + " du niveau " + (level + 1),
          );
          for (const note of [...currentSequence]) onKeyPress(note);
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        await until(
          () => level === LEVELS.length - 1 || GameKit.level - 1 === level + 1,
          "niveau suivant",
        );
      }
    },
    poor: {
      play: async ({ until }) => {
        for (let attempt = 0; attempt < 3; attempt++) {
          await until(() => isListening && !isPlaying, "tour du joueur");
          onKeyPress((currentSequence[0] + 1) % ANIMALS.length);
        }
      },
    },
  },

  // Dix séquences de plus en plus longues, un palier à cinq et à dix, la
  // victoire. L'étoile du jeu affiche les étoiles de l'application
  simon: {
    successes: 10,
    levels: 2,
    play: async ({ until, result }) => {
      for (let round = 1; round <= MAX_SEQUENCE; round++) {
        await until(
          () => isPlayerTurn && sequence.length === round,
          "tour " + round,
        );
        for (const color of [...sequence]) playerPress(color);
      }
      await result("résultat");
    },
    poor: {
      play: async ({ until, result }) => {
        await until(() => isPlayerTurn, "tour du joueur");
        playerPress(COLORS.find((color) => color !== sequence[0]));
        await result("résultat");
      },
    },
  },

  // Cinq manches gagnées contre l'ordinateur, chacune un niveau, la victoire
  // à la cinquième. Les nulles et les défaites ne rapportent rien
  morpion: {
    successes: 0,
    levels: 5,
    play: async ({ until, wait, result }) => {
      const LINES = [
        [0, 1, 2],
        [3, 4, 5],
        [6, 7, 8],
        [0, 3, 6],
        [1, 4, 7],
        [2, 5, 8],
        [0, 4, 8],
        [2, 4, 6],
      ];
      // La case qui termine une ligne de ce symbole, s'il y en a une
      const finish = (symbol) => {
        for (const line of LINES) {
          const cells = line.map((index) => board[index]);
          if (
            cells.filter((cell) => cell === symbol).length === 2 &&
            cells.includes(null)
          ) {
            return line[cells.indexOf(null)];
          }
        }
        return null;
      };
      while (playerScore < 5) {
        await until(
          () => gameActive || getComputedStyle(btnReplay).display !== "none",
          "tour du joueur ou manche finie",
        );
        if (!gameActive) {
          newRound();
          continue;
        }
        onCellClick(
          finish(PLAYER) ??
            finish(COMPUTER) ??
            [4, 0, 2, 6, 8, 1, 3, 5, 7].find((index) => board[index] === null),
        );
        await wait(50);
      }
      await result("bilan");
    },
    poor: {
      play: async ({ until, wait }) => {
        const LINES = [
          [0, 1, 2],
          [3, 4, 5],
          [6, 7, 8],
          [0, 3, 6],
          [1, 4, 7],
          [2, 5, 8],
          [0, 4, 8],
          [2, 4, 6],
        ];
        const wins = (index) =>
          LINES.some(
            (line) =>
              line.includes(index) &&
              line.every((cell) => cell === index || board[cell] === PLAYER),
          );
        for (let round = 0; round < 3; round++) {
          while (true) {
            await until(
              () =>
                gameActive || getComputedStyle(btnReplay).display !== "none",
              "tour du joueur ou manche finie",
            );
            if (!gameActive) break;
            const free = board
              .map((cell, index) => (cell === null ? index : -1))
              .filter((index) => index >= 0);
            // S'il ne reste que des cases gagnantes, la manche est abandonnée
            const safe = free.find((index) => !wins(index));
            if (safe === undefined) break;
            onCellClick(safe);
            await wait(50);
          }
          newRound();
        }
      },
    },
  },

  // Une vague : quinze étoiles, puis la manche se termine et une autre
  // commence. Le score affiché est celui de l'application
  "falling-cube": {
    successes: 15,
    levels: 0,
    score: "#score",
    play: async ({ wait }) => {
      for (let star = 0; star < STARS_PER_WAVE; star++) catchStar();
      await wait(200);
    },
    poor: {
      play: async ({ wait }) => {
        gameOver();
        await wait(200);
      },
    },
  },

  // Cinq labyrinthes : les diamants ramassés en chemin (1, 1, 2, 2 puis 3,
  // jamais derrière le château), chaque château atteint, la victoire. Joué
  // autrement : le magicien se cogne à chaque mur autour de lui avant chaque
  // pas ; un mur ne coûte rien, et la manche rapporte autant
  labyrinthe: {
    successes: 9,
    levels: 5,
    play: async ({ until, result }) => {
      // Plus court chemin d'une case à une autre, sans passer par la sortie
      const route = (from, to) => {
        const key = (cell) => cell[0] + "," + cell[1];
        const previous = new Map([[key(from), null]]);
        const queue = [from];
        while (queue.length > 0) {
          const [row, col] = queue.shift();
          if (row === to[0] && col === to[1]) break;
          for (const next of [
            [row - 1, col],
            [row + 1, col],
            [row, col - 1],
            [row, col + 1],
          ]) {
            const isExit = next[0] === goalRow && next[1] === goalCol;
            if (!canMove(row, col, next[0], next[1]) || previous.has(key(next)))
              continue;
            if (isExit && !(to[0] === goalRow && to[1] === goalCol)) continue;
            previous.set(key(next), [row, col]);
            queue.push(next);
          }
        }
        if (!previous.has(key(to))) return null;
        const steps = [];
        for (
          let cell = to;
          previous.get(key(cell));
          cell = previous.get(key(cell))
        )
          steps.unshift(cell);
        return steps;
      };
      for (let level = 0; level < LEVELS.length; level++) {
        await until(
          () =>
            GameKit.level - 1 === level &&
            maze.length === LEVELS[level].rows &&
            maze[0].length === LEVELS[level].cols &&
            visitedCells.size === 1 &&
            !finished,
          "labyrinthe " + (level + 1),
        );
        const targets = [
          ...gemCells.map((gem) => [gem.row, gem.col]),
          [goalRow, goalCol],
        ];
        for (const target of targets) {
          for (const [row, col] of route([playerRow, playerCol], target) ?? [])
            movePlayer(row, col);
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        const route = (from, to) => {
          const key = (cell) => cell[0] + "," + cell[1];
          const previous = new Map([[key(from), null]]);
          const queue = [from];
          while (queue.length > 0) {
            const [row, col] = queue.shift();
            if (row === to[0] && col === to[1]) break;
            for (const next of [
              [row - 1, col],
              [row + 1, col],
              [row, col - 1],
              [row, col + 1],
            ]) {
              const isExit = next[0] === goalRow && next[1] === goalCol;
              if (
                !canMove(row, col, next[0], next[1]) ||
                previous.has(key(next))
              )
                continue;
              if (isExit && !(to[0] === goalRow && to[1] === goalCol)) continue;
              previous.set(key(next), [row, col]);
              queue.push(next);
            }
          }
          if (!previous.has(key(to))) return null;
          const steps = [];
          for (
            let cell = to;
            previous.get(key(cell));
            cell = previous.get(key(cell))
          )
            steps.unshift(cell);
          return steps;
        };
        // Les flèches du clavier, vers chaque mur qui entoure le magicien
        const bump = () => {
          const ARROWS = {
            ArrowUp: [-1, 0],
            ArrowDown: [1, 0],
            ArrowLeft: [0, -1],
            ArrowRight: [0, 1],
          };
          for (const [key, [dr, dc]] of Object.entries(ARROWS)) {
            if (canMove(playerRow, playerCol, playerRow + dr, playerCol + dc))
              continue;
            document.dispatchEvent(new KeyboardEvent("keydown", { key }));
          }
        };
        for (let level = 0; level < LEVELS.length; level++) {
          await until(
            () =>
              GameKit.level - 1 === level &&
              maze.length === LEVELS[level].rows &&
              maze[0].length === LEVELS[level].cols &&
              visitedCells.size === 1 &&
              !finished,
            "labyrinthe " + (level + 1),
          );
          const targets = [
            ...gemCells.map((gem) => [gem.row, gem.col]),
            [goalRow, goalCol],
          ];
          for (const target of targets) {
            for (const [row, col] of route([playerRow, playerCol], target) ??
              []) {
              bump();
              movePlayer(row, col);
            }
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 9,
      levels: 5,
      win: true,
    },
  },

  // Trois puzzles : chaque pièce amenée à sa place (une fois par niveau),
  // chaque puzzle résolu, la victoire. Le nombre de pièces à placer dépend du
  // mélange. Le pilote refait le mélange en notant le chemin de la case vide,
  // puis le remonte. Joué autrement : trente pièces glissées au hasard dans le
  // trou, jamais à leur place, sans finir le puzzle : rien n'est gagné
  taquin: {
    successes: [20, 38],
    levels: 3,
    play: async ({ until, result }) => {
      let trail = [];
      // Un mélange neuf, que le pilote n'a pas encore remonté
      let shuffled = false;
      shuffleBoard = (moves) => {
        shuffled = true;
        trail = [[emptyRow, emptyCol]];
        for (let move = 0; move < moves; move++) {
          const around = [
            [emptyRow - 1, emptyCol],
            [emptyRow + 1, emptyCol],
            [emptyRow, emptyCol - 1],
            [emptyRow, emptyCol + 1],
          ].filter(
            ([row, col]) =>
              row >= 0 && row < gridSize && col >= 0 && col < gridSize,
          );
          const [row, col] = around[Math.floor(Math.random() * around.length)];
          board[emptyRow][emptyCol] = board[row][col];
          board[row][col] = 0;
          emptyRow = row;
          emptyCol = col;
          trail.push([row, col]);
        }
      };
      for (let level = 0; level < LEVELS.length; level++) {
        if (level === 0) loadLevel(0);
        await until(
          () =>
            GameKit.level - 1 === level &&
            gridSize === LEVELS[level].size &&
            shuffled,
          "puzzle " + (level + 1),
        );
        shuffled = false;
        for (const [row, col] of trail.slice(0, -1).reverse()) {
          await until(() => !isAnimating, "pièce posée");
          // Le mélange a pu repasser par la solution : on s'y arrête
          if (isSolved()) break;
          onTileClick(board[row][col]);
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until }) => {
        await until(
          () =>
            gridSize === LEVELS[0].size &&
            Object.keys(tiles).length === gridSize * gridSize - 1,
          "premier puzzle",
        );
        for (let move = 0; move < 30; move++) {
          await until(() => !isAnimating, "pièce posée");
          // Les pièces qui touchent le trou, sauf celle dont c'est la place
          const around = [
            [emptyRow - 1, emptyCol],
            [emptyRow + 1, emptyCol],
            [emptyRow, emptyCol - 1],
            [emptyRow, emptyCol + 1],
          ]
            .filter(
              ([row, col]) =>
                row >= 0 && row < gridSize && col >= 0 && col < gridSize,
            )
            .map(([row, col]) => board[row][col])
            .filter((num) => {
              const place = getCorrectPos(num);
              return place.r !== emptyRow || place.c !== emptyCol;
            });
          tiles[around[Math.floor(Math.random() * around.length)]].click();
        }
        await until(() => !isAnimating, "dernière pièce posée");
      },
    },
  },

  // 25 fruits : chaque fruit, un palier tous les cinq, puis la manche se
  // termine et une autre commence. L'étoile du jeu affiche les étoiles de
  // l'application. Le pilote dirige le serpent avant chaque pas, par le plus
  // court chemin vers le fruit qui évite son corps.
  serpent: {
    successes: 25,
    levels: 5,
    play: async ({ until }) => {
      const MOVES = [
        { x: 1, y: 0 },
        { x: -1, y: 0 },
        { x: 0, y: 1 },
        { x: 0, y: -1 },
      ];
      const steer = () => {
        const head = snake[0];
        const body = new Set(snake.map((part) => part.x + "," + part.y));
        const free = (x, y) =>
          x >= 0 && x < cols && y >= 0 && y < rows && !body.has(x + "," + y);
        const seen = new Set([head.x + "," + head.y]);
        const queue = [];
        for (const move of MOVES) {
          if (move.x === -direction.x && move.y === -direction.y) continue;
          const x = head.x + move.x;
          const y = head.y + move.y;
          if (!free(x, y)) continue;
          seen.add(x + "," + y);
          queue.push({ x, y, first: move });
        }
        let chosen = queue[0]?.first;
        while (queue.length > 0) {
          const cell = queue.shift();
          if (cell.x === fruit.x && cell.y === fruit.y) {
            chosen = cell.first;
            break;
          }
          for (const move of MOVES) {
            const x = cell.x + move.x;
            const y = cell.y + move.y;
            if (!free(x, y) || seen.has(x + "," + y)) continue;
            seen.add(x + "," + y);
            queue.push({ x, y, first: cell.first });
          }
        }
        if (chosen) nextDirection = chosen;
      };
      const step = tick;
      tick = () => {
        steer();
        step();
      };
      initGame();
      waitingForPlayer = false;
      await until(
        () => fruitsEaten >= 25 || !gameRunning,
        "25 fruits mangés",
        600000,
      );
      clearInterval(gameLoop);
      gameOver();
    },
    poor: {
      play: async ({ until }) => {
        // Droit dans le mur, sans croiser le fruit
        if (fruit.y === snake[0].y) nextDirection = { x: 0, y: 1 };
        waitingForPlayer = false;
        await until(() => !gameRunning, "fin de partie", 600000);
      },
    },
  },

  // Trois niveaux de dix calculs (compter, ajouter, enlever, jusqu'à 10) :
  // chaque bonne réponse, chaque niveau, la victoire. Le pilote compte les
  // objets dessinés qui restent, comme un joueur. Le jeu affiche les étoiles
  // de l'application
  "calcul-mental": {
    successes: 30,
    levels: 3,
    play: async ({ until, result }) => {
      const solve = () => things.querySelectorAll(".thing:not(.gone)").length;
      for (let level = 1; level <= TOTAL_LEVELS; level++) {
        for (let question = 0; question < QUESTIONS_PER_LEVEL; question++) {
          await until(
            () =>
              progress.textContent === question + " / " + QUESTIONS_PER_LEVEL &&
              answersGrid.querySelectorAll(".answerBtn:not(:disabled)").length >
                0,
            "question " + (question + 1) + " du niveau " + level,
          );
          [...answersGrid.querySelectorAll(".answerBtn")]
            .find((button) => Number(button.textContent) === solve())
            .click();
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    // Le premier niveau en essayant d'abord les mauvais nombres : on réessaie
    // jusqu'à trouver, et chaque bonne réponse rapporte autant
    poor: {
      play: async ({ until, result }) => {
        const solve = () => things.querySelectorAll(".thing:not(.gone)").length;
        for (let question = 0; question < QUESTIONS_PER_LEVEL; question++) {
          await until(
            () =>
              progress.textContent === question + " / " + QUESTIONS_PER_LEVEL &&
              answersGrid.querySelectorAll(".answerBtn:not(:disabled)").length >
                0,
            "question " + (question + 1),
          );
          const buttons = [...answersGrid.querySelectorAll(".answerBtn")];
          for (const button of buttons) {
            if (Number(button.textContent) !== solve()) button.click();
          }
          buttons
            .find((button) => Number(button.textContent) === solve())
            .click();
        }
        await result("bilan du niveau");
      },
      successes: 10,
      levels: 1,
    },
  },

  // Trois niveaux de huit suites : chaque bonne réponse, chaque niveau, la
  // victoire. Le jeu affiche les étoiles de l'application
  "suite-logique": {
    successes: 24,
    levels: 3,
    play: async ({ until, result }) => {
      for (let level = 1; level <= LEVEL_COUNT; level++) {
        await until(
          () =>
            GameKit.level === level &&
            currentQuestionIndex === 0 &&
            !isAnswering,
          "niveau " + level,
        );
        const count = questions.length;
        for (let question = 0; question < count; question++) {
          await until(
            () => currentQuestionIndex === question && !isAnswering,
            "suite " + (question + 1),
          );
          [...document.querySelectorAll(".choice-btn")]
            .find(
              (button) => button.dataset.value === questions[question].answer,
            )
            .click();
        }
        (await result("bilan du niveau " + level))
          .querySelector(".kit-next")
          ?.click();
      }
    },
    // Le premier niveau en essayant d'abord les mauvais choix : on réessaie
    // jusqu'à trouver, et chaque suite trouvée rapporte autant
    poor: {
      play: async ({ until, result }) => {
        await until(() => currentQuestionIndex === 0 && !isAnswering, "début");
        const count = questions.length;
        for (let question = 0; question < count; question++) {
          await until(
            () => currentQuestionIndex === question && !isAnswering,
            "suite " + (question + 1),
          );
          const buttons = [...document.querySelectorAll(".choice-btn")];
          const answer = questions[question].answer;
          for (const button of buttons) {
            if (button.dataset.value !== answer) button.click();
          }
          buttons.find((button) => button.dataset.value === answer).click();
        }
        await result("fin du niveau");
      },
      successes: 8,
      levels: 1,
    },
  },

  // 18 mots à reconstituer en trois niveaux : chacune de leurs 110 lettres,
  // chaque niveau, la victoire. Le jeu affiche les étoiles de l'application.
  // Les mots s'enchaînent seuls, le bilan vient à la fin du niveau. Joué
  // autrement : une mauvaise lettre avant chaque bonne, au premier niveau, ce
  // qui ne change rien aux étoiles
  "mots-melanges": {
    successes: 110,
    levels: 3,
    play: async ({ until, result }) => {
      const total = LEVELS.reduce((sum, level) => sum + level.words.length, 0);
      for (let word = 0; word < total; word++) {
        await until(
          () =>
            wordsCompleted === word &&
            answerPosition === 0 &&
            document.querySelectorAll(".letterBubble:not(.used)").length ===
              currentWord.length,
          "mot " + (word + 1),
        );
        for (const letter of currentWord) {
          [...document.querySelectorAll(".letterBubble:not(.used)")]
            .find((bubble) => bubble.dataset.letter === letter)
            .click();
        }
        if (currentWordIndex === LEVELS[GameKit.level - 1].words.length)
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        for (let word = 0; word < LEVELS[0].words.length; word++) {
          await until(
            () =>
              wordsCompleted === word &&
              answerPosition === 0 &&
              document.querySelectorAll(".letterBubble:not(.used)").length ===
                currentWord.length,
            "mot " + (word + 1),
          );
          for (const letter of currentWord) {
            const free = [
              ...document.querySelectorAll(".letterBubble:not(.used)"),
            ];
            free.find((bubble) => bubble.dataset.letter !== letter)?.click();
            free.find((bubble) => bubble.dataset.letter === letter).click();
          }
        }
        await result("bilan du niveau");
      },
      successes: 27,
      levels: 1,
    },
  },

  // Six dessins de 5 à 10 points : chaque point relié dans l'ordre, chaque
  // dessin révélé, la victoire. Le jeu affiche les étoiles de l'application.
  // Joué autrement : un mauvais numéro avant chaque bon, ce qui ne change rien
  // aux étoiles
  "dessin-points": {
    successes: 48,
    levels: 6,
    play: async ({ until, result }) => {
      for (let drawing = 0; drawing < DRAWINGS.length; drawing++) {
        const count = DRAWINGS[drawing].points.length;
        await until(
          () =>
            GameKit.level - 1 === drawing &&
            nextPointIndex === 0 &&
            dotElements.length === count,
          "dessin " + (drawing + 1),
        );
        for (let point = 0; point < count; point++) dotElements[point].click();
        (await result("dessin révélé")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        const count = DRAWINGS[0].points.length;
        await until(
          () => nextPointIndex === 0 && dotElements.length === count,
          "premier dessin",
        );
        for (let point = 0; point < count; point++) {
          if (point < count - 1) dotElements[count - 1].click();
          dotElements[point].click();
        }
        await result("dessin révélé");
      },
      // Le premier dessin a cinq points
      successes: 5,
      levels: 1,
    },
  },

  // Cinq mots : chaque lettre trouvée, chaque mot, puis la manche se termine
  // et une autre commence. Le nombre de lettres dépend des mots tirés. Joué
  // autrement : le panier, le koala et la biquette touchés, puis deux lettres
  // (ou chiffres) hors du mot attrapées sur le tapis, et le panier touché qui
  // les fait s'envoler : rien n'est gagné
  "koala-biquette": {
    successes: [10, 40],
    levels: 5,
    play: async ({ until }) => {
      for (let word = 1; word <= WORDS_PER_RUN; word++) {
        await until(
          () => !wonGame && currentTargetWord.length > 0,
          "mot " + word,
          600000,
        );
        for (const letter of currentTargetWord) updateFoundLetters(letter);
        celebrateWin();
      }
    },
    poor: {
      play: async ({ until, wait }) => {
        // Un doigt posé sur le dessin, à ses coordonnées (800 x 600)
        const tap = (x, y) => {
          const rect = canvas.getBoundingClientRect();
          const scale = rect.width / canvas.offsetWidth || 1;
          canvas.dispatchEvent(
            new PointerEvent("pointerdown", {
              clientX:
                rect.left +
                scale *
                  (canvas.clientLeft + (x * canvas.clientWidth) / canvas.width),
              clientY:
                rect.top +
                scale *
                  (canvas.clientTop +
                    (y * canvas.clientHeight) / canvas.height),
              pointerId: 1,
              pointerType: "touch",
              bubbles: true,
            }),
          );
        };
        const near = (x, y, distance) =>
          lettersAndNumbers.some(
            (item) => Math.hypot(item.x - x, item.y - y) < distance,
          );
        // Toucher un personnage sans attraper une lettre qui passe
        const touch = async (thing) => {
          await until(() => !near(thing.x, thing.y, 40), "rien autour");
          tap(thing.x, thing.y);
        };
        await until(
          () => !wonGame && currentTargetWord.length > 0,
          "premier mot",
        );
        await touch(basket);
        await touch(koala);
        await touch(goat);
        const word = currentTargetWord.replace("É", "E");
        for (let caught = 0; caught < 2; caught++) {
          // Quatre sur cinq sont des lettres du mot : il faut attendre, puis
          // toucher celle-là seule (le doigt attrape à 30 de distance)
          let item;
          await until(
            () => {
              item = lettersAndNumbers.find(
                (candidate) =>
                  candidate.onConveyor &&
                  candidate.x > 30 &&
                  candidate.x < 650 &&
                  !word.includes(candidate.char) &&
                  !lettersAndNumbers.some(
                    (other) =>
                      other !== candidate &&
                      Math.hypot(other.x - candidate.x, other.y - candidate.y) <
                        30,
                  ),
              );
              return item;
            },
            "une lettre hors du mot sur le tapis",
            600000,
          );
          tap(item.x, item.y);
          await until(
            () => !lettersAndNumbers.includes(item),
            "lettre dans le panier",
            600000,
          );
        }
        if (basket.items.length !== 2) throw new Error("panier pas rempli");
        await touch(basket);
        await wait(500);
      },
    },
  },

  // Trois parades (6, 6 puis 8 portes) : chaque porte franchie, chaque parade,
  // puis la manche se termine et une autre commence. Le pilote déplace le
  // pointeur de porte en porte, aux positions où le jeu les dessine. Joué
  // autrement : le pointeur se promène le long des bords, loin des portes,
  // sans jamais s'arrêter dans l'une d'elles : rien n'est gagné
  "trackpad-carnival": {
    successes: 20,
    levels: 3,
    play: async ({ until }) => {
      const PARADES = [
        [
          [0.14, 0.38],
          [0.86, 0.38],
          [0.82, 0.76],
          [0.16, 0.76],
          [0.5, 0.57],
          [0.33, 0.48],
        ],
        [
          [0.14, 0.55],
          [0.3, 0.4],
          [0.46, 0.68],
          [0.62, 0.42],
          [0.78, 0.65],
          [0.88, 0.5],
        ],
        [
          [0.5, 0.38],
          [0.66, 0.42],
          [0.74, 0.54],
          [0.68, 0.66],
          [0.52, 0.75],
          [0.35, 0.67],
          [0.28, 0.54],
          [0.34, 0.44],
        ],
      ];
      const moveTo = ([x, y]) =>
        window.dispatchEvent(
          new PointerEvent("pointermove", {
            clientX: x * innerWidth,
            clientY: y * innerHeight,
            pointerType: "mouse",
          }),
        );
      for (let parade = 1; parade <= PARADES.length; parade++) {
        const gates = PARADES[parade - 1];
        for (let gate = 1; gate <= gates.length; gate++) {
          await until(
            () =>
              roundValue.textContent === String(parade) &&
              stepValue.textContent.startsWith(gate + " /"),
            "porte " + gate + " de la parade " + parade,
            600000,
          );
          // Le pointeur reste dans la porte jusqu'à ce qu'elle soit franchie
          await until(
            () => {
              moveTo(gates[gate - 1]);
              return gate === gates.length
                ? stickerValue.textContent === String(parade)
                : stepValue.textContent.startsWith(gate + 1 + " /");
            },
            "porte " + gate + " franchie",
            600000,
          );
        }
      }
      // Le pointeur quitte le jeu : resté là, il franchirait la première
      // porte de la parade suivante
      moveTo([0.99, 0.02]);
    },
    poor: {
      play: async ({ until, wait }) => {
        const moveTo = ([x, y]) =>
          window.dispatchEvent(
            new PointerEvent("pointermove", {
              clientX: x * innerWidth,
              clientY: y * innerHeight,
              pointerType: "mouse",
            }),
          );
        // Le long du haut, puis du bord droit : la première porte est à
        // gauche, au tiers de la hauteur
        const path = [
          [0.5, 0.05],
          [0.95, 0.05],
          [0.97, 0.5],
          [0.97, 0.95],
          [0.97, 0.5],
          [0.95, 0.05],
          [0.5, 0.05],
          [0.3, 0.05],
        ];
        for (let lap = 0; lap < 3; lap++) {
          for (const point of path) {
            moveTo(point);
            await wait(300);
          }
        }
        await until(
          () =>
            roundValue.textContent === "1" &&
            stepValue.textContent.startsWith("1 /"),
          "toujours devant la première porte",
        );
      },
    },
  },

  // Quatre collections comptées par niveau, cinq niveaux, la victoire. Trouvé
  // après un mauvais nombre, le compte rapporte autant : on a le droit d'essayer
  compter: {
    successes: 20,
    levels: 5,
    play: async ({ until, result }) => {
      for (let level = 1; level <= LEVELS.length; level++) {
        for (let question = 0; question < QUESTIONS_PER_LEVEL; question++) {
          await until(
            () =>
              GameKit.level === level &&
              questionIndex === question &&
              !lockBoard &&
              choicesRow.children.length === 3,
            "question " + (question + 1) + " du niveau " + level,
          );
          // On touche chaque animal pour le compter, puis le bon nombre
          for (const thing of meadow.querySelectorAll(".thing")) {
            thing.dispatchEvent(
              new PointerEvent("pointerdown", { bubbles: true }),
            );
          }
          choicesRow.querySelector('[data-value="' + answer + '"]').click();
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        for (let level = 1; level <= LEVELS.length; level++) {
          for (let question = 0; question < QUESTIONS_PER_LEVEL; question++) {
            await until(
              () =>
                GameKit.level === level &&
                questionIndex === question &&
                !lockBoard &&
                choicesRow.children.length === 3,
              "question " + (question + 1) + " du niveau " + level,
            );
            // Les deux mauvais nombres d'abord, puis le bon
            const buttons = [...choicesRow.children];
            for (const button of buttons) {
              if (Number(button.dataset.value) !== answer) button.click();
            }
            buttons
              .find((button) => Number(button.dataset.value) === answer)
              .click();
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 20,
      levels: 5,
      win: true,
    },
  },

  // 3, 4, 5, 6 puis 6 formes rangées, cinq niveaux, la victoire. Rangées après
  // une erreur, elles rapportent autant : on a le droit d'essayer
  "boite-formes": {
    successes: 24,
    levels: 5,
    play: async ({ until, result }) => {
      // Un vrai geste : le doigt prend l'objet et le lâche sur la cible
      const drag = (from, to) => {
        const at = (el) => {
          const rect = el.getBoundingClientRect();
          return {
            clientX: rect.left + rect.width / 2,
            clientY: rect.top + rect.height / 2,
            pointerId: 1,
            pointerType: "touch",
            isPrimary: true,
            bubbles: true,
          };
        };
        from.dispatchEvent(new PointerEvent("pointerdown", at(from)));
        to.dispatchEvent(new PointerEvent("pointermove", at(to)));
        to.dispatchEvent(new PointerEvent("pointerup", at(to)));
      };
      for (let level = 1; level <= LEVELS.length; level++) {
        await until(
          () =>
            GameKit.level === level &&
            tray.querySelectorAll(".piece").length ===
              LEVELS[level - 1].count &&
            placedCount === 0 &&
            !busy,
          "formes du niveau " + level,
        );
        for (const piece of [...tray.querySelectorAll(".piece")]) {
          await until(() => !busy, "forme rangée");
          drag(
            piece,
            box.querySelector(
              '.hole[data-shape="' + piece.dataset.shape + '"]',
            ),
          );
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        for (let level = 1; level <= LEVELS.length; level++) {
          await until(
            () =>
              GameKit.level === level &&
              tray.querySelectorAll(".piece").length ===
                LEVELS[level - 1].count &&
              placedCount === 0 &&
              !busy,
            "formes du niveau " + level,
          );
          for (const piece of [...tray.querySelectorAll(".piece")]) {
            const wrong = box.querySelector(
              '.hole:not(.filled):not([data-shape="' +
                piece.dataset.shape +
                '"])',
            );
            if (wrong) {
              await until(() => !busy, "essai");
              placePiece(piece, wrong);
            }
            await until(() => !busy, "nouvel essai");
            placePiece(
              piece,
              box.querySelector(
                '.hole[data-shape="' + piece.dataset.shape + '"]',
              ),
            );
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 24,
      levels: 5,
      win: true,
    },
  },

  // 2, 3, 4 puis 5 animaux nourris, quatre niveaux, la victoire. Nourris après
  // une erreur, ils rapportent autant : on a le droit d'essayer
  nourrir: {
    successes: 14,
    levels: 4,
    play: async ({ until, result }) => {
      // Un vrai geste : le doigt prend l'objet et le lâche sur la cible
      const drag = (from, to) => {
        const at = (el) => {
          const rect = el.getBoundingClientRect();
          return {
            clientX: rect.left + rect.width / 2,
            clientY: rect.top + rect.height / 2,
            pointerId: 1,
            pointerType: "touch",
            isPrimary: true,
            bubbles: true,
          };
        };
        from.dispatchEvent(new PointerEvent("pointerdown", at(from)));
        to.dispatchEvent(new PointerEvent("pointermove", at(to)));
        to.dispatchEvent(new PointerEvent("pointerup", at(to)));
      };
      for (let level = 1; level <= LEVELS.length; level++) {
        await until(
          () =>
            GameKit.level === level &&
            animalsRow.children.length === LEVELS[level - 1].count &&
            fedCount === 0 &&
            !busy,
          "animaux du niveau " + level,
        );
        for (const animal of [...animalsRow.children]) {
          await until(() => !busy, "animal servi");
          drag(
            basket.querySelector(
              '.food[data-food="' + animal.dataset.food + '"]',
            ),
            animal.querySelector(".critter"),
          );
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        for (let level = 1; level <= LEVELS.length; level++) {
          await until(
            () =>
              GameKit.level === level &&
              animalsRow.children.length === LEVELS[level - 1].count &&
              fedCount === 0 &&
              !busy,
            "animaux du niveau " + level,
          );
          for (const animal of [...animalsRow.children]) {
            const wrong = basket.querySelector(
              '.food:not(.gone):not([data-food="' + animal.dataset.food + '"])',
            );
            if (wrong) {
              await until(() => !busy, "essai");
              feed(wrong, animal);
            }
            await until(() => !busy, "nouvel essai");
            feed(
              basket.querySelector(
                '.food[data-food="' + animal.dataset.food + '"]',
              ),
              animal,
            );
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 14,
      levels: 4,
      win: true,
    },
  },

  // 3, 4, 5, 5 puis 6 cibles trouvées, cinq niveaux, la victoire. Trouvée
  // après des distracteurs touchés, la cible rapporte autant : on a le droit
  // d'essayer
  "cherche-trouve": {
    successes: 23,
    levels: 5,
    play: async ({ until, result }) => {
      for (let level = 1; level <= LEVELS.length; level++) {
        await until(
          () =>
            GameKit.level === level &&
            playing &&
            found === 0 &&
            scene.querySelectorAll(".target").length ===
              LEVELS[level - 1].count,
          "scène du niveau " + level,
        );
        for (const target of [...scene.querySelectorAll(".target")]) {
          await until(() => playing, "scène ouverte");
          target.click();
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        for (let level = 1; level <= LEVELS.length; level++) {
          await until(
            () =>
              GameKit.level === level &&
              playing &&
              found === 0 &&
              scene.querySelectorAll(".target").length ===
                LEVELS[level - 1].count,
            "scène du niveau " + level,
          );
          const others = [...scene.querySelectorAll(".thing:not(.target)")];
          for (const target of [...scene.querySelectorAll(".target")]) {
            others[0].click();
            others[1].click();
            target.click();
            target.click();
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 23,
      levels: 5,
      win: true,
    },
  },

  // 3, 3, 3 puis 4, 4, 4 images posées à leur place, six niveaux, la
  // victoire. Posée d'abord dans une mauvaise case, l'image rapporte autant
  // une fois à sa place : on a le droit d'essayer
  histoires: {
    successes: 21,
    levels: 6,
    play: async ({ until, result }) => {
      // Un vrai geste : le doigt prend l'objet et le lâche sur la cible
      const drag = (from, to) => {
        const at = (el) => {
          const rect = el.getBoundingClientRect();
          return {
            clientX: rect.left + rect.width / 2,
            clientY: rect.top + rect.height / 2,
            pointerId: 1,
            pointerType: "touch",
            isPrimary: true,
            bubbles: true,
          };
        };
        from.dispatchEvent(new PointerEvent("pointerdown", at(from)));
        to.dispatchEvent(new PointerEvent("pointermove", at(to)));
        to.dispatchEvent(new PointerEvent("pointerup", at(to)));
      };
      for (let level = 1; level <= LEVEL_COUNT; level++) {
        await until(
          () =>
            GameKit.level === level &&
            playing &&
            placed === 0 &&
            tray.querySelectorAll(".card").length === story.length,
          "histoire du niveau " + level,
        );
        const cards = [...tray.querySelectorAll(".card")];
        for (const slot of slots()) {
          drag(
            cards.find((card) => card.dataset.step === slot.dataset.step),
            slot,
          );
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        for (let level = 1; level <= LEVEL_COUNT; level++) {
          await until(
            () =>
              GameKit.level === level &&
              playing &&
              placed === 0 &&
              tray.querySelectorAll(".card").length === story.length,
            "histoire du niveau " + level,
          );
          const cards = [...tray.querySelectorAll(".card")];
          const all = slots();
          for (const slot of all) {
            const card = cards.find(
              (c) => c.dataset.step === slot.dataset.step,
            );
            const wrong = all.find(
              (other) => other !== slot && !other.classList.contains("filled"),
            );
            if (wrong) tryPlace(card, wrong);
            tryPlace(card, slot);
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 21,
      levels: 6,
      win: true,
    },
  },

  // 3, 3, 4, 4 puis 5 objets rangés, cinq niveaux, la victoire. Posé après une
  // mauvaise place, l'objet rapporte autant : on a le droit d'essayer
  "petit-grand": {
    successes: 19,
    levels: 5,
    play: async ({ until, result }) => {
      // Un vrai geste : le doigt prend l'objet et le lâche sur la cible
      const drag = (from, to) => {
        const at = (el) => {
          const rect = el.getBoundingClientRect();
          return {
            clientX: rect.left + rect.width / 2,
            clientY: rect.top + rect.height / 2,
            pointerId: 1,
            pointerType: "touch",
            isPrimary: true,
            bubbles: true,
          };
        };
        from.dispatchEvent(new PointerEvent("pointerdown", at(from)));
        to.dispatchEvent(new PointerEvent("pointermove", at(to)));
        to.dispatchEvent(new PointerEvent("pointerup", at(to)));
      };
      for (let level = 1; level <= LEVELS.length; level++) {
        await until(
          () =>
            GameKit.level === level &&
            !lockBoard &&
            items.length === LEVELS[level - 1] &&
            placedCount === 0,
          "objets du niveau " + level,
        );
        for (const item of items) {
          await until(() => !lockBoard, "étagère libre");
          drag(item.el, slots[item.rank].el);
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        for (let level = 1; level <= LEVELS.length; level++) {
          await until(
            () =>
              GameKit.level === level &&
              !lockBoard &&
              items.length === LEVELS[level - 1] &&
              placedCount === 0,
            "objets du niveau " + level,
          );
          // Chaque objet essaie d'abord une mauvaise place libre, puis la sienne
          for (const item of items) {
            const wrong = slots.find(
              (slot) => !slot.filled && slot.rank !== item.rank,
            );
            if (wrong) tryPlace(item, wrong);
            tryPlace(item, slots[item.rank]);
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 19,
      levels: 5,
      win: true,
    },
  },

  // Trois pizzas servies par niveau, quatre niveaux, la victoire. Servie après
  // une pizza ratée et corrigée, elle rapporte autant : on a le droit d'essayer
  pizzeria: {
    successes: 12,
    levels: 4,
    play: async ({ until, result }) => {
      for (let level = 1; level <= STAGES.length; level++) {
        for (let pizza = 0; pizza < PIZZAS_PER_LEVEL; pizza++) {
          await until(
            () =>
              GameKit.level === level &&
              servedCount === pizza &&
              !busy &&
              order.length > 0 &&
              placed.every((item) => item === null),
            "pizza " + (pizza + 1) + " du niveau " + level,
          );
          // Chaque ingrédient demandé, autant de fois qu'il le faut, puis la cloche
          for (const item of order) {
            const bin = [...binsEl.children].find(
              (candidate) => candidate.dataset.emoji === item.emoji,
            );
            for (let i = 0; i < item.want; i++) bin.click();
          }
          bellEl.click();
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        for (let level = 1; level <= STAGES.length; level++) {
          for (let pizza = 0; pizza < PIZZAS_PER_LEVEL; pizza++) {
            await until(
              () =>
                GameKit.level === level &&
                servedCount === pizza &&
                !busy &&
                order.length > 0 &&
                placed.every((item) => item === null),
              "pizza " + (pizza + 1) + " du niveau " + level,
            );
            // Servie vide, puis avec un ingrédient que personne n'a demandé
            bellEl.click();
            const wrong = [...binsEl.children].find(
              (bin) => !order.some((item) => item.emoji === bin.dataset.emoji),
            );
            wrong.click();
            bellEl.click();
            // On l'enlève, et on fait la bonne pizza
            pizzaEl.querySelector(".topping").click();
            for (const item of order) {
              const bin = [...binsEl.children].find(
                (candidate) => candidate.dataset.emoji === item.emoji,
              );
              for (let i = 0; i < item.want; i++) bin.click();
            }
            bellEl.click();
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 12,
      levels: 4,
      win: true,
    },
  },

  // 4, 5, 6 puis 8 taches sur deux animaux par niveau, un rinçage par animal aux
  // niveaux 3 et 4, quatre niveaux, la victoire. Des tapes dans l'eau, à côté
  // de l'animal, ne coûtent rien : tâtonner rapporte autant
  bain: {
    successes: 50,
    levels: 4,
    play: async ({ until, result }) => {
      // Une tape au milieu d'une tache, comme un doigt
      const tap = (el) => {
        const rect = el.getBoundingClientRect();
        const options = {
          clientX: rect.left + rect.width / 2,
          clientY: rect.top + rect.height / 2,
          pointerId: 1,
          pointerType: "touch",
          bubbles: true,
        };
        scene.dispatchEvent(new PointerEvent("pointerdown", options));
        scene.dispatchEvent(new PointerEvent("pointerup", options));
      };
      for (let level = 1; level <= LEVELS.length; level++) {
        for (let animal = 0; animal < ANIMALS_PER_LEVEL; animal++) {
          await until(
            () =>
              GameKit.level === level &&
              animalIndex === animal &&
              phase === "wash" &&
              !busy &&
              spots.length === LEVELS[level - 1].spots,
            "animal " + (animal + 1) + " du niveau " + level,
          );
          for (const spot of [...spots]) while (!spot.clean) tap(spot.el);
          if (LEVELS[level - 1].rinse) {
            await until(() => phase === "rinse", "rinçage");
            for (const foam of [...foams]) while (!foam.clean) tap(foam.el);
          }
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        const tapAt = (x, y) => {
          const options = {
            clientX: x,
            clientY: y,
            pointerId: 1,
            pointerType: "touch",
            bubbles: true,
          };
          scene.dispatchEvent(new PointerEvent("pointerdown", options));
          scene.dispatchEvent(new PointerEvent("pointerup", options));
        };
        const tap = (el) => {
          const rect = el.getBoundingClientRect();
          tapAt(rect.left + rect.width / 2, rect.top + rect.height / 2);
        };
        for (let level = 1; level <= LEVELS.length; level++) {
          for (let animal = 0; animal < ANIMALS_PER_LEVEL; animal++) {
            await until(
              () =>
                GameKit.level === level &&
                animalIndex === animal &&
                phase === "wash" &&
                !busy &&
                spots.length === LEVELS[level - 1].spots,
              "animal " + (animal + 1) + " du niveau " + level,
            );
            for (let i = 0; i < 5; i++)
              tapAt(innerWidth * 0.05, innerHeight * 0.9);
            for (const spot of [...spots]) while (!spot.clean) tap(spot.el);
            if (LEVELS[level - 1].rinse) {
              await until(() => phase === "rinse", "rinçage");
              for (const foam of [...foams]) while (!foam.clean) tap(foam.el);
            }
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 50,
      levels: 4,
      win: true,
    },
  },

  // Deux habits par manche, trois manches par niveau, trois niveaux, la
  // victoire. Trouvé après un objet qui ne va pas, l'habit rapporte autant
  habille: {
    successes: 18,
    levels: 3,
    play: async ({ until, result }) => {
      for (let level = 1; level <= STAGES.length; level++) {
        for (let round = 0; round < ROUNDS_PER_LEVEL; round++) {
          await until(
            () =>
              GameKit.level === level &&
              roundIndex === round &&
              !busy &&
              filled === 0 &&
              wardrobeEl.children.length > 0,
            "manche " + (round + 1) + " du niveau " + level,
          );
          // Les deux premiers objets qui vont bien avec le temps qu'il fait
          [...wardrobeEl.children]
            .filter((item) => weather.good.includes(item.dataset.emoji))
            .slice(0, NEEDED)
            .forEach((item) => item.click());
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        for (let level = 1; level <= STAGES.length; level++) {
          for (let round = 0; round < ROUNDS_PER_LEVEL; round++) {
            await until(
              () =>
                GameKit.level === level &&
                roundIndex === round &&
                !busy &&
                filled === 0 &&
                wardrobeEl.children.length > 0,
              "manche " + (round + 1) + " du niveau " + level,
            );
            const items = [...wardrobeEl.children];
            // D'abord tout ce qui ne va pas, puis les bons habits
            items
              .filter((item) => !weather.good.includes(item.dataset.emoji))
              .forEach((item) => item.click());
            items
              .filter((item) => weather.good.includes(item.dataset.emoji))
              .slice(0, NEEDED)
              .forEach((item) => item.click());
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 18,
      levels: 3,
      win: true,
    },
  },

  // 3, 4, 10, 6, 7, 8, 8, 8, 11, 12, 15, 13, 13, 15, 11, 13, 14, 10, 12, 10, 10,
  // 7, 15, 17, 7, 9, 10, 10, 16, 14, 24 puis 23 parties coloriées sur
  // trente-deux dessins, trente-deux niveaux, la
  // victoire. Coloriée d'abord d'une mauvaise couleur, la partie rapporte
  // autant une fois de la bonne : on a le droit d'essayer
  coloriage: {
    successes: 365,
    levels: 32,
    play: async ({ until, result }) => {
      const tap = (region) =>
        region.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      for (let level = 1; level <= DRAWINGS.length; level++) {
        await until(
          () =>
            GameKit.level === level &&
            !busy &&
            filledCount === 0 &&
            regions.length ===
              DRAWINGS[level - 1].parts.filter((part) => part.color).length,
          "dessin du niveau " + level,
        );
        for (const region of regions) {
          paletteEl
            .querySelector('.pot[data-color="' + region.dataset.color + '"]')
            .click();
          tap(region);
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        const tap = (region) =>
          region.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        for (let level = 1; level <= DRAWINGS.length; level++) {
          await until(
            () =>
              GameKit.level === level &&
              !busy &&
              filledCount === 0 &&
              regions.length ===
                DRAWINGS[level - 1].parts.filter((part) => part.color).length,
            "dessin du niveau " + level,
          );
          // Une partie touchée avant d'avoir choisi une couleur
          tap(regions[0]);
          for (const region of regions) {
            const pots = [...paletteEl.querySelectorAll(".pot")];
            pots
              .find((pot) => pot.dataset.color !== region.dataset.color)
              .click();
            tap(region);
            pots
              .find((pot) => pot.dataset.color === region.dataset.color)
              .click();
            tap(region);
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 365,
      levels: 32,
      win: true,
    },
  },

  // Six syllabes ou mots par niveau, quatre niveaux, la victoire. Une lettre
  // touchée à tort ne coûte rien : la case attend la bonne
  syllabes: {
    successes: 24,
    levels: 4,
    play: async ({ until, result }) => {
      for (let level = 1; level <= LEVELS.length; level++) {
        for (let item = 0; item < LEVELS[level - 1].items.length; item++) {
          await until(
            () =>
              GameKit.level === level &&
              itemIndex === item &&
              position === 0 &&
              !busy,
            "niveau " + level + ", mot " + (item + 1),
          );
          for (const letter of word) {
            document
              .querySelector('.tile[data-letter="' + letter + '"]')
              .click();
          }
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        for (let level = 1; level <= LEVELS.length; level++) {
          for (let item = 0; item < LEVELS[level - 1].items.length; item++) {
            await until(
              () =>
                GameKit.level === level &&
                itemIndex === item &&
                position === 0 &&
                !busy,
              "niveau " + level + ", mot " + (item + 1),
            );
            for (const letter of word) {
              // Une mauvaise lettre d'abord, puis la bonne
              [...document.querySelectorAll(".tile")]
                .find((tile) => tile.dataset.letter !== letter)
                .click();
              document
                .querySelector('.tile[data-letter="' + letter + '"]')
                .click();
            }
          }
          (await result("bilan du niveau")).querySelector(".kit-next")?.click();
        }
      },
      successes: 24,
      levels: 4,
      win: true,
    },
  },
};
