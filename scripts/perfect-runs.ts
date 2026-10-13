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
// `score` désigne l'élément où le jeu affiche des étoiles, s'il en affiche :
// ce sont alors celles de l'application, à l'unité près.
//
// `poor` joue la même manche autrement (mauvaises réponses, essais au
// hasard) et dit ce qu'elle rapporte : rien par défaut.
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
  // 6, 8 puis 10 paires, trois niveaux, la victoire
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
  },

  // 3 à 7 ombres par niveau, cinq niveaux, la victoire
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
  },

  // 5, 7, 10, 15 puis 20 bulles à éclater dans l'ordre, cinq niveaux, la victoire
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
  },

  // Cinq mots : chaque bonne lettre, chaque mot, la victoire. Le nombre de
  // lettres différentes dépend des mots tirés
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
  },

  // Dix questions : chaque bonne réponse, deux paliers de cinq, la victoire
  "quiz-animaux": {
    successes: 10,
    levels: 2,
    play: async ({ until }) => {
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
      await until(() => hud.style.display === "none", "résultats");
    },
    poor: {
      play: async ({ until }) => {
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
        }
        await until(() => hud.style.display === "none", "résultats");
      },
      levels: 2,
      win: true,
    },
  },

  // Dix intrus trouvés, deux paliers de cinq, la victoire. Trouvés après une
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
      }
      await result("écran de fin");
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
        }
        await result("écran de fin");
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
    score: '[data-kit="stars"]',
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
        }
        await result("bilan du niveau");
      },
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
          if (bubble) onBubbleClick({}, bubble);
          else await wait(100);
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, wait }) => {
        await until(() => gameRunning, "début");
        while (gameRunning) {
          const bubble = bubbles.find(
            (candidate) => candidate.alive && candidate.color !== targetColor,
          );
          if (bubble) onBubbleClick({}, bubble);
          await wait(200);
        }
      },
    },
  },

  // Cinq mots : chaque lettre attrapée dans l'ordre, chaque mot, la victoire.
  // Le nombre de lettres dépend des mots tirés
  "attrape-mots": {
    successes: [15, 45],
    levels: 5,
    play: async ({ until, wait }) => {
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
      }
      await until(
        () =>
          [...document.querySelectorAll("button")].some(
            (button) =>
              /rejouer/i.test(button.innerText) &&
              button.getClientRects().length > 0,
          ),
        "écran de victoire",
      );
    },
    poor: {
      play: async ({ until, wait }) => {
        await until(() => gameRunning, "début");
        while (gameRunning) {
          const letter = fallingLetters.find(
            (candidate) =>
              candidate.alive &&
              candidate.letter !== currentWord[nextLetterIndex],
          );
          if (letter) onLetterClick(letter);
          await wait(150);
        }
      },
    },
  },

  // Cinq mélodies par niveau, trois niveaux, la victoire. L'étoile du jeu
  // affiche les étoiles de l'application
  "piano-animaux": {
    successes: 15,
    levels: 3,
    score: '[data-kit="stars"]',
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
    score: '[data-kit="stars"]',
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

  // Cinq labyrinthes : les étoiles ramassées en chemin (deux puis trois par
  // niveau), chaque sortie atteinte, la victoire. Une étoile placée derrière
  // la sortie ne peut pas être ramassée : d'où la fourchette
  labyrinthe: {
    successes: [9, 14],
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
            playerRow === 0 &&
            playerCol === 0 &&
            moveCount === 0,
          "labyrinthe " + (level + 1),
        );
        const targets = [
          ...starCells.map((star) => [star.row, star.col]),
          [goalRow, goalCol],
        ];
        for (const target of targets) {
          for (const [row, col] of route([playerRow, playerCol], target) ?? [])
            movePlayer(row, col);
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
  },

  // Trois puzzles : chaque pièce amenée à sa place (une fois par niveau),
  // chaque puzzle résolu, la victoire. Le nombre de pièces à placer dépend du
  // mélange. Le pilote refait le mélange en notant le chemin de la case vide,
  // puis le remonte.
  taquin: {
    successes: [20, 38],
    levels: 3,
    play: async ({ until, result }) => {
      let trail = [];
      shuffleBoard = (moves) => {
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
            moveCount === 0,
          "puzzle " + (level + 1),
        );
        for (const [row, col] of trail.slice(0, -1).reverse()) {
          await until(() => !isAnimating, "pièce posée");
          // Le mélange a pu repasser par la solution : on s'y arrête
          if (isSolved()) break;
          onTileClick(board[row][col]);
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
  },

  // 25 fruits : chaque fruit, un palier tous les cinq, puis la manche se
  // termine et une autre commence. L'étoile du jeu affiche les étoiles de
  // l'application. Le pilote dirige le serpent avant chaque pas, par le plus
  // court chemin vers le fruit qui évite son corps.
  serpent: {
    successes: 25,
    levels: 5,
    score: '[data-kit="stars"]',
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

  // Trois niveaux de dix calculs : chaque bonne réponse, une étoile toutes les
  // cinq bonnes réponses d'affilée, chaque niveau, la victoire. Le pilote lit
  // le calcul affiché, comme un joueur. Le jeu affiche les étoiles de l'application
  "calcul-mental": {
    successes: 36,
    levels: 3,
    score: '[data-kit="stars"]',
    play: async ({ until, result }) => {
      const solve = () => {
        const [, left, sign, right] = operationText.textContent.match(
          /(\d+)\s*([^\d\s])\s*(\d+)/,
        );
        const a = Number(left);
        const b = Number(right);
        return sign === "+"
          ? a + b
          : sign === "-" || sign === "−"
            ? a - b
            : a * b;
      };
      for (let level = 1; level <= 3; level++) {
        for (let question = 1; question <= 10; question++) {
          await until(
            () =>
              progressLabel.textContent.startsWith(
                "Question " + question + " ",
              ) &&
              answersGrid.querySelectorAll(".answerBtn:not(:disabled)").length >
                0,
            "question " + question + " du niveau " + level,
          );
          [...answersGrid.querySelectorAll(".answerBtn")]
            .find((button) => Number(button.textContent) === solve())
            .click();
        }
        (await result("bilan du niveau")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        const solve = () => {
          const [, left, sign, right] = operationText.textContent.match(
            /(\d+)\s*([^\d\s])\s*(\d+)/,
          );
          const a = Number(left);
          const b = Number(right);
          return sign === "+"
            ? a + b
            : sign === "-" || sign === "−"
              ? a - b
              : a * b;
        };
        for (let question = 1; question <= 10; question++) {
          await until(
            () =>
              progressLabel.textContent.startsWith(
                "Question " + question + " ",
              ) &&
              answersGrid.querySelectorAll(".answerBtn:not(:disabled)").length >
                0,
            "question " + question,
          );
          [...answersGrid.querySelectorAll(".answerBtn")]
            .find((button) => Number(button.textContent) !== solve())
            .click();
        }
        await result("bilan du niveau");
      },
      levels: 1,
    },
  },

  // Trois niveaux de huit suites : chaque bonne réponse, une série toutes les
  // trois d'affilée, chaque niveau, la victoire. Le jeu affiche les étoiles de
  // l'application
  "suite-logique": {
    successes: 32,
    levels: 3,
    score: '[data-kit="stars"]',
    play: async ({ until, result }) => {
      for (let level = 1; level <= 3; level++) {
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
    poor: {
      play: async ({ until, result }) => {
        await until(() => currentQuestionIndex === 0 && !isAnswering, "début");
        const count = questions.length;
        for (let question = 0; question < count; question++) {
          await until(
            () => currentQuestionIndex === question && !isAnswering,
            "suite " + (question + 1),
          );
          [...document.querySelectorAll(".choice-btn")]
            .find(
              (button) => button.dataset.value !== questions[question].answer,
            )
            .click();
        }
        await result("fin du niveau");
      },
      levels: 1,
    },
  },

  // 18 mots à reconstituer en trois niveaux : chacune de leurs 110 lettres,
  // chaque niveau, la victoire. Le jeu affiche les étoiles de l'application.
  // Joué autrement : une mauvaise lettre avant chaque bonne, au premier
  // niveau, ce qui ne change rien aux étoiles
  "mots-melanges": {
    successes: 110,
    levels: 3,
    score: '[data-kit="stars"]',
    play: async ({ until, result }) => {
      const total = LEVELS.reduce((sum, level) => sum + level.words.length, 0);
      const celebrating = () =>
        document.querySelector("#kit-result.open") !== null;
      for (let word = 0; word < total; word++) {
        await until(
          () =>
            wordsCompleted === word &&
            answerPosition === 0 &&
            !celebrating() &&
            document.querySelectorAll(".letterBubble:not(.used)").length ===
              currentWord.length,
          "mot " + (word + 1),
        );
        for (const letter of currentWord) {
          [...document.querySelectorAll(".letterBubble:not(.used)")]
            .find((bubble) => bubble.dataset.letter === letter)
            .click();
        }
        (await result("mot terminé")).querySelector(".kit-next")?.click();
      }
    },
    poor: {
      play: async ({ until, result }) => {
        const celebrating = () =>
          document.querySelector("#kit-result.open") !== null;
        for (let word = 0; word < LEVELS[0].words.length; word++) {
          await until(
            () =>
              wordsCompleted === word &&
              answerPosition === 0 &&
              !celebrating() &&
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
          const bilan = await result("mot terminé");
          if (word < LEVELS[0].words.length - 1)
            bilan.querySelector(".kit-next").click();
        }
      },
      successes: 27,
      levels: 1,
    },
  },

  // Six dessins : chaque point relié dans l'ordre, chaque dessin révélé, la
  // victoire. Le jeu affiche les étoiles de l'application. Joué autrement : un
  // mauvais numéro avant chaque bon, ce qui ne change rien aux étoiles
  "dessin-points": {
    successes: 70,
    levels: 6,
    score: '[data-kit="stars"]',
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
      // Le premier dessin a dix points
      successes: 10,
      levels: 1,
    },
  },

  // Cinq mots : chaque lettre trouvée, chaque mot, puis la manche se termine
  // et une autre commence. Le nombre de lettres dépend des mots tirés
  "koala-biquette": {
    successes: [10, 40],
    levels: 5,
    play: async ({ until }) => {
      for (let word = 1; word <= 5; word++) {
        await until(
          () => !wonGame && currentTargetWord.length > 0,
          "mot " + word,
          600000,
        );
        for (const letter of currentTargetWord) updateFoundLetters(letter);
        celebrateWin();
      }
    },
  },

  // Trois parades (6, 6 puis 8 portes) : chaque porte franchie, chaque parade,
  // puis la manche se termine et une autre commence. Le pilote déplace le
  // pointeur de porte en porte, aux positions où le jeu les dessine.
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
  },
};
