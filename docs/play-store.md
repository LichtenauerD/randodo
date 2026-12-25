# Randodo sur Google Play : ce qu'il faut savoir et remplir

Dernière vérification : 25 décembre 2026. Les règles de Google changent souvent : revérifier les points datés avant l'envoi.

## Compte développeur

- Compte **personnel** au nom de Dorian Lichtenauer (25 USD une fois, vérification d'identité par Google).
- Compte personnel créé après le 13 novembre 2023 : avant la mise en ligne publique, **test fermé avec au moins 12 testeurs inscrits pendant 14 jours d'affilée**, puis demande d'accès à la production (questions sur le test). Prévoir 15 à 20 testeurs (des amis avec un téléphone Android), car un testeur qui se désinscrit fait recompter.
- **Statut de commerçant (trader)** : déclarer **non-commerçant**. Randodo est un projet personnel, gratuit, sans publicité, sans achat intégré, sans revenu. Conséquence : ni adresse ni téléphone affichés sur la fiche. Déclaration obligatoire à la création du compte (comptes existants : avant le 1er février 2027).
- Si un jour l'appli devient payante, affiche de la publicité ou rapporte de l'argent : changer le statut en **commerçant**. Avec un compte personnel, Google affiche alors l'adresse et le téléphone dans le monde entier (à partir du 1er mars 2027). Solution à ce moment-là : micro-entreprise avec une adresse de domiciliation, ou compte organisation. Changer aussi les fournisseurs de données (voir plus bas).
- Adresse e-mail publique du développeur : d@dlichtenauer.fr. Site : https://randodo.dlichtenauer.fr

## Fiche de l'appli

- Nom : Randodo. Catégorie : Voyages et infos locales (ou Santé et remise en forme).
- Pas de nom, logo ou capture d'autres marques (Komoot, AllTrails…) dans la fiche ; ne pas laisser croire à un partenariat.
- Règles de confidentialité : https://randodo.dlichtenauer.fr/confidentialite
- Suppression des données (lien demandé dans la section Sécurité des données) : https://randodo.dlichtenauer.fr/suppression-des-donnees
- Accès à l'appli : tout est utilisable sans compte ni identifiant.
- Publicité : aucune.
- Public cible : 13 ans et plus (pas d'appli pour enfants, donc pas de programme Familles). La communauté demande l'accord d'un parent avant 15 ans.
- Classification du contenu (questionnaire IARC) : pas de violence, pas de contenu sexuel, pas de jeux d'argent ; **les utilisateurs peuvent interagir et partager du contenu** (communauté), **localisation partagée : non** (la position n'est montrée à personne).

## Sécurité des données (formulaire Data safety)

Données chiffrées en transit : oui. Possibilité de demander la suppression : oui (lien ci-dessus). Aucune donnée partagée avec des tiers au sens de Google (les envois aux services de cartes et de temps de route se font à la demande de l'utilisateur).

| Type de données (Google) | Collectée | Facultative | Usage | Remarque |
|---|---|---|---|---|
| Informations personnelles > Nom | oui | oui | Fonctionnement de l'appli | Prénom, seulement pour la communauté et les messages |
| Position > Position approximative | oui | oui | Fonctionnement de l'appli | Traitement éphémère : point de départ arrondi à 100 m envoyé au calcul du temps de route |
| Activité dans l'appli > Autres contenus générés par l'utilisateur | oui | oui | Fonctionnement de l'appli | Randos partagées, commentaires, messages, signalements |
| Activité dans l'appli > Autres actions | oui | oui | Fonctionnement de l'appli | Lieux cochés et grade (communauté) |
| Infos et performances de l'appli > Diagnostics | oui | oui | Fonctionnement de l'appli | Version et modèle de navigateur joints aux messages |
| Appareil ou autres identifiants | oui | oui | Fonctionnement de l'appli, Statistiques | Identifiant tiré au hasard pour la communauté ; identifiant anonyme du compteur (désactivable) |

Code de transfert : copie des données gardée 72 h au plus, à la demande de l'utilisateur (déjà couvert par les lignes ci-dessus).

## Règles sur les contenus des utilisateurs (UGC)

Faites dans la version 1.18 :
- conditions d'utilisation à accepter (case à cocher) avant de rejoindre la communauté ou de partager ;
- bouton « Signaler » sur chaque rando partagée et chaque profil ;
- « Masquer ce membre » (blocage sur le téléphone), réaffichable dans Réglages ;
- conditions qui définissent et interdisent les contenus inacceptables, dont l'exploitation d'enfants.

À faire par Dorian : lire les signalements (onglet Retours de la feuille, messages commençant par « SIGNALEMENT ») et retirer les contenus en cause dans l'onglet Randos.

## Appli Android (TWA)

- Construite avec Bubblewrap à partir de https://randodo.dlichtenauer.fr/app/manifest.webmanifest.
- Cible : Android 16 (niveau d'API 36), exigé pour toute nouvelle appli depuis le 31 août 2026.
- Permissions : localisation précise et approximative au premier plan seulement (délégation à Chrome). Pas de localisation en arrière-plan, pas de notifications.
- Digital Asset Links : fichier /.well-known/assetlinks.json servi par le Worker Cloudflare, avec l'empreinte SHA-256 de la clé de signature de Google Play (Play Console > Intégrité de l'appli).
- Avant l'envoi : test sur un téléphone Android ou l'émulateur, puis le **rapport de pré-lancement** de la Play Console (tests automatiques sur de vrais appareils) sur la piste de test interne.

## Données et cartes : limites d'usage

Tant que Randodo reste gratuit et sans publicité, les services utilisés sont dans leurs règles. Avant toute version payante ou avec publicité, remplacer : Open-Meteo (gratuit seulement hors usage commercial), le serveur public OSRM (démonstration), les tuiles tile.openstreetmap.org (pas d'usage intensif), les serveurs Overpass publics. Les tuiles Waymarked Trails ne sont plus utilisées (réservées aux applis open source).
