# 🎮 Système de Points - Documentation pour Développeurs

## Vue d'ensemble

Le système de points permet aux jeux HTML embarqués dans l'application de communiquer avec l'application principale et d'attribuer des points aux joueurs en fonction de leurs actions.

## Comment ça marche ?

1. **Communication via postMessage**: Les jeux envoient des messages à l'application parente
2. **Attribution automatique**: Certains points sont attribués automatiquement (ex: lancement du jeu)
3. **Notifications visuelles**: Une notification animée apparaît à chaque gain de points
4. **Effets sonores**: Des sons ludiques accompagnent les gains de points
5. **Persistance**: Les points sont sauvegardés dans le localStorage

## 🚀 Intégration rapide

### Étape 1: Inclure l'API dans votre jeu HTML

```html
<script src="game-api.js"></script>
```

### Étape 2: Utiliser l'API dans votre code

```javascript
// Le joueur collecte un objet
GameAPI.itemCollected("pièce d'or");

// Le joueur termine un niveau
GameAPI.levelCompleted(1);

// Le joueur gagne le jeu
GameAPI.gameCompleted();
```

C'est tout! 🎉

## 📚 API Reference

### Méthodes disponibles

#### `GameAPI.gameStarted()`

Notifie que le jeu a démarré.

- **Points**: 0 (l'application crédite elle-même 5 points de lancement à l'ouverture du jeu)
- **Quand l'utiliser**: Optionnel, c'est un simple signal

```javascript
GameAPI.gameStarted();
```

#### `GameAPI.gameCompleted()`

Notifie que le jeu est terminé (victoire).

- **Points**: 50
- **Quand l'utiliser**: Quand le joueur gagne/termine le jeu

```javascript
GameAPI.gameCompleted();
```

#### `GameAPI.levelCompleted(level)`

Notifie qu'un niveau a été complété.

- **Points**: 20
- **Paramètre**: `level` (number) - Le numéro du niveau
- **Quand l'utiliser**: À la fin de chaque niveau

```javascript
GameAPI.levelCompleted(1); // Niveau 1 terminé
GameAPI.levelCompleted(2); // Niveau 2 terminé
```

#### `GameAPI.achievementUnlocked(achievement)`

Notifie qu'un succès a été débloqué.

- **Points**: 30
- **Paramètre**: `achievement` (string) - Le nom du succès
- **Quand l'utiliser**: Quand le joueur débloque un succès

```javascript
GameAPI.achievementUnlocked("Première victoire");
GameAPI.achievementUnlocked("10 collectes parfaites");
```

#### `GameAPI.actionPerformed(action)`

Notifie qu'une action a été effectuée.

- **Points**: 2
- **Paramètre**: `action` (string) - Le nom de l'action
- **Quand l'utiliser**: Pour les petites actions répétitives

```javascript
GameAPI.actionPerformed("Saut");
GameAPI.actionPerformed("Clic correct");
```

#### `GameAPI.itemCollected(item)`

Notifie qu'un objet a été collecté.

- **Points**: 10
- **Paramètre**: `item` (string) - Le nom de l'objet
- **Quand l'utiliser**: Quand le joueur collecte un objet

```javascript
GameAPI.itemCollected("étoile");
GameAPI.itemCollected("pièce");
GameAPI.itemCollected("gemme");
```

## 🎯 Barème des points

Un jeu signale ce qui s'est passé, il n'envoie pas de points : c'est l'application qui décide de ce que vaut chaque événement. Le barème est défini à un seul endroit, `shared/protocol.ts`.

| Événement              | Points | Payé au plus, par manche | Usage recommandé                                   |
| ---------------------- | ------ | ------------------------ | -------------------------------------------------- |
| `GAME_STARTED`         | 0      | —                        | Début d'une manche (le lancement est payé à part)  |
| `ACTION_PERFORMED`     | 2      | 15 fois                  | Petites actions répétitives                        |
| `ITEM_COLLECTED`       | 10     | 5 fois                   | Collecte d'objets                                  |
| `LEVEL_COMPLETED`      | 20     | 5 niveaux différents     | Fin de niveau                                      |
| `ACHIEVEMENT_UNLOCKED` | 30     | 2 succès différents      | Succès débloqué                                    |
| `GAME_COMPLETED`       | 50     | 1 fois                   | Victoire finale                                    |

Une **manche** commence à `GAME_STARTED` et se termine à `GAME_COMPLETED`. Dans une manche, un événement n'est payé que le nombre de fois indiqué : au-delà il est ignoré, sans erreur. Un niveau déjà payé ne l'est pas une seconde fois s'il est rejoué, et une fin de partie ne rapporte rien si la manche n'a rien rapporté d'autre. Une manche vaut donc au plus 230 points, quel que soit le jeu.

L'ouverture d'un jeu rapporte 5 points (`START_BONUS`), crédités une seule fois par l'application.

## 💡 Exemples pratiques

### Exemple 1: Jeu de collecte

```javascript
// Initialisation du jeu
let score = 0;

// Collecter des pièces
function collectCoin() {
  score += 10;
  GameAPI.itemCollected("pièce");
  updateScoreDisplay();
}

// Terminer un niveau
function finishLevel(levelNumber) {
  GameAPI.levelCompleted(levelNumber);
  if (levelNumber === 10) {
    GameAPI.achievementUnlocked("Maître de la collecte");
  }
}

// Gagner le jeu
function winGame() {
  GameAPI.gameCompleted();
  showVictoryScreen();
}
```

### Exemple 2: Jeu éducatif

```javascript
// Bonne réponse
function correctAnswer() {
  GameAPI.actionPerformed("Réponse correcte");
  questionsCorrect++;

  if (questionsCorrect === 5) {
    GameAPI.achievementUnlocked("5 bonnes réponses d'affilée");
  }
}

// Trouver une lettre
function letterFound(letter) {
  GameAPI.itemCollected(`lettre ${letter}`);
}

// Compléter un mot
function wordCompleted(word) {
  GameAPI.levelCompleted(currentWordIndex);
}
```

### Exemple 3: Jeu d'arcade

```javascript
// Détruire un ennemi
function enemyDestroyed() {
  GameAPI.actionPerformed("Ennemi vaincu");
  enemiesDefeated++;

  if (enemiesDefeated >= 50) {
    GameAPI.achievementUnlocked("Guerrier invincible");
  }
}

// Boss battu
function bossDefeated() {
  GameAPI.levelCompleted(currentLevel);
  GameAPI.achievementUnlocked(`Boss du niveau ${currentLevel} vaincu`);
}
```

## 🎨 Bonnes pratiques

### 1. Équilibrage des points

- **Fréquentes**: Actions répétitives = peu de points (2-5)
- **Moyennes**: Objectifs intermédiaires = points moyens (10-20)
- **Rares**: Succès importants = beaucoup de points (30-50+)

### 2. Feedback ludique

```javascript
// Bon ✅
function collectStar() {
  showSparkles();
  playSound("collect");
  GameAPI.itemCollected("étoile");
}

// À éviter ❌
function collectStar() {
  GameAPI.itemCollected("étoile"); // Sans feedback visuel
}
```

### 3. Noms descriptifs

```javascript
// Bon ✅
GameAPI.achievementUnlocked("Première victoire sans erreur");
GameAPI.itemCollected("clé dorée du château");

// À éviter ❌
GameAPI.achievementUnlocked("Achievement 1");
GameAPI.itemCollected("item");
```

### 4. Ne pas abuser des points

```javascript
// Bon ✅
function mouseMove() {
  // Pas de points pour un simple mouvement de souris
  updateCursor();
}

// À éviter ❌
function mouseMove() {
  GameAPI.actionPerformed("Mouvement"); // Trop fréquent!
}
```

## 🔧 Débogage

### Activer les logs

L'API affiche automatiquement des logs dans la console:

```
🎮 Game API chargée et prête à l'emploi!
🎮 Game Event envoyé: ITEM_COLLECTED { item: 'étoile' }
```

### Tester votre intégration

1. Ouvrez la console du navigateur (F12)
2. Lancez votre jeu
3. Vérifiez que les messages apparaissent
4. Vérifiez que les notifications de points s'affichent
5. Vérifiez que le compteur de points augmente

## 🎵 Sons et animations

Le système gère automatiquement:

- **Sons**: Différents sons selon le type d'événement
- **Notifications**: Popup animée avec le nombre de points
- **Affichage**: Mise à jour en temps réel du compteur

Vous n'avez rien à faire, tout est géré automatiquement! 🎉

## 🔒 Sécurité

L'API vérifie automatiquement:

- Que les messages viennent du même domaine
- Que la structure des messages est valide
- Que les événements sont reconnus

## 📝 Types d'événements disponibles

```typescript
type GameEvent =
  | "GAME_STARTED"
  | "GAME_COMPLETED"
  | "LEVEL_COMPLETED"
  | "ACHIEVEMENT_UNLOCKED"
  | "ACTION_PERFORMED"
  | "ITEM_COLLECTED";
```

## ❓ FAQ

**Q: Puis-je attribuer des points négatifs?**
R: Non, un jeu n'envoie pas de points : il signale des événements, qui valent tous zéro ou plus.

**Q: Y a-t-il une limite de points?**
R: Non, les points peuvent augmenter indéfiniment.

**Q: Les points sont-ils partagés entre les jeux?**
R: Oui! Les points sont attribués au joueur, peu importe le jeu.

**Q: Que se passe-t-il si j'envoie trop de messages?**
R: Rien de grave : au-delà du maximum par manche, les événements ne rapportent plus de points.

**Q: Puis-je personnaliser les points par événement?**
R: Non, le barème est le même pour tous les jeux. Pour le faire évoluer, modifiez `EVENT_POINTS` dans `shared/protocol.ts`.

## 🚀 Pour aller plus loin

Pour une implémentation complète, lisez un jeu existant, par exemple `games/memoire.html`. Un nouveau jeu se déclare dans `shared/catalog.ts` sous l'id de son fichier (`games/<id>.html`), puis `bun run previews` génère sa preview.

---

**Bon développement! 🎮✨**
