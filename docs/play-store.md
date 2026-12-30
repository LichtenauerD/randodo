# Randodo sur Google Play : ce qu'il faut savoir et remplir

Dernière vérification : 30 décembre 2026. Détail écran par écran : docs/play/formulaires.md ; textes et images de la fiche : docs/play/fiche.md ; construction et signature : docs/play/android.md. Les règles de Google changent souvent : revérifier les points datés avant l'envoi.

## Compte développeur

- Compte **personnel** au nom de Dorian Lichtenauer (25 USD une fois, vérification d'identité par Google).
- Compte personnel créé après le 13 novembre 2023 : avant la mise en ligne publique, **test fermé avec au moins 12 testeurs inscrits pendant 14 jours d'affilée**, puis demande d'accès à la production (questions sur le test). Prévoir 15 à 20 testeurs (des amis avec un téléphone Android), car un testeur qui se désinscrit fait recompter.
- **Statut de commerçant (trader)** : déclarer **non-commerçant**. Randodo est un projet personnel, gratuit, sans publicité, sans achat intégré, sans revenu. Conséquence : ni adresse ni téléphone affichés sur la fiche. Déclaration obligatoire à la création du compte (comptes existants : avant le 1er février 2027).
- Si un jour l'appli devient payante, affiche de la publicité ou rapporte de l'argent : changer le statut en **commerçant**. Avec un compte personnel, Google affiche alors l'adresse et le téléphone dans le monde entier (à partir du 1er mars 2027). Solution à ce moment-là : micro-entreprise avec une adresse de domiciliation, ou compte organisation. Changer aussi les fournisseurs de données (voir plus bas).
- Adresse e-mail publique du développeur : d@dlichtenauer.fr. Site : https://randodo.dlichtenauer.fr

## Fiche de l'appli

- Nom : « Randodo : randonnée et cartes ». Catégorie : Cartes et navigation.
- Pas de nom, logo ou capture d'autres marques (Komoot, AllTrails…) dans la fiche ; ne pas laisser croire à un partenariat.
- Règles de confidentialité : https://randodo.dlichtenauer.fr/confidentialite
- Suppression des données (lien demandé dans la section Sécurité des données) : https://randodo.dlichtenauer.fr/suppression-des-donnees
- Accès à l'appli : tout est utilisable sans compte ni identifiant.
- Publicité : aucune.
- Public cible : 16-17 ans et 18 ans et plus (pas d'appli pour enfants, donc pas de programme Familles). La communauté est réservée aux 15 ans et plus, sans exception (âge du consentement numérique en France).
- Classification du contenu (questionnaire IARC) : pas de violence, pas de contenu sexuel, pas de jeux d'argent ; **les utilisateurs peuvent interagir et partager du contenu** (cordées, avis publics avec photos, bravos), **localisation partagée : non** (la position de l'utilisateur n'est montrée à personne ; un avis montre le lieu de la rando, choisi par l'utilisateur, après coup).

## Sécurité des données (formulaire Data safety)

Réponses complètes, type de données par type de données : docs/play/formulaires.md, § 2.7. Elles suivent docs/rgpd/carte-des-donnees.md. Changements par rapport à la version du 25 décembre : position approximative arrondie à environ 3 km² (et non plus 100 m), position exacte déclarée (tuiles de carte), recherche déclarée (Photon), messages sans prénom, journal d'identification d'un an (adresse IP, obligation légale), position et recherche déclarées « partagées » par prudence.

Données de la communauté stockées dans l'Union européenne (bases Cloudflare D1 en juridiction UE). Suppression dans l'appli : Réglages, Communauté, Quitter la communauté (tout est effacé du serveur aussitôt, sauf le journal d'identification gardé un an comme la loi l'impose). Export : Télécharger mes données en ligne.

## Règles sur les contenus des utilisateurs (UGC)

Faites dans les versions 1.18 et 1.19 :
- conditions d'utilisation à accepter (case à cocher) avant de créer un profil ou de partager, redemandées quand elles changent (le serveur refuse toute publication sans la dernière version) ;
- bouton « Signaler » sur chaque sortie, avis, photo et profil ;
- « Masquer ce membre » (blocage sur le téléphone), réaffichable dans Réglages ;
- masquage automatique : photo signalée pour une personne reconnaissable ou un contenu sexuel dès le premier signalement, tout contenu signalé par trois membres ;
- outil de modération dans l'appli (Réglages, Modération, visible du seul modérateur) : retirer avec un motif montré à l'auteur, laisser en ligne, exclure un membre ;
- photos réencodées sur le téléphone (métadonnées retirées), refusées par le serveur si elles en contiennent ;
- limites par jour (sorties, photos, signalements, bravos, inscriptions) ;
- conditions qui définissent et interdisent les contenus inacceptables, dont l'exploitation d'enfants.

Ajouts de la 3.0.1 : motif et fondement envoyés à l'auteur à chaque retrait (art. 17 DSA), suivi de ses signalements par le signaleur dans l'appli, journal d'identification des contributions (art. 6 LCEN), interrupteur ESPACE_PUBLIC pour fermer avis et photos publics sans toucher aux cordées.

À faire par Dorian : les signalements se traitent dans l'appli (Réglages, Modération). Pour être prévenu, redéployer le script Google durci (apps-script/Code.gs) avec la propriété NOTIFY_KEY : il ajoute une ligne au texte fixe, sans donnée personnelle, dans l'onglet « Avis » de la feuille ; activer ensuite dans la feuille : Outils, Règles de notification, « Des modifications sont apportées », par e-mail, immédiatement.

Pas d'analyse automatique des photos contre les images pédocriminelles connues : l'outil gratuit de Cloudflare ne fonctionne qu'avec des photos stockées dans R2, qui demande d'enregistrer une carte bancaire. À envisager si la communauté grandit.

## Appli Android (TWA)

- Construite avec Bubblewrap à partir de https://randodo.dlichtenauer.fr/app/manifest.webmanifest.
- Cible : Android 16 (niveau d'API 36), exigé pour toute nouvelle appli depuis le 31 août 2026.
- Permissions : localisation précise et approximative au premier plan seulement (délégation à Chrome). Pas de localisation en arrière-plan, pas de notifications.
- Digital Asset Links : fichier /.well-known/assetlinks.json servi par le Worker Cloudflare. Il contient l'empreinte de la clé d'importation (vérifié par l'API de Google le 30/12/2026 : « linked: true ») ; ajouter celle de la clé de signature de Google Play après le premier envoi (Play Console > Intégrité de l'appli).
- Avant l'envoi : test sur un téléphone Android ou l'émulateur, puis le **rapport de pré-lancement** de la Play Console (tests automatiques sur de vrais appareils) sur la piste de test interne.

## Données et cartes : limites d'usage

Tant que Randodo reste gratuit et sans publicité, les services utilisés sont dans leurs règles (détail et sources : docs/juridique/licences.md). Avant toute version payante ou avec publicité, remplacer : Open-Meteo (gratuit seulement hors usage commercial), le serveur public OSRM (démonstration), les tuiles tile.openstreetmap.org (pas d'usage intensif), les serveurs Overpass publics. Les tuiles Waymarked Trails ne sont plus utilisées (réservées aux applis open source).
