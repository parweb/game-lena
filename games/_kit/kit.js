/**
 * Game Lena - Le kit de jeu (GameKit)
 *
 * Tout ce dont un jeu a besoin pour vivre dans l'application, et rien que le
 * jeu n'ait à refaire. Les joueurs ont de 3 à 6 ans : le kit porte pour tous
 * les jeux ce qui doit être pareil partout.
 *
 * À inclure avant le code du jeu :
 *   <script src="_kit/kit.js"></script>
 *
 * LA PARTIE
 *   GameKit.game({ levels, reset, load })  le jeu se déclare, une fois
 *   GameKit.restart()          tout recommencer (un bouton « Rejouer » du jeu)
 *   GameKit.level              le niveau en cours (1, 2, 3…)
 *
 *   Le kit tient la partie : il l'ouvre, lance chaque niveau par load(), passe
 *   au suivant, et relance tout quand on rejoue. Le jeu ne dit jamais qu'une
 *   partie commence.
 *
 * LES ÉTOILES
 *   GameKit.star("Paire trouvée")  l'enfant a réussi quelque chose
 *   GameKit.levelDone()        un palier est franchi sans bilan
 *   GameKit.runDone()          une manche est gagnée et le jeu continue
 *   GameKit.stars              les étoiles créditées depuis le début de la partie
 *   GameKit.onStars((n) => …)  l'application vient de créditer n étoiles
 *
 *   Le jeu dit ce qui s'est passé, l'application décide de ce que ça vaut :
 *   le barème n'est que dans shared/protocol.ts, le kit ne le connaît pas. Les
 *   étoiles que le kit montre et compte sont celles que l'application lui
 *   renvoie (GAME_STARS).
 *   Se tromper ne coûte rien et ne retire rien : on signale ce qui est réussi,
 *   quand c'est réussi, même après plusieurs essais.
 *
 * LE BILAN
 *   GameKit.levelEnd({ … })    le niveau en cours est fini
 *   GameKit.gameEnd({ won })   la partie est finie
 *   GameKit.result({ title, buttons })  le même panneau, autrement
 *
 *   Le même panneau dans tous les jeux. levelEnd() paie le niveau, et la partie
 *   au dernier ; gameEnd() paie la partie gagnée ; leurs boutons mènent au
 *   niveau suivant, refont le niveau ou relancent la partie. levelDone() et
 *   runDone() sont pour ce qui se gagne sans bilan : une manche de morpion,
 *   une vague de cubes, cinq fruits.
 *
 * LA BARRE DE SCORE
 *   <span data-kit="stars">    les étoiles de la partie
 *   <span data-kit="level">    le niveau en cours
 *
 *   Le kit remplit ces éléments ; le jeu n'a ni compte ni affichage à tenir.
 *   Aucun jeu ne chronomètre l'enfant.
 *
 * L'AIDE ET LA PAUSE
 *   L'explication du jeu est son élément #help. Le bouton « Aide » de
 *   l'application l'ouvre, et le jeu attend derrière sans rien avoir à faire.
 *   GameKit.help.open(), GameKit.help.close()  pour les outils de
 *   vérification (scripts/), pas pour les jeux
 *
 * LE SON
 *   GameKit.audio.success()    l'enfant a réussi quelque chose
 *   GameKit.audio.error()      ce n'est pas ça
 *   GameKit.audio.level()      un palier est passé
 *   GameKit.audio.win()        la partie est gagnée
 *   GameKit.audio.tone(523)    une note à soi ; [600, 300] pour qu'elle glisse
 *   GameKit.audio.notes([523, 659, 784])  une suite de notes
 *   GameKit.audio.say("Que mange le lapin ?")  une phrase lue à voix haute,
 *                              qui se tait avec le son, l'aide et le bilan
 *   GameKit.audio.hush()       la voix se tait
 *
 *   Les mêmes sons dans tous les jeux, coupés avec celui de l'application. Le
 *   bilan sonne tout seul : un niveau réussi, une partie gagnée. Un jeu
 *   n'écrit ses propres sons, avec tone() et notes(), que pour ce qui n'est
 *   qu'à lui : une bulle qui éclate, la note d'une touche.
 *
 *   GameKit.audio.context()    le contexte audio du jeu, le seul (un instrument,
 *                              un filtre : ce que tone() ne sait pas faire)
 *   GameKit.audio.output       le nœud où brancher ces sons-là, à la place de
 *                              context.destination : il se coupe avec le son
 *                              de l'application
 *   GameKit.audio.muted        le son est-il coupé
 *
 * LE RESTE
 *   GameKit.shuffle(liste)     une copie de la liste, dans le désordre
 *   GameKit.confetti()         fêter
 *   GameKit.storage            petites sauvegardes, par jeu et par joueur
 *   GameKit.fit(), GameKit.pointerPosition()  jeux de taille fixe
 */
(function () {
  "use strict";

  // ============================================
  // PAUSE
  // ============================================
  // Pendant l'aide, le temps du jeu s'arrête. Animations, minuteries et
  // horloges passent par les versions ci-dessous : le kit est chargé avant le
  // code du jeu, qui ne connaît qu'elles et n'a pas de pause à gérer.

  var paused = false;
  var pausedAt = 0; // heure réelle du début de la pause en cours
  var pausedAtDate = 0; // la même, à l'horloge de Date
  var pausedTotal = 0; // durée cumulée des pauses terminées
  var realNow = performance.now.bind(performance);
  var realDateNow = Date.now;
  var realRequestFrame = window.requestAnimationFrame.bind(window);
  var realCancelFrame = window.cancelAnimationFrame.bind(window);
  var realSetTimeout = window.setTimeout.bind(window);
  var realSetInterval = window.setInterval.bind(window);
  var realClearTimeout = window.clearTimeout.bind(window);

  // Les horloges du jeu ne comptent pas le temps passé en pause, et restent
  // exactement immobiles pendant qu'elle dure
  performance.now = function () {
    return (paused ? pausedAt : realNow()) - pausedTotal;
  };

  Date.now = function () {
    return (paused ? pausedAtDate : realDateNow()) - Math.round(pausedTotal);
  };

  // --- Animations ---

  var frames = {}; // id → { callback, real }
  var nextFrameId = 1;

  function requestFrame(id) {
    frames[id].real = realRequestFrame(function (timestamp) {
      var frame = frames[id];
      if (!frame) return;
      delete frames[id];
      frame.callback(timestamp - pausedTotal);
    });
  }

  window.requestAnimationFrame = function (callback) {
    var id = nextFrameId++;
    frames[id] = { callback: callback, real: null };
    if (!paused) requestFrame(id);
    return id;
  };

  window.cancelAnimationFrame = function (id) {
    var frame = frames[id];
    if (!frame) return;
    if (frame.real !== null) realCancelFrame(frame.real);
    delete frames[id];
  };

  // --- Minuteries ---

  var timers = {}; // id → { id, callback, args, delay, repeat, due, remaining, real }
  var nextTimerId = 1e9; // loin des identifiants que donne le navigateur

  function arm(timer, delay) {
    timer.due = realNow() + delay;
    timer.real = realSetTimeout(function () {
      // Réarmée avant l'appel : le jeu peut l'arrêter depuis son propre rappel
      if (timer.repeat) arm(timer, timer.delay);
      else delete timers[timer.id];
      timer.callback.apply(window, timer.args);
    }, delay);
  }

  function addTimer(callback, delay, args, repeat) {
    var timer = {
      id: nextTimerId++,
      callback: callback,
      args: args,
      delay: Math.max(0, Number(delay) || 0),
      repeat: repeat,
      due: 0,
      remaining: 0,
      real: null,
    };
    timers[timer.id] = timer;
    if (paused) timer.remaining = timer.delay;
    else arm(timer, timer.delay);
    return timer.id;
  }

  window.setTimeout = function (callback, delay) {
    if (typeof callback !== "function") {
      return realSetTimeout.apply(window, arguments);
    }
    var args = Array.prototype.slice.call(arguments, 2);
    return addTimer(callback, delay, args, false);
  };

  window.setInterval = function (callback, delay) {
    if (typeof callback !== "function") {
      return realSetInterval.apply(window, arguments);
    }
    var args = Array.prototype.slice.call(arguments, 2);
    return addTimer(callback, delay, args, true);
  };

  window.clearTimeout = window.clearInterval = function (id) {
    var timer = timers[id];
    if (!timer) {
      realClearTimeout(id);
      return;
    }
    if (timer.real !== null) realClearTimeout(timer.real);
    delete timers[id];
  };

  // --- Arrêt et reprise ---

  function pauseGame() {
    if (paused) return;
    paused = true;
    pausedAt = realNow();
    pausedAtDate = realDateNow();
    Object.keys(frames).forEach(function (id) {
      if (frames[id].real !== null) realCancelFrame(frames[id].real);
      frames[id].real = null;
    });
    Object.keys(timers).forEach(function (id) {
      var timer = timers[id];
      realClearTimeout(timer.real);
      timer.remaining = Math.max(0, timer.due - pausedAt);
      timer.real = null;
    });
    // Les animations CSS du jeu s'arrêtent avec lui (règle .kit-paused de kit.css)
    document.documentElement.classList.add("kit-paused");
    if (audioContext && audioContext.state === "running") {
      audioContext.suspend();
    }
    hush();
  }

  function resumeGame() {
    if (!paused) return;
    paused = false;
    pausedTotal += realNow() - pausedAt;
    Object.keys(frames).forEach(requestFrame);
    Object.keys(timers).forEach(function (id) {
      arm(timers[id], timers[id].remaining);
    });
    document.documentElement.classList.remove("kit-paused");
    if (audioContext && audioContext.state === "suspended") {
      audioContext.resume();
    }
  }

  // Le clavier ne joue ni pendant la pause ni derrière le bilan ; Échap
  // referme l'aide
  ["keydown", "keyup", "keypress"].forEach(function (type) {
    window.addEventListener(
      type,
      function (event) {
        if (!paused && !resultOpen()) return;
        event.stopImmediatePropagation();
        if (paused && type === "keydown" && event.key === "Escape") closeHelp();
      },
      true,
    );
  });

  // ============================================
  // AIDE
  // ============================================
  // L'explication du jeu est son élément #help. Elle ne s'affiche pas d'elle-même :
  // le bouton « Aide » de l'application la demande, et n'importe quel bouton
  // qu'elle contient la referme.

  function openHelp() {
    var help = document.getElementById("help");
    if (!help || help.classList.contains("open")) return;
    pauseGame();
    help.classList.add("open");
    // Le bouton « Aide » est dans l'application, et le clavier avec lui : l'aide
    // le prend, pour qu'Échap et Entrée la referment et que le jeu ait ensuite
    // les touches
    var button = help.querySelector("button");
    window.focus();
    if (button) button.focus({ preventScroll: true });
  }

  function closeHelp() {
    var help = document.getElementById("help");
    if (!help || !help.classList.contains("open")) return;
    help.classList.remove("open");
    resumeGame();
  }

  document.addEventListener("click", function (event) {
    if (event.target.closest && event.target.closest("#help button")) {
      closeHelp();
    }
  });

  // ============================================
  // ÉTOILES CRÉDITÉES PAR L'APPLICATION
  // ============================================
  // L'application répond à chaque événement payé par les étoiles qu'il a
  // rapportées. Un jeu qui affiche des étoiles affiche celles-là : il n'a pas
  // de barème à lui, et son compte monte comme celui de l'en-tête.

  var starsListeners = [];

  // Appeler `callback(stars)` chaque fois que l'application crédite des étoiles
  function onStars(callback) {
    starsListeners.push(callback);
  }

  // ============================================
  // L'ÉTOILE GAGNÉE
  // ============================================
  // Quand l'application crédite des étoiles, le kit les montre là où l'enfant
  // vient de réussir : à l'endroit de son dernier geste. C'est la même étoile
  // dans tous les jeux, et aucun n'a à la dessiner.

  var lastGesture = null; // { x, y } du dernier appui ou déplacement

  // Autant d'étoiles à l'écran que l'application en crédite, mais pas plus que
  // ce qu'un enfant compte d'un coup d'œil. Ce n'est pas le barème : un crédit
  // plus grand s'ajoute tout entier au compte (data-kit="stars", GameKit.stars).
  var MAX_STARS_SHOWN = 5;

  ["pointerdown", "pointermove"].forEach(function (type) {
    window.addEventListener(
      type,
      function (event) {
        lastGesture = { x: event.clientX, y: event.clientY };
      },
      true,
    );
  });

  function showStars(count) {
    var x = lastGesture ? lastGesture.x : window.innerWidth / 2;
    var y = lastGesture ? lastGesture.y : window.innerHeight / 2;
    var shown = Math.min(count, MAX_STARS_SHOWN);
    for (var i = 0; i < shown; i++) {
      var star = document.createElement("div");
      star.className = "kit-star";
      star.textContent = "⭐";
      star.style.left = x + (i - (shown - 1) / 2) * 36 + "px";
      star.style.top = y + "px";
      star.style.animationDelay = i * 90 + "ms";
      document.body.appendChild(star);
      // Minuterie réelle : l'étoile s'efface même si le jeu se met en pause
      realSetTimeout(star.remove.bind(star), 1400 + i * 90);
    }
  }

  // Messages de l'application (shared/protocol.ts)
  window.addEventListener("message", function (event) {
    if (
      event.source !== window.parent ||
      event.origin !== window.location.origin
    ) {
      return;
    }
    var message = event.data;
    if (!message) return;
    if (message.type === "GAME_COMMAND" && message.command === "SHOW_HELP") {
      openHelp();
    }
    if (message.type === "GAME_STARS" && typeof message.stars === "number") {
      showStars(message.stars);
      earned += message.stars;
      show("stars", earned);
      starsListeners.forEach(function (listener) {
        listener(message.stars);
      });
    }
  });

  // ============================================
  // LA PARTIE : CE QUE LE JEU DIT À L'APPLICATION
  // ============================================

  // Une manche vient de s'ouvrir et rien ne s'y est encore passé
  var runIsNew = false;

  function send(event, data) {
    runIsNew = event === "GAME_STARTED";
    try {
      window.parent.postMessage(
        { type: "GAME_EVENT", event: event, data: data || {} },
        window.location.origin,
      );
    } catch (error) {
      // Jeu ouvert seul, hors de l'application : personne à prévenir
    }
  }

  // Une manche s'ouvre : à l'ouverture du jeu, quand on rejoue, après une
  // manche gagnée. Tant que rien ne s'y est passé, elle ne se rouvre pas.
  function start() {
    if (runIsNew) return;
    send("GAME_STARTED");
  }

  // L'enfant a réussi quelque chose : `label` le dit en quelques mots
  function star(label) {
    send("ACTION_PERFORMED", { action: label });
  }

  // Un niveau est terminé : il est payé une fois dans la manche
  function payLevel(number) {
    send("LEVEL_COMPLETED", { level: number });
  }

  // Un palier est franchi sans bilan (un mot formé, cinq fruits mangés, une
  // manche de morpion gagnée). Le kit les numérote.
  function levelDone() {
    payLevel(++steps);
  }

  // La partie est menée au bout
  function win() {
    send("GAME_COMPLETED");
  }

  // Une manche est gagnée sans bilan, et le jeu continue : la suivante commence
  // aussitôt (une vague de cubes, vingt-cinq fruits). Le compteur du joueur,
  // lui, continue de monter.
  function runDone() {
    win();
    steps = 0;
    start();
  }

  // ============================================
  // LA PARTIE, TENUE PAR LE KIT
  // ============================================
  // Le jeu déclare ce qu'il est, une fois :
  //
  //   GameKit.game({
  //     levels: 3,          // s'il a des niveaux
  //     reset() { … },      // remettre à zéro ce qui dure toute la partie
  //     load(level) { … },  // lancer un niveau (1, 2, 3…), ou la partie
  //   });
  //
  // Tout est facultatif : un jeu sans fin, qui se prépare en s'ouvrant, se
  // déclare par GameKit.game({}).
  //
  // Le kit ouvre la manche et appelle load(1). C'est lui qui passe au niveau
  // suivant, refait un niveau ou relance tout quand on rejoue : le jeu ne tient
  // ni le numéro du niveau, ni le compte de ses étoiles.

  var game = null; // ce que le jeu a déclaré
  var level = 1; // le niveau en cours, à partir de 1
  var steps = 0; // paliers franchis dans la manche en cours
  var earned = 0; // étoiles créditées depuis que le joueur a (re)commencé

  // Écrire une valeur dans les éléments qui la demandent :
  //   <span data-kit="stars">, <span data-kit="level">
  function show(name, value) {
    var elements = document.querySelectorAll('[data-kit="' + name + '"]');
    for (var i = 0; i < elements.length; i++) elements[i].textContent = value;
  }

  // Lancer un niveau : son numéro s'affiche
  function loadLevel(number) {
    level = number;
    show("level", level);
    if (game.load) game.load(level);
  }

  // (Re)commencer la partie : une nouvelle manche, au premier niveau
  function restart() {
    start();
    steps = 0;
    earned = 0;
    show("stars", earned);
    if (game.reset) game.reset();
    loadLevel(1);
  }

  function declare(config) {
    game = config;
    restart();
  }

  // ============================================
  // LE BILAN : FIN D'UN NIVEAU, FIN DE LA PARTIE
  // ============================================
  // Le même panneau dans tous les jeux, avec les mêmes boutons à la même place.
  // Le jeu dit ce qui vient de se terminer ; le kit paie le niveau et la
  // partie, montre le bilan, et relance une manche quand on rejoue.

  var resultElement = null;

  function resultOpen() {
    return resultElement !== null && resultElement.classList.contains("open");
  }

  function child(parent, tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    parent.appendChild(node);
    return node;
  }

  // Montrer un bilan. `options` :
  //   title, message   ses textes
  //   score            un nombre ou un texte court, écrit en grand
  //   note             une phrase de plus, sous le message
  //   stats            [[valeur, libellé], …]
  //   buttons          [{ label, kind: "next" | "again", action }, …]
  //   confetti         false pour ne pas fêter, { colors } pour la palette du jeu
  //   sound            "level" ou "win" : le son du bilan
  function result(options) {
    if (!resultElement) {
      resultElement = document.createElement("div");
      resultElement.id = "kit-result";
      document.body.appendChild(resultElement);
    }
    resultElement.textContent = "";
    var panel = child(resultElement, "div", "kit-result-panel");
    child(panel, "h2", "", options.title);
    if (options.score !== undefined) {
      child(panel, "div", "kit-result-score", options.score);
    }
    if (options.message) child(panel, "p", "", options.message);
    if (options.note) child(panel, "p", "kit-result-note", options.note);
    if (options.stats && options.stats.length) {
      var stats = child(panel, "div", "kit-result-stats");
      options.stats.forEach(function (stat) {
        var cell = child(stats, "div");
        child(cell, "b", "", stat[0]);
        child(cell, "span", "", stat[1]);
      });
    }
    var buttons = child(panel, "div", "kit-result-buttons");
    options.buttons.forEach(function (button) {
      child(buttons, "button", "kit-" + button.kind, button.label).onclick =
        function () {
          resultElement.classList.remove("open");
          button.action();
        };
    });
    resultElement.classList.add("open");
    hush();
    if (options.confetti !== false) {
      confetti(options.confetti === true ? undefined : options.confetti);
    }
    if (options.sound) audio[options.sound]();
  }

  // Les options du bilan, telles que le jeu les a données
  function resultOptions(options, defaults) {
    return {
      title: options.title || defaults.title,
      message: options.message || defaults.message,
      score: options.score,
      note: options.note,
      stats: options.stats,
      confetti: defaults.confetti,
      sound: defaults.sound,
      buttons: defaults.buttons,
    };
  }

  // Le niveau en cours est fini. `options`, en plus de celles du bilan :
  //   lost             le niveau est raté : rien n'est payé, on le refait
  //   unpaid           le niveau est fini sans être réussi : rien n'est payé
  //   retry            false : pas de « Recommencer » (un mot trouvé ne se refait pas)
  //   nextLabel        « Niveau suivant » par défaut
  function levelEnd(options) {
    options = options || {};
    var last = level >= game.levels;
    var paid = !options.lost && !options.unpaid;
    if (paid) payLevel(level);
    if (paid && last) win();

    var buttons = [];
    if (!options.lost && !last) {
      buttons.push({
        label: options.nextLabel || "Niveau suivant",
        kind: "next",
        action: function () {
          loadLevel(level + 1);
        },
      });
    }
    if (!options.lost && last) {
      buttons.push({ label: "Rejouer", kind: "again", action: restart });
    } else if (options.retry !== false) {
      buttons.push({
        label: "Recommencer",
        kind: "again",
        action: function () {
          loadLevel(level);
        },
      });
    }

    result(
      resultOptions(options, {
        title: options.lost
          ? "Essaie encore !"
          : last
            ? "🏆 Champion ! 🏆"
            : "🎉 Bravo ! 🎉",
        message: options.lost
          ? ""
          : last
            ? "Tu as terminé tous les niveaux !"
            : "Niveau " + level + " terminé ! Prêt pour la suite ?",
        // Un niveau raté ne se fête pas
        confetti: options.lost ? false : options.confetti,
        // Ce qui est payé sonne : le niveau réussi, la partie au dernier
        sound: paid ? (last ? "win" : "level") : null,
        buttons: buttons,
      }),
    );
  }

  // La partie est finie. `options`, en plus de celles du bilan :
  //   won              la partie est menée au bout : elle est payée
  function gameEnd(options) {
    options = options || {};
    if (options.won) win();
    result(
      resultOptions(options, {
        title: options.won ? "🏆 Champion ! 🏆" : "Bien joué !",
        message: "",
        // Une partie non gagnée ne se fête que si le jeu le demande
        confetti: options.won ? options.confetti : options.confetti || false,
        sound: options.won ? "win" : null,
        buttons: [{ label: "Rejouer", kind: "again", action: restart }],
      }),
    );
  }

  // ============================================
  // CONFETTIS
  // ============================================

  var CONFETTI_COLORS = [
    "#ff6b6b",
    "#ffd93d",
    "#6bcb77",
    "#4d96ff",
    "#ff6bd6",
    "#b47cff",
    "#ff914d",
  ];
  var confettiCanvas = null;
  var confettiContext = null;
  var confettiPieces = [];
  var confettiFrame = null;

  function sizeConfettiCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }

  // Un canvas plein écran, par-dessus le jeu et son bilan : aucun jeu n'a à le déclarer
  function prepareConfettiCanvas() {
    if (confettiCanvas) return;
    confettiCanvas = document.createElement("canvas");
    confettiCanvas.style.cssText =
      "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:300";
    document.body.appendChild(confettiCanvas);
    confettiContext = confettiCanvas.getContext("2d");
    window.addEventListener("resize", sizeConfettiCanvas);
  }

  function animateConfetti() {
    var width = confettiCanvas.width;
    var height = confettiCanvas.height;
    var alive = false;
    confettiContext.clearRect(0, 0, width, height);

    confettiPieces.forEach(function (piece) {
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.vy += 0.05;
      piece.rotation += piece.rotSpeed;

      if (piece.y > height) {
        piece.opacity -= 0.02;
      }

      if (piece.opacity <= 0) return;
      alive = true;

      confettiContext.save();
      confettiContext.translate(piece.x, piece.y);
      confettiContext.rotate((piece.rotation * Math.PI) / 180);
      confettiContext.globalAlpha = Math.max(0, piece.opacity);
      confettiContext.fillStyle = piece.color;
      confettiContext.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
      confettiContext.restore();
    });

    if (alive) {
      confettiFrame = requestAnimationFrame(animateConfetti);
    } else {
      confettiContext.clearRect(0, 0, width, height);
      confettiFrame = null;
    }
  }

  // Pluie de confettis. Options : colors (palette du jeu), count (150 par défaut)
  function confetti(options) {
    var colors = (options && options.colors) || CONFETTI_COLORS;
    var count = (options && options.count) || 150;

    prepareConfettiCanvas();
    sizeConfettiCanvas();
    confettiPieces = [];

    for (var i = 0; i < count; i++) {
      confettiPieces.push({
        x: Math.random() * confettiCanvas.width,
        y: Math.random() * confettiCanvas.height - confettiCanvas.height,
        w: Math.random() * 10 + 5,
        h: Math.random() * 6 + 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 4,
        vy: Math.random() * 3 + 2,
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 10,
        opacity: 1,
      });
    }

    if (confettiFrame) cancelAnimationFrame(confettiFrame);
    animateConfetti();
  }

  // ============================================
  // SON
  // ============================================
  // Un seul contexte audio par jeu, et une sortie commune qui se coupe
  // quand le son est coupé dans l'application (même réglage, même clé).

  var SOUND_MUTED_KEY = "game-lena-sound-muted";
  var audioContext = null;
  var audioOutput = null;

  function isMuted() {
    try {
      return localStorage.getItem(SOUND_MUTED_KEY) === "true";
    } catch (error) {
      return false;
    }
  }

  function applyMute() {
    if (audioOutput) audioOutput.gain.value = isMuted() ? 0 : 1;
    if (isMuted()) hush();
  }

  // Une phrase lue à voix haute, en français, pour l'enfant qui ne lit pas.
  // Elle se tait d'elle-même quand le son est coupé, pendant l'aide et au
  // bilan ; une nouvelle phrase coupe la précédente.
  function say(text) {
    hush();
    if (isMuted() || paused || !window.speechSynthesis) return;
    var voice = new SpeechSynthesisUtterance(text);
    voice.lang = "fr-FR";
    voice.rate = 0.9;
    window.speechSynthesis.speak(voice);
  }

  function hush() {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  }

  // Contexte audio partagé, créé au premier appel
  function getAudioContext() {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      audioOutput = audioContext.createGain();
      audioOutput.connect(audioContext.destination);
      applyMute();
    }
    // Créé avant le premier geste de l'utilisateur, un contexte reste suspendu
    if (audioContext.state === "suspended" && !paused) {
      audioContext.resume();
    }
    return audioContext;
  }

  // Un navigateur ne laisse démarrer le son que sur un geste. Au premier, le
  // kit le prépare : le jeu peut ensuite en jouer à n'importe quel moment
  // (une minuterie, un doigt qui glisse), sans avoir à s'en occuper.
  ["pointerdown", "pointerup", "touchend", "keydown"].forEach(function (type) {
    window.addEventListener(
      type,
      function () {
        try {
          getAudioContext();
        } catch (error) {
          // Pas de son sur cet appareil
        }
      },
      true,
    );
  });

  // Le bouton son de l'application écrit dans localStorage : l'iframe en est prévenue
  window.addEventListener("storage", function (event) {
    if (event.key === SOUND_MUTED_KEY || event.key === null) applyMute();
  });

  // Une note qui s'éteint toute seule. `frequency` : sa hauteur en hertz, ou
  // plusieurs pour glisser de l'une à l'autre. `options` :
  //   duration   0.3 seconde par défaut
  //   type       "sine" par défaut, "triangle", "square", "sawtooth"
  //   volume     0.2 par défaut
  //   delay      dans combien de secondes
  //   at         quand atteindre chaque hauteur suivante ([0.05, 0.15]) ; à
  //              intervalles égaux par défaut
  function tone(frequency, options) {
    options = options || {};
    try {
      var context = getAudioContext();
      var pitches = [].concat(frequency);
      var duration = options.duration > 0 ? options.duration : 0.3;
      var start = context.currentTime + (options.delay || 0);
      var oscillator = context.createOscillator();
      var gain = context.createGain();
      oscillator.type = options.type || "sine";
      oscillator.frequency.setValueAtTime(pitches[0], start);
      for (var i = 1; i < pitches.length; i++) {
        oscillator.frequency.exponentialRampToValueAtTime(
          pitches[i],
          start +
            (options.at
              ? options.at[i - 1]
              : (duration * i) / (pitches.length - 1)),
        );
      }
      gain.gain.setValueAtTime(
        options.volume !== undefined ? Math.max(options.volume, 0.0001) : 0.2,
        start,
      );
      gain.gain.exponentialRampToValueAtTime(0.01, start + duration);
      oscillator.connect(gain);
      gain.connect(audioOutput);
      oscillator.start(start);
      oscillator.stop(start + duration);
    } catch (error) {
      // Pas de son sur cet appareil : le jeu continue sans
    }
  }

  // Une suite de notes, l'une après l'autre. `options` : celles de tone(), et
  //   step       l'écart entre deux notes, 0.12 seconde par défaut
  function notes(frequencies, options) {
    options = options || {};
    frequencies.forEach(function (frequency, index) {
      tone(
        frequency,
        Object.assign({}, options, {
          delay: (options.delay || 0) + index * (options.step || 0.12),
        }),
      );
    });
  }

  var audio = {
    // --- Les sons de tous les jeux ---
    // L'enfant a réussi quelque chose
    success: function () {
      tone([523, 784], { at: [0.1], volume: 0.3 });
    },
    // Ce n'est pas ça : un son bref, qui ne gronde pas
    error: function () {
      tone([200, 120], {
        at: [0.2],
        type: "square",
        duration: 0.25,
        volume: 0.15,
      });
    },
    // Un niveau ou un palier est passé
    level: function () {
      notes([523, 659, 784, 1047]);
    },
    // La partie est gagnée
    win: function () {
      notes([523, 659, 784, 659, 784, 1047], {
        step: 0.15,
        duration: 0.4,
        volume: 0.25,
      });
    },
    // --- Les sons d'un seul jeu ---
    tone: tone,
    notes: notes,
    // Une phrase lue à voix haute (say), et la voix qui se tait (hush)
    say: say,
    hush: hush,
    // Pour ce que tone() ne sait pas faire (un instrument, un filtre)
    context: getAudioContext,
    // Nœud où brancher ces sons, à la place de context.destination
    get output() {
      getAudioContext();
      return audioOutput;
    },
    get muted() {
      return isMuted();
    },
  };

  // ============================================
  // SAUVEGARDE
  // ============================================
  // Petites données d'un jeu (record, compteur), rangées par jeu et par
  // joueur : chaque enfant a les siennes.

  var SELECTED_USER_KEY = "game-lena-selected-user-id";
  var GAME_DATA_PREFIX = "game-lena-game:";
  var gameId = (window.location.pathname.split("/").pop() || "jeu").replace(
    /\.html$/,
    "",
  );

  function storageKey(name) {
    var player = null;
    try {
      player = localStorage.getItem(SELECTED_USER_KEY);
    } catch (error) {
      // stockage indisponible
    }
    return GAME_DATA_PREFIX + gameId + ":" + (player || "invite") + ":" + name;
  }

  var storage = {
    // Valeur enregistrée sous ce nom, ou `fallback`
    get: function (name, fallback) {
      try {
        var raw = localStorage.getItem(storageKey(name));
        return raw === null ? fallback : JSON.parse(raw);
      } catch (error) {
        return fallback;
      }
    },

    set: function (name, value) {
      try {
        localStorage.setItem(storageKey(name), JSON.stringify(value));
      } catch (error) {
        // stockage plein ou indisponible : le jeu continue sans sauvegarde
      }
    },
  };

  // ============================================
  // PETITS OUTILS
  // ============================================
  // Ce que plusieurs jeux réécrivaient chacun de leur côté

  // Une copie de la liste, dans un ordre tiré au hasard
  function shuffle(list) {
    var copy = Array.from(list);
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var kept = copy[i];
      copy[i] = copy[j];
      copy[j] = kept;
    }
    return copy;
  }

  // ============================================
  // JEUX DE TAILLE FIXE
  // ============================================
  // Un jeu dessiné dans un canvas de taille fixe est réduit pour tenir dans
  // la fenêtre (jamais agrandi), et reste jouable à la souris comme au doigt.

  // Réduire `element` à la taille de la fenêtre, maintenant et à chaque redimensionnement
  function fit(element) {
    // Dans une page en flexbox, l'élément serait rétréci avant d'être mesuré
    element.style.flexShrink = "0";

    function apply() {
      element.style.transform = "";
      var rect = element.getBoundingClientRect();
      var scale = Math.min(
        1,
        window.innerWidth / rect.width,
        window.innerHeight / rect.height,
      );
      if (scale >= 1) return;
      // Recentrer dans la fenêtre, quelle que soit la mise en page du jeu
      var dx = window.innerWidth / 2 - (rect.left + rect.width / 2);
      var dy = window.innerHeight / 2 - (rect.top + rect.height / 2);
      element.style.transform =
        "translate(" + dx + "px, " + dy + "px) scale(" + scale + ")";
    }
    apply();
    window.addEventListener("resize", apply);
  }

  // Position d'un pointeur dans les coordonnées du canvas, quelle que soit
  // sa taille à l'écran
  function pointerPosition(event, canvas) {
    var rect = canvas.getBoundingClientRect();
    var scale = rect.width / canvas.offsetWidth || 1;
    return {
      x:
        (((event.clientX - rect.left) / scale - canvas.clientLeft) *
          canvas.width) /
        canvas.clientWidth,
      y:
        (((event.clientY - rect.top) / scale - canvas.clientTop) *
          canvas.height) /
        canvas.clientHeight,
    };
  }

  window.GameKit = {
    game: declare,
    restart: restart,
    star: star,
    levelDone: levelDone,
    runDone: runDone,
    levelEnd: levelEnd,
    gameEnd: gameEnd,
    result: result,
    onStars: onStars,
    help: { open: openHelp, close: closeHelp },
    shuffle: shuffle,
    confetti: confetti,
    audio: audio,
    storage: storage,
    fit: fit,
    pointerPosition: pointerPosition,
  };
  // Lus au moment où le jeu les demande : GameKit.level, GameKit.stars
  Object.defineProperty(window.GameKit, "level", {
    get: function () {
      return level;
    },
  });
  Object.defineProperty(window.GameKit, "stars", {
    get: function () {
      return earned;
    },
  });
})();
