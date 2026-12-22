# Graille : conception

Statut : validé par l'utilisateur le 2026-12-22. Les points marqués (Claude) sont des choix de Claude.

## But

En sortie entre potes (ciné, bowling), trouver vite où manger pas cher autour de soi, à Toulouse et alentours, grâce aux promos encore valables aujourd'hui.

**Échec même si ça marche techniquement :** une offre expirée, ou valable seulement à Paris, présentée comme sûre.

## Contraintes

- 100 % gratuit, un seul utilisateur.
- S'installe avec un lien (« Ajouter à l'écran d'accueil »), s'ouvre en plein écran, sans barre de navigateur. Ne doit pas ressembler à un site.
- Interface d'abord, vraies offres ensuite.

## Approches étudiées

| Approche | Avantage | Inconvénient |
|---|---|---|
| **Appli web installable (choisie par l'utilisateur)** | Gratuite, iPhone et Android, se met à jour seule | Absente des stores |
| APK Android | Appli classique | Android seulement |
| Appli iPhone native | Appli classique | À réinstaller tous les 7 jours sans compte payant |

Recherche du matin : dans le cloud (Claude, sans objection de l'utilisateur), pour fonctionner PC éteint. L'autre option, le PC avec un navigateur connecté, verrait peut-être plus de posts mais exige un PC allumé et risque un blocage du compte Instagram.

## Écrans

1. **Offres** (accueil) : offres confirmées autour de la position, les plus proches d'abord. Chaque carte : photo, offre, resto, distance, prix avant et après, date de fin.
2. **À vérifier** : offres sans date de fin ou sans ville claire, avec la date du post et la raison du doute.
3. **Restos** : tous les fast-foods et pizzerias autour, avec ou sans offre.
4. **Fiche resto** : offres en premier, puis la carte avec prix et photos, l'adresse, les horaires connus, un bouton itinéraire.
5. **Fiche offre** : ce qu'il faut acheter, ce qu'on obtient, prix, conditions, dates, bouton « Voir la source » nommé selon l'origine (TikTok, Instagram, YouTube, X, site).

Communs aux listes :
- Lieu : bouton GPS, ou recherche parmi les communes, cinémas et bowlings du secteur (Claude).
- Rayon réglable de 1 à 15 km, 10 par défaut (Claude).
- Filtres : Tout, Burger, Kebab, Tacos, Pizza, Crousty, Autres.
- Le lieu, le rayon et le filtre choisis sont retenus sur le téléphone (Claude).
- Barre d'onglets en bas, à portée de pouce ; le bouton retour du téléphone ferme les fiches (Claude).

## Règles de fiabilité

Une offre est **confirmée** seulement si les trois conditions sont vraies :
1. la source est identifiée et son lien s'ouvre ;
2. elle vaut à Toulouse ou alentours : resto local, ville citée, ou offre nationale où le resto de Toulouse participe ;
3. elle est encore valable : date de fin non dépassée, ou offre affichée le matin même sur la page officielle.

Sinon :
- validité ou ville incertaine : « À vérifier » ;
- date de fin dépassée, ou offre réservée à une autre ville : supprimée ;
- post sans date de fin de plus de 30 jours : supprimé (Claude).

L'appli recontrôle la date de fin à chaque ouverture : une offre qui se termine disparaît même si la mise à jour du matin a échoué. L'heure de la dernière mise à jour est toujours visible, avec une alerte au-delà de 36 h (Claude).

## Données

- **Restos** : OpenStreetMap, 35 km autour du centre de Toulouse. Mention « © les contributeurs d'OpenStreetMap » obligatoire dans l'appli.
- **Offres** : un fichier produit chaque matin, avant 7 h.
- **Cartes et photos** : d'abord les restos en promo et les grandes chaînes. Une carte porte sa source et sa date. Sans carte trouvée, la fiche le dit et n'invente aucun prix.
- **Photos** : image du post ou du resto si elle est accessible ; sinon une illustration par type de plat, signalée comme illustration.

## Technique (Claude)

- HTML, CSS et JavaScript simples, sans framework ni dépendance. Données dans des fichiers JSON.
- Hébergement gratuit GitHub Pages : l'utilisateur crée le compte. Le dépôt est public, sans donnée personnelle. La position GPS ne quitte pas le téléphone.
- Sans réseau, l'appli affiche les dernières données reçues.
- Tests automatiques sur le calcul de distance, les filtres et les règles d'expiration.
- Les textes venant des réseaux sociaux sont affichés comme du texte brut, et les liens limités à `https`.

## Étapes

1. **Interface** avec les vrais restos et des offres d'exemple marquées « EXEMPLE ». Vérifiée au format téléphone.
2. **Installation** : mise en ligne sur GitHub Pages, puis essai sur le téléphone (plein écran, GPS).
3. **Vraies offres** : essai de la recherche cloud, contrôle des résultats à la main, puis passage en automatique chaque matin. Les exemples sont supprimés.

L'étape 3 est la plus incertaine : la tâche cloud n'est pas encore testée, et Instagram et TikTok limitent l'accès public. Elle consomme le quota de l'abonnement Claude.

## Hors projet

Comptes, avis, commande en ligne, notifications, autres villes, publication sur un store.
