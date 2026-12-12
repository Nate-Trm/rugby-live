# RugbyLive — première base PWA

Cette archive contient le premier socle installable de RugbyLive :
- interface adaptée à l'iPhone ;
- thème clair/sombre ;
- navigation Accueil / Matchs / Classements / Favoris / Actus ;
- sélection des huit compétitions ;
- favoris enregistrés localement sur l'appareil ;
- cache hors-ligne de base.

## Ce qui n'est pas encore connecté
Les scores, calendriers, classements, fiches joueurs, actualités et notifications push ne sont pas encore alimentés par un service externe. Aucun résultat fictif n'est affiché.

## Installation sur iPhone
1. Héberger le contenu de ce dossier sur un site HTTPS (par exemple GitHub Pages).
2. Ouvrir l'adresse du site dans Safari sur l'iPhone.
3. Appuyer sur Partager, puis « Sur l'écran d'accueil ».
4. Activer « Ouvrir comme app web » si l'option apparaît.

## Données sportives
Une API rugby doit être choisie et sa clé conservée côté serveur (ne jamais mettre une clé secrète directement dans index.html).
La formule gratuite de rugbyAPI consultée lors de la préparation annonce 50 requêtes/jour et les fixtures à venir, les résultats récents et les classements de la saison. Les scores live immédiats, certains détails joueurs et les webhooks peuvent nécessiter une formule payante.
Site : https://rugbyapi.com/

## Notifications
Sur iOS/iPadOS 16.4 ou ultérieur, les notifications web push sont possibles pour une app web ajoutée à l'écran d'accueil. Elles demandent un service push côté serveur et une action explicite de l'utilisateur pour s'abonner. Voir :
https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers

## Déploiement gratuit
GitHub Pages peut héberger les fichiers statiques. Pour les données dynamiques, ajouter ensuite un petit proxy serveur/serverless afin de protéger la clé API.
