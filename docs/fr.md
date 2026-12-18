# Rehlko

Générateurs Rehlko (ex-Kohler, Oncue) : état, batterie, heures de marche

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Rehlko** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et connectez-vous avec l'email et le mot de passe de votre compte Rehlko (celui de l'application mobile Rehlko, ex-Kohler Oncue). Vous pouvez changer l'intervalle de rafraîchissement (10 minutes par défaut ; le cloud Rehlko ne se met à jour que toutes les quelques minutes). Le bouton **Tester le compte Rehlko** vérifie la connexion. L'intégration ne fait que lire les données : elle ne démarre ni n'arrête jamais un générateur. La connexion passe par le cloud Rehlko : le générateur doit donc être en ligne dans l'application Rehlko.

## Utilisation

Ouvrez l'onglet **Découverte** : chaque générateur de votre compte apparaît comme un appareil. Il expose l'état du moteur et la source d'énergie (réseau ou générateur), un indicateur _En marche_, la charge (W et %), les tensions de la batterie, du réseau et du générateur, le régime moteur, la pression d'huile, les températures (dans votre unité), les heures de fonctionnement et de marche, ainsi que les dates du dernier fonctionnement, de la maintenance et du prochain essai. Un capteur que votre modèle ne remonte pas reste vide.

## Scènes et tableaux de bord

- **Déclencheurs** : _Générateur démarré_, _Générateur arrêté_ et _Source d'énergie changée_ (par exemple quand la maison passe du réseau au générateur pendant une coupure). Chacun peut être limité à un générateur et expose l'état du moteur et la source d'énergie comme variables.
- **Action** : _Rafraîchir un générateur_ le lit tout de suite et renvoie s'il est en marche, l'état du moteur et la source d'énergie.
- **Widget** : _Générateurs_ affiche l'état du moteur et la source d'énergie de chaque générateur, avec un bouton de rafraîchissement.

## Aide

Une question, un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-rehlko/issues).
