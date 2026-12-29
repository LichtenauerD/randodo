# Randodo

Choisir une randonnée simplement, puis la suivre sans réseau. Version 1.5.5.

## Mise en ligne (dix minutes, comme tes carnets)

1. Sur GitHub, crée un dépôt public nommé `randodo`.
2. Dans le dépôt : **Add file > Upload files**, puis glisse **tout le contenu** du dossier `randodo` (les dossiers `js`, `css`, `data`, `vendor`, `icons`, `apps-script` et les fichiers à la racine). Valide avec **Commit changes**.
3. **Settings > Pages** : source **Deploy from a branch**, branche `main`, dossier `/ (root)`, puis **Save**.
4. Une à deux minutes plus tard, ouvre `https://lichtenauerd.github.io/randodo/` dans Safari, puis **Partager > Sur l'écran d'accueil**. L'icône est le dodo randonneur.

## Premier lancement : le diagnostic

L'appli a été testée sur des services simulés, pas sur les vrais serveurs. Avant toute chose, ouvre **Réglages > Lancer le diagnostic**. Chaque service passe au vert ou au rouge. **Copier le rapport** te donne un texte à me renvoyer si une ligne est rouge.

## La communauté (serveur Randodo)

Depuis la version 1.19, la communauté tourne sur le Worker Cloudflare `randodo` (`cloudflare/worker.js` et `cloudflare/api.js`), avec deux bases D1 créées dans la juridiction UE : `randodo` (profils, cordées, sorties partagées, avis, bravos, signalements ; schéma dans `cloudflare/schema.sql`) et `randodo-photos` (fichiers des photos ; `cloudflare/schema-photos.sql`). Variables du Worker : `ADMINS` (identifiant public du modérateur), `SCRIPT_URL` (feuille de veille) et le secret `TRANSFER_SECRET` (chiffrement des codes de transfert). Ménage quotidien à 3 h 17 UTC (profils sans visite depuis deux ans, signalements et messages de plus d'un an, compteur anonyme 13 mois après la dernière visite).

- **Cordées** : groupes privés, rejoints avec un code de 6 caractères ou le lien `https://randodo.dlichtenauer.fr/?cordee=CODE`. 50 membres au plus, 10 cordées au plus par personne.
- **Avis publics** : une sortie publiée pour tout le monde, avec état du sentier et jusqu'à 3 photos, visible sur la fiche du lieu et dans l'onglet Communauté.
- **Modération** : Réglages, Modération (visible du seul modérateur). Une pastille rouge sur la roue signale ce qui attend.
- **Messages** « Un souci, une idée ? » : Réglages, Messages reçus (visible du seul modérateur), avec la fréquentation anonyme. Gardés un an sur le serveur, dans l'UE. La feuille Google ne reçoit qu'un avis « nouveau message » ou « nouveau signalement », sans contenu ni pseudo.

Depuis la version 2.0, le téléphone ne contacte plus du tout Google : messages, compteur anonyme et idées de la semaine passent par le serveur Randodo (`/api/messages`, `/api/ping`, `/api/idees`). La feuille Google (`apps-script/Code.gs`) sert encore à la veille (onglet Suggestions, lu par le serveur) et reçoit les avis sans donnée personnelle. Registre des traitements et procédure en cas de violation : `docs/rgpd/`.

En-têtes de sécurité posés par le Worker sur toutes les pages : CSP stricte (les scripts écrits dans une page sont autorisés par leur empreinte, calculée à chaque envoi), HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy.

## Les cinq onglets

- **Accueil.** Une phrase à compléter lance la recherche : point de départ, temps de route, ce que tu veux voir, niveau. En dessous, l'idée de la semaine, trois autres pistes, puis les idées lues ailleurs quand la veille en a trouvé.
- **Carte.** Les sites de la sélection apparaissent d'emblée, cerclés de jaune. En zoomant, tous les lieux d'OpenStreetMap s'ajoutent. Un appui sur une bulle ouvre la fiche : une proposition par niveau, les liens vers les plateformes, le balisage présent sur place. Un appui long sur la carte permet de partir de n'importe quel point.
- **Traces.** Les randonnées gardées sur le téléphone, et l'import d'un GPX venu de Komoot, AllTrails ou d'ailleurs.
- **Historique.** « Mes randos », « Cordées », « Communauté » (avis publics) et « Envies ».
- **Réglages.** Pseudo, communauté, sauvegarde, diagnostic, démonstration du guidage.

## Les fonds de carte

Le bouton en bas à droite de la carte ouvre le choix du fond.

- **Rando** (par défaut) : carte topographique OpenTopoMap, avec relief, courbes de niveau et sentiers. Couvre la France, l'Allemagne et la Suisse.
- **IGN** : le Plan IGN, en accès libre. France seulement.
- **Swisstopo** : la carte nationale suisse. Suisse seulement.
- **Plan** : la carte générale OpenStreetMap.
- **Itinéraires balisés** : une surcouche (Waymarked Trails) qui dessine les circuits balisés sur n'importe quel fond.
- **IGN 1:25 000** : la vraie carte de randonnée de l'IGN est en accès restreint. Le fond n'apparaît que si une clé d'accès Géoplateforme est saisie dans Réglages. Vérifie les conditions d'usage de la clé avant de la partager avec tes proches.

Si un fond ne répond pas, l'appli revient d'elle-même au plan général et te prévient. Le tracé est violet avec un liseré blanc et des flèches de sens de marche, pour rester lisible sur une carte chargée.

## Le pseudo et le profil communauté

Au premier lancement sur un téléphone, l'appli demande un prénom ou un pseudo. Rien ne quitte le téléphone tant que la personne ne crée pas de profil communauté. Le profil est lié à une clé tirée au hasard par le téléphone (le serveur n'en garde qu'une empreinte) ; le code de transfert et la sauvegarde la reprennent. Le pseudo, unique dans la communauté, se change dans Réglages.

## La recherche guidée

- **Temps de route.** Calculé par le service public OSRM depuis ton point de départ. S'il ne répond pas, l'appli l'estime à partir de la distance et l'indique par « environ ».
- **Lieux proposés.** Jusqu'à 1 h 30 de route : les sites de la sélection, plus les lieux notables d'OpenStreetMap des types cochés. Au-delà : les sites de la sélection seulement.
- **Niveau.** Les niveaux disponibles sont calculés pour les quatre premiers résultats. Pour les autres, ils s'affichent en ouvrant le lieu. Le niveau coché devient ton « envie du jour » sur la carte.

## Les suggestions

- **L'idée de la semaine et les trois autres.** Quatre sites de la sélection, de types différents, non encore faits, à portée de ton point de départ, tirés au sort chaque lundi. De novembre à avril, les sites d'altitude sont écartés.
- **Lu ailleurs.** Une appli hébergée sur GitHub ne peut pas lire elle-même les articles et les blogs. Cette rubrique, masquée tant qu'elle est vide, affiche donc l'onglet « Suggestions » de la feuille du groupe, une ligne par idée : semaine, titre, lieu, latitude, longitude, type, niveau, km, pourquoi, source, lien. Il peut être rempli chaque semaine par une tâche planifiée de Claude, ou à la main.

## D'où viennent les randonnées

Komoot et AllTrails n'ouvrent pas leurs itinéraires aux applis extérieures. Randodo s'appuie donc sur les données ouvertes :

- **Tracés calculés.** Pour chaque lieu, l'appli charge les sentiers dans un rayon de 5 km, repère les parkings, puis construit des boucles en privilégiant les sentiers balisés et en évitant les routes. Elle en garde une par niveau.
- **Circuits balisés.** Quand OpenStreetMap contient un circuit complet passant par le lieu, il est proposé tel quel, avec un lien vers sa trace sur Waymarked Trails.
- **Liens.** Les boutons Komoot, AllTrails, Visorando, Bergfex, Outdooractive et SuisseMobile ouvrent ces sites sur le lieu, pour les avis, les photos et les variantes.

Niveaux : facile jusqu'à 8 km et 300 m de montée, moyenne jusqu'à 15 km et 700 m, difficile au-delà. Durée : formule des panneaux de randonnée (4 km/h à plat, 300 m/h en montée, 500 m/h en descente).

## Limites à connaître

- **Tracés automatiques.** Une boucle calculée n'a été parcourue par personne. Elle suit des sentiers cartographiés, mais leur état réel n'est pas garanti. Regarde la trace avant de partir et croise avec une plateforme pour une sortie engagée.
- **Dénivelé approché.** Le modèle de terrain a une maille de 90 m : la montée est plutôt sous-estimée sur les reliefs découpés.
- **Guidage sur iPhone.** Une appli web ne suit le GPS que si elle est ouverte, écran allumé. L'appli empêche la mise en veille quand le téléphone le permet. Pour une longue sortie, le plus sûr reste d'envoyer aussi la trace dans Organic Maps (bouton « Trace GPX »).
- **Carte hors ligne.** Les tuiles ne sont pas téléchargées d'avance. Hors réseau, l'appli affiche la trace, les sentiers voisins dessinés par elle-même, et les portions de carte déjà consultées.
- **Liens directs Komoot et AllTrails.** Leur format n'a pas pu être confirmé. S'ils n'ouvrent pas la bonne page, décoche « Liens directs » dans Réglages : les boutons lanceront une recherche web limitée au site.
- **Coordonnées de la sélection.** Elles sont approchées et s'affinent toutes seules à la première consultation en ligne.

## Modifier sans toucher au code

Tout ce qui est réglable se trouve dans `js/config.js` : seuils des niveaux, rayon de recherche, distance d'alerte, serveurs de données, liens des plateformes, adresse du groupe. La sélection de sites est dans `data/sites.js`, une ligne par site.

## Sources

Lieux, sentiers et balisage : © contributeurs OpenStreetMap (ODbL). Photos : Wikimedia Commons et Wikipédia. Altitudes : Open-Meteo. Recherche : Photon. Fonds de carte : OpenTopoMap, IGN, swisstopo, OpenStreetMap, Waymarked Trails. Temps de route : OSRM. Carte : Leaflet. Police : Barlow Semi Condensed (SIL OFL).

## Photos des lieux (version 1.3.0)

Les photos locales vont dans le dossier `photos/`, avec une ligne par lieu dans `data/photos.js`. Elles remplacent les photos trouvées automatiquement, et leur crédit s'affiche sur la fiche du lieu. Le détail des règles est dans `photos/LISEZMOI.txt`.


## Version 3.0 (29 décembre 2026) : nouvelle interface

Même appli, mêmes données, nouvelle peau. La couche visuelle est dans `css/v3.css`, chargée après `css/app.css`, avec quelques gabarits revus (accueil, fiche, météo). L'interface 2.0 est gardée telle quelle dans la branche `sauvegarde-v2.0.1` : `git checkout main && git reset --hard sauvegarde-v2.0.1 && git push -f origin main` la remet en ligne.

- **Accueil** : ciel vivant (aube, jour, soir, nuit) calculé d'après le lever et le coucher du soleil au point de départ, date et heure utile du soleil, montagnes en plans, Didou sur le sentier jaune balise. La recherche chevauche le ciel ; l'idée de la semaine devient une grande carte façon App Store.
- **Verre** : barre d'onglets claire et translucide avec pastille sapin, recherche, boutons de carte et roue en verre, bulle d'info en haut façon Dynamic Island.
- **Carte** : bandeau des lieux visibles en bas, façon AllTrails (`js/nearby.js`) ; la bulle du lieu s'allume quand on fait défiler.
- **Fiche d'un lieu** : rangée d'actions façon Plans (Envie, Déjà faite, Partager, Y aller), gerbe de points sur le cœur.
- **Fiche de rando** : chiffres en tuiles, plaque allégée, bouton « Lancer la rando » jaune balise toujours sous le pouce, météo en dégradé selon le temps et arc du soleil (point jaune : départ au plus tard).
- **Mouvements** : la photo d'une carte s'envole jusqu'en tête de la fiche (transition de vue), feuilles à ressort, anneau de progression autour de Didou dans Conquête, petit retour tactile aux moments clés (`js/haptic.js`).

## Version 2.0 (29 décembre 2026)

- **Fiche d'un lieu** : grande photo en tête, nom par-dessus. **Tracé** toujours entier au-dessus de la fiche.
- **Heure limite de départ** : lever et coucher du soleil calculés sur le téléphone (`js/sun.js`), « pars au plus tard à… » pour rentrer de jour, et alerte de nuit pendant le guidage.
- **SOS** pendant le guidage : appel du 112 (Rega 1414 en Suisse) et position à donner aux secours.
- **Sans voiture** : arrêts de bus et gares proches du départ (OpenStreetMap, à la demande) et itinéraire en transports en commun.
- **Liens partagés** : aperçu avec le titre de la rando, ses chiffres, la photo du lieu et son crédit (le Worker complète l'en-tête de `/app/?lieu=…`).
- **Vie privée** : le téléphone ne contacte plus Google ; messages, compteur et idées passent par le serveur (UE). Codes de transfert chiffrés, CSP stricte, HSTS, limites de débit. Registre et procédure de violation dans `docs/rgpd/`.
- **Rapidité** : vignettes WebP (`tools/thumbs.py`), photos chargées à l'approche, fond de carte téléchargé seulement à l'ouverture de la carte.
- **Accessibilité** : 0 violation axe sur tous les écrans, fenêtres nommées, zoom autorisé, typographie française (espaces insécables, `tools/frtypo.py` pour les pages du site).
- **Administrateur** : Réglages, Messages reçus et fréquentation anonyme ; pastille rouge sur la roue quand quelque chose attend.
- Déploiement du Worker par l'API : garder `keep_bindings: ["secret_text"]` pour conserver `TRANSFER_SECRET`.

## Version 1.6

- **Conquête** (nouvel onglet) : grade de randonneur (10 paliers, de 0 à 200 lieux) avec un dodo qui évolue, progression par secteur (Vosges, Forêt-Noire, Jura, Suisse), carte peinte façon carte de jeu (forêts, prés, cultures, villes, ombrage du relief, lacs, rivières, vallées, contour de la zone) où chaque intercommunalité explorée passe en rouge pastel, lieux à cocher, téléchargement d'un secteur pour le hors ligne. Bouton « ? » : la liste des grades.
- **Premier lancement** : page de photos pour cocher les lieux déjà faits.
- **Météo** sur chaque rando, de J à J+7 : trois modèles (ECMWF, DWD, Météo-France) via Open-Meteo, au départ et au point haut.
- **230 lieux** dans la sélection (liste du patch note ajoutée), randos précalculées chaque semaine, 189 photos Wikimedia vérifiées et créditées.
- **Script du groupe** : il faut recoller `apps-script/Code.gs` dans la feuille (Extensions > Apps Script), puis **Déployer > Gérer les déploiements > modifier (crayon) > Version : Nouvelle version > Déployer**. L'adresse ne change pas. La feuille « Membres » gagne trois colonnes (grade, lieux, faits).
- Données régénérées sur GitHub : `.github/workflows/geo.yml` (cartes des secteurs), `photos.yml` (photos candidates, branche à part), `randos.yml` (chaque lundi).

### 1.7

- **Mode rando** (« Lancer la rando ») : chrono, kilomètres et montée restants, profil coloré selon la pente avec ta position, annonce des tronçons à venir (« 600 m de montée raide »), balise à suivre, et consigne aux intersections (« Dans 60 m, à gauche », vibration à l'approche).
- **Carnet de route** sur chaque fiche : les balises à suivre dans l'ordre, avec leurs distances, et la liste des intersections. De quoi marcher sans regarder le téléphone.
- **Partage** : « Envoyer à un pote » sur chaque rando, « Partager Randodo » dans Réglages. Le lien ouvre directement la rando ; dans le navigateur, une invitation propose d'installer l'appli.
- **Visite guidée** au premier lancement, commentée par le dodo, à revoir depuis Réglages.
- Idées de la semaine déjà faites grisées avec une coche ; Conquête : cocher un lieu ne renvoie plus en haut de la page.
