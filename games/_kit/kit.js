/**
 * Game Lena - Kit de jeu
 *
 * Socle commun à tous les jeux : ce que chaque jeu recopiait jusque-là
 * se trouve ici, une seule fois.
 *
 * USAGE:
 * 1. Inclure ce fichier dans le jeu HTML:
 *    <script src="_kit/kit.js"></script>
 *
 * 2. Signaler à l'application ce qui se passe dans le jeu:
 *    GameAPI.gameStarted();        // début d'une manche
 *    GameAPI.actionPerformed("bonne réponse");
 *    GameAPI.levelCompleted(1);
 *    GameAPI.gameCompleted();      // fin d'une manche (victoire)
 *
 * C'est l'application qui décide des points (barème dans shared/protocol.ts).
 *
 * 3. Écrire l'explication du jeu dans un élément #help : c'est le bouton
 *    « Aide » de l'application qui l'ouvre, et le jeu se met en pause derrière.
 *
 * 4. Pour afficher un score en points, afficher ceux que l'application crédite :
 *    GameKit.onPoints((points) => { score += points; });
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

  // Le clavier ne joue pas pendant la pause ; Échap referme l'aide
  ["keydown", "keyup", "keypress"].forEach(function (type) {
    window.addEventListener(
      type,
      function (event) {
        if (!paused) return;
        event.stopImmediatePropagation();
        if (type === "keydown" && event.key === "Escape") closeHelp();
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
  // POINTS CRÉDITÉS PAR L'APPLICATION
  // ============================================
  // L'application répond à chaque événement payé par les points qu'il a
  // rapportés. Un jeu qui affiche un score en points affiche ceux-là : il n'a
  // pas de barème à lui, et son score monte comme celui de l'en-tête.

  var pointsListeners = [];

  // Appeler `callback(points)` chaque fois que l'application crédite des points
  function onPoints(callback) {
    pointsListeners.push(callback);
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
    if (message.type === "GAME_POINTS" && typeof message.points === "number") {
      pointsListeners.forEach(function (listener) {
        listener(message.points);
      });
    }
  });

  // ============================================
  // ÉVÉNEMENTS ENVOYÉS À L'APPLICATION
  // ============================================

  function send(event, data) {
    try {
      window.parent.postMessage(
        { type: "GAME_EVENT", event: event, data: data || {} },
        window.location.origin,
      );
    } catch (error) {
      // Jeu ouvert seul, hors de l'application : personne à prévenir
    }
  }

  window.GameAPI = {
    // Début d'une manche
    gameStarted() {
      send("GAME_STARTED");
    },

    // Fin d'une manche (victoire)
    gameCompleted() {
      send("GAME_COMPLETED");
    },

    // Niveau terminé : `level` est son numéro
    levelCompleted(level) {
      send("LEVEL_COMPLETED", { level: level });
    },

    // Succès débloqué : `achievement` est son nom
    achievementUnlocked(achievement) {
      send("ACHIEVEMENT_UNLOCKED", { achievement: achievement });
    },

    // Petite action répétitive
    actionPerformed(action) {
      send("ACTION_PERFORMED", { action: action });
    },

    // Objet collecté
    itemCollected(item) {
      send("ITEM_COLLECTED", { item: item });
    },
  };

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

  // Le canvas du jeu s'il en déclare un (#confettiCanvas), sinon un canvas plein écran
  function prepareConfettiCanvas() {
    if (confettiCanvas) return;
    confettiCanvas = document.getElementById("confettiCanvas");
    if (!confettiCanvas) {
      confettiCanvas = document.createElement("canvas");
      confettiCanvas.style.cssText =
        "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:300";
      document.body.appendChild(confettiCanvas);
    }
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

  // Le bouton son de l'application écrit dans localStorage : l'iframe en est prévenue
  window.addEventListener("storage", function (event) {
    if (event.key === SOUND_MUTED_KEY || event.key === null) applyMute();
  });

  var audio = {
    context: getAudioContext,
    // Nœud où brancher les sons, à la place de context.destination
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
    help: { open: openHelp, close: closeHelp },
    onPoints: onPoints,
    confetti: confetti,
    audio: audio,
    storage: storage,
    fit: fit,
    pointerPosition: pointerPosition,
  };
})();
