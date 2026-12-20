# FINDME

FINDME est un jeu de cache-cache multijoueur mobile : un hôte se cache, ses amis le recherchent et reçoivent des indices de proximité.

## Version actuelle

Le cœur jouable comprend :

- inscription et connexion e-mail avec session persistante ;
- création d'un salon classique avec code d'invitation ;
- rejointure d'un salon et liste des joueurs synchronisée ;
- démarrage réservé à l'hôte ;
- localisation avant-plan Android avec permission explicite ;
- positions arrondies avant synchronisation et indice de proximité ;
- fin de partie et écran de résultats.

Les coordonnées exactes ne sont jamais enregistrées : la position envoyée est arrondie à environ 100 mètres. La localisation s'arrête quand l'écran de partie est quitté.

## Lancer le projet

```bash
bun install
bun run start:web
```

Pour Expo Go sur Android :

```bash
bun start
```

Scanne le QR code avec Expo Go depuis le même réseau Wi-Fi. Le projet reste compatible avec le web pour le développement et le contrôle rapide.

## Base de données

Le projet utilise le Blink SDK déjà configuré dans `lib/blink.ts` et les tables Blink DB suivantes : `profiles`, `rooms`, `room_players`, `game_locations` et `game_results`. Les politiques d'accès exigent une session et limitent les écritures aux lignes de l'utilisateur ; les lectures de localisation passent par l'appartenance au salon.

La version actuelle ne dépend pas d'un serveur personnel ni d'une clé secrète mobile. Elle n'active pas la localisation en arrière-plan et ne publie rien automatiquement.

## Test Android recommandé

1. Créer deux comptes de test.
2. Ouvrir FINDME sur deux sessions Expo Go.
3. Avec le premier compte, créer une partie et partager le code.
4. Avec le second compte, rejoindre le code.
5. Démarrer la partie depuis le premier compte.
6. Autoriser le GPS sur les deux appareils et vérifier l'indice de proximité.
7. Appuyer sur « J'ai trouvé le joueur caché » depuis le chercheur.
8. Vérifier l'écran de résultats après validation par l'hôte.

Le test multijoueur réel nécessite deux sessions actives. Une seule session ne permet pas de prétendre que la synchronisation entre deux joueurs a été validée.

## Générer un build plus tard

Le projet est configuré pour les commandes Expo/EAS existantes dans `package.json`. Aucun build Android ni publication n'est lancé automatiquement par le développement.
