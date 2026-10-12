# 🏗️ Architecture du système de state

## Vue d'ensemble

Le système utilise **une seule source de vérité** pour gérer tous les utilisateurs et leurs points via un store centralisé dans le localStorage.

## 📦 Store centralisé (`src/store/usersStore.ts`)

### Structure du localStorage

```typescript
// Tous les utilisateurs avec leurs points
localStorage['game-lena-users'] = {
  "lena": { id: "lena", name: "Léna", avatar: "🦄", color: "#FF69B4", points: 150 },
  "noah": { id: "noah", name: "Noah", avatar: "🚀", color: "#4169E1", points: 80 },
  ...
}

// ID de l'utilisateur actuellement sélectionné
localStorage['game-lena-selected-user-id'] = "lena"

// Chemin de retour pour la navigation
localStorage['game-lena-return-path'] = "/games"
```

### Fonctions principales

| Fonction                          | Description                                             |
| --------------------------------- | ------------------------------------------------------- |
| `loadAllUsers()`                  | Charge tous les utilisateurs depuis localStorage        |
| `saveAllUsers(users)`             | Sauvegarde tous les utilisateurs (source unique)        |
| `loadUser(userId)`                | Charge un utilisateur spécifique                        |
| `saveUser(user)`                  | Sauvegarde un utilisateur (met à jour le store complet) |
| `addPointsToUser(userId, points)` | Ajoute des points et sauvegarde automatiquement         |
| `getAllUsersArray()`              | Retourne tous les utilisateurs sous forme de tableau    |
| `getSelectedUser()`               | Charge l'utilisateur sélectionné                        |
| `setSelectedUserId(userId)`       | Définit l'ID de l'utilisateur sélectionné               |

### Event de synchronisation

Quand le store est modifié, un event `usersStoreUpdated` est dispatché pour notifier tous les composants.

```typescript
window.dispatchEvent(new Event("usersStoreUpdated"));
```

## 🎯 Context API (`src/context/UserContext.tsx`)

Le UserContext est une **interface légère** au-dessus du store centralisé.

### État géré

```typescript
interface UserContextType {
  selectedUser: User | null; // Utilisateur actuellement sélectionné
  setSelectedUser: (user) => void; // Sélectionner un utilisateur
  returnPath: string | null; // Chemin de retour pour navigation
  setReturnPath: (path) => void; // Définir le chemin de retour
  refreshUser: () => void; // Recharger l'utilisateur depuis le store
}
```

### Fonctionnement

1. **Initialisation**: Charge l'utilisateur sélectionné depuis le store
2. **setSelectedUser**: Sauvegarde l'ID dans le store
3. **Synchronisation**: Écoute `usersStoreUpdated` et `storage` events

Le contexte ne crédite pas de points : c'est le rôle de `src/store/progress.ts`.

## ⭐ Progression (`src/store/progress.ts`)

Seul point d'entrée pour créditer des points. Il met à jour les stores concernés et notifie l'interface.

| Fonction                                         | Description                                                                 |
| ------------------------------------------------ | --------------------------------------------------------------------------- |
| `awardPoints(userId, points, { reason, gameId })` | Crédite le joueur et dispatch `pointsEarned` pour les notifications. Avec un `gameId`, les points comptent aussi pour les défis de la semaine et s'ajoutent à la partie en cours dans l'historique |
| `startGameSession(userId, gameId)`               | Enregistre la partie (historique, défis) et crédite le bonus de lancement   |

```typescript
// Exemple d'utilisation
awardPoints(user.id, 10, { reason: "Lettre trouvée", gameId: game.id });
```

Ce que vaut un événement de jeu est défini dans `shared/protocol.ts`, la liste des jeux dans `shared/catalog.ts`.

## 🎣 Hook `useUsersWithPoints`

Hook simple pour obtenir tous les utilisateurs avec leurs points à jour.

```typescript
const users = useUsersWithPoints();
// users = [{ id: "lena", points: 150, ... }, ...]
```

### Fonctionnement

1. Initialise avec `getAllUsersArray()`
2. Écoute les events `usersStoreUpdated` et `storage`
3. Rafraîchit automatiquement quand le store change

## 🔄 Flux de données

### Quand un utilisateur gagne des points

```
Jeu (iframe)
  ↓ postMessage
GamePlayer.tsx (useGameMessages)
  ↓ parseGameMessage() + EVENT_POINTS   (shared/protocol.ts)
  ↓ awardPoints()
progress
  ↓ addPointsToUser()   + défis de la semaine, historique
usersStore
  ↓ saveAllUsers()
localStorage
  ↓ dispatch 'usersStoreUpdated'
Tous les composants écoutant le store
  ↓ refreshUser() / getAllUsersArray()
UI mis à jour partout
```

### Quand on sélectionne un utilisateur

```
UserSelectionPage
  ↓ handleSelectUser()
UserContext.setSelectedUser()
  ↓ setSelectedUserId()
localStorage['game-lena-selected-user-id']
  ↓ setSelectedUserState()
État local mis à jour
```

## ✅ Avantages de cette architecture

### 1. Source unique de vérité

- Tous les utilisateurs stockés au même endroit
- Plus de risque d'incohérence entre différents stores
- Facile à déboguer (un seul endroit à regarder)

### 2. Synchronisation automatique

- Les composants écoutent le store
- Mise à jour automatique quand les données changent
- Fonctionne même avec plusieurs onglets ouverts

### 3. Code simple et maintenable

- Logique centralisée dans `usersStore.ts`
- Composants légers qui utilisent le store
- Pas de logique complexe de synchronisation

### 4. Performance

- Les composants ne se re-rendent que quand le store change
- Pas de polling ou de vérifications répétées
- Event-driven architecture

### 5. Testabilité

- Store séparé du contexte React
- Fonctions pures faciles à tester
- Pas de dépendances circulaires

## 🐛 Debugging

### Voir le contenu du store

```javascript
// Dans la console du navigateur
JSON.parse(localStorage.getItem("game-lena-users"));
localStorage.getItem("game-lena-selected-user-id");
```

### Réinitialiser les points

```javascript
import { resetAllPoints } from "./store/usersStore";
resetAllPoints(); // Remet tous les points à 0
```

### Forcer un rafraîchissement

```javascript
window.dispatchEvent(new Event("usersStoreUpdated"));
```

## 📝 Règles à suivre

### ✅ DO

- Toujours utiliser les fonctions du store pour modifier les données
- Écouter `usersStoreUpdated` pour les mises à jour automatiques
- Utiliser `useUser()` pour accéder à l'utilisateur sélectionné
- Utiliser `useUsersWithPoints()` pour lister tous les utilisateurs

### ❌ DON'T

- Ne jamais modifier `localStorage` directement
- Ne pas dupliquer les données utilisateur ailleurs
- Ne pas créer de nouveaux stores pour les points
- Ne pas gérer la synchronisation manuellement

## 🔮 Extensions futures possibles

- Ajout de statistiques par jeu (temps joué, meilleures performances)
- Système de badges et achievements
- Historique des points gagnés
- Export/import des profils utilisateurs
- Système de sauvegarde dans le cloud
