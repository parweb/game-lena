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
 */
(function () {
  "use strict";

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
    if (audioContext.state === "suspended") {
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
    confetti: confetti,
    audio: audio,
    storage: storage,
    fit: fit,
    pointerPosition: pointerPosition,
  };
})();
