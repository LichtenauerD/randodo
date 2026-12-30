# Carte réelle des données de Randodo

Établie le 30 décembre 2026 **en lisant le code** (dossiers `js/`, `cloudflare/`, `sw.js`) et les réglages du compte Cloudflare (script `randodo`, bases D1, KV), pas les textes publiés. Version de l'appli : 3.0.1. Responsable du traitement : Dorian Lichtenauer, particulier.

Repères : « téléphone » = stockage du navigateur ou de l'appli Android (WebView Chrome) ; « serveur » = Worker Cloudflare `randodo` ; DB = base D1 `randodo` (juridiction `eu`, vérifiée) ; PHOTOS = base D1 `randodo-photos` (juridiction `eu`, vérifiée) ; KV = espace KV `TRANSFER` (réparti dans le monde, chiffré).

## 1. Ce qui reste sur le téléphone (l'éditeur n'y a pas accès)

| Donnée | Pourquoi | Base légale | Où | Durée | Qui y accède |
|---|---|---|---|---|---|
| Prénom ou pseudo saisi à l'accueil (`randodo.pseudo`) | Saluer, préremplir le profil communauté si on en crée un | Exécution du service demandé ; traceur strictement nécessaire (art. 82 loi Informatique et Libertés) | localStorage | Jusqu'à effacement par l'utilisateur | Utilisateur seul |
| Historique des sorties, lieux cochés, envies, notes, traces GPX, réglages, point de départ choisi | Fonctions de l'appli (historique, Conquête, hors ligne) | Idem | localStorage et IndexedDB (`kv`) | Idem | Utilisateur seul |
| Cache hors ligne (fichiers de l'appli, tuiles de carte déjà vues, réponses Overpass, temps de route 30 j, météo 30 min) | Marcher hors réseau, limiter les appels | Idem | Cache du service worker, IndexedDB | Remplacé à chaque version ; tuiles et réponses selon leur âge | Utilisateur seul |
| Clé d'appareil du profil communauté (si profil créé) | S'authentifier auprès du serveur, sans mot de passe | Idem (traceur d'authentification) | localStorage | Jusqu'à « Quitter la communauté » ou effacement | Utilisateur seul (le serveur n'en garde qu'une empreinte) |
| Identifiant anonyme du compteur (`randodo.anon`) | Mesure d'audience propre à l'éditeur | Exemption de consentement CNIL « mesure d'audience » (voir § 5) | localStorage | Renouvelé tous les 365 jours au plus, jamais prolongé | Utilisateur ; empreinte côté serveur |
| Liste des membres masqués | Ne plus voir un membre (exigence Google Play sur le contenu des utilisateurs) | Exécution du service | localStorage | Jusqu'à « démasquer » ou effacement | Utilisateur seul |
| Position GPS | « Ma position », guidage, point de départ de la recherche | Exécution du service demandé, autorisation du système | Mémoire vive seulement (jamais enregistrée, sauf le point de départ choisi, s'il l'est par l'utilisateur) | Le temps de l'usage | Utilisateur seul ; voir § 3 pour le seul envoi (temps de route, arrondi) |

## 2. Ce qui part vers le serveur de Randodo (Cloudflare, bases dans l'UE)

| Donnée | Pourquoi | Base légale | Où | Durée (appliquée par le code) | Qui y accède |
|---|---|---|---|---|---|
| **Profil communauté** : pseudo, empreinte de la clé, identifiant public (autre empreinte, 12 car.), dates de création et dernière visite, version des conditions acceptées, grade, nombre et liste des lieux du catalogue faits | Cordées, avis, progression partagée | Consentement (case cochée, profil facultatif) et exécution des conditions | DB `members` | Effacé à la demande (`DELETE /api/me`) ; effacement automatique après **2 ans sans visite** (tâche quotidienne `purge`, 3 h 17 UTC) | L'utilisateur ; membres de ses cordées (pseudo, grade, lieux) ; tout le monde pour le pseudo et le grade s'il publie un avis public ; l'éditeur (base) |
| **Cordées** : nom, code d'invitation, chef, membres, dates d'arrivée | Groupes privés entre amis | Consentement, exécution | DB `cordees`, `cordee_members` | Tant que la cordée a des membres ; départ = ligne effacée ; chef parti = cordée passée au plus ancien | Membres de la cordée |
| **Sorties partagées** : date, lieu, coordonnées du lieu, titre, distance, dénivelé, durée, niveau, note, commentaire (1 000 car.), état du sentier, choix « cordées » ou « public », bravos | Montrer ses sorties à ses cordées ou à tous | Consentement, sortie par sortie | DB `sorties` | Jusqu'à suppression par l'auteur, départ de la communauté ou purge de 2 ans | Cordées (si « cordées ») ; tout le monde (si « public ») ; l'éditeur |
| **Photos d'avis publics** (3 au plus par sortie, 1 280 px, vignette 480 px) | Illustrer un avis public | Consentement | Fichiers : PHOTOS `blobs` ; fiche : DB `photos` | Comme la sortie ; une sortie qui n'est plus publique perd ses photos | Tout le monde ; l'éditeur |
| Métadonnées des photos | — | — | **Refusées** : réencodées sur le téléphone, et le serveur rejette tout JPEG contenant un bloc EXIF/XMP (APP1), IPTC (APP13) ou un commentaire (COM) | — | — |
| **Bravos** | Réagir à une sortie | Consentement | DB `bravos` | Comme la sortie ou le profil | Le nombre est public ; le détail sert à éviter les doublons |
| **Signalements** : contenu visé, auteur visé, motif, précisions (600 car.), identifiant du signaleur, date, décision | Modération (LCEN, DSA, conditions) | Obligation légale (art. 6.1.c RGPD : art. 6 LCEN et art. 16-17 DSA) et intérêt légitime | DB `reports` | **1 an** (purge) ; effacés avec le profil de l'auteur visé | L'éditeur (modération) |
| **Journal d'identification des contributions** (profil, cordée, sortie partagée, photo) : identifiant du contenu, opération (création, modification, suppression), date, identifiant public, pseudo, adresse IP et protocole de l'auteur | Obligation de l'hébergeur de conserver les données permettant d'identifier l'auteur d'un contenu (art. 6 LCEN, décret n° 2021-1362) ; remis seulement sur réquisition judiciaire | Obligation légale (art. 6.1.c) | DB `idlog` | **1 an**, puis effacement automatique (purge) | Personne en temps normal ; l'éditeur sur réquisition de l'autorité judiciaire |
| **Messages « Un souci, une idée ? »** : texte, version de l'appli, type d'appareil (système et navigateur), date | Corriger l'appli | Intérêt légitime | DB `messages` | **1 an** (purge), ou supprimé dès lecture par l'éditeur | L'éditeur |
| **Compteur anonyme** : empreinte (SHA-256 tronquée) d'un identifiant tiré au hasard, « solo » ou « profil », jour de première et dernière visite | Savoir combien de personnes utilisent l'appli | Intérêt légitime, exemption de consentement CNIL (§ 5) ; opposition : interrupteur dans Réglages (ligne effacée aussitôt, `DELETE /api/ping`) | DB `pings` | **395 jours après la dernière visite** ; identifiant renouvelé chaque année : 25 mois au plus au total | L'éditeur (totaux seulement dans l'appli) |
| **Codes de transfert** : copie des données du téléphone (historique, traces, envies, prénom, clé de profil) | Passer d'une adresse ou d'un téléphone à l'autre | Demande de l'utilisateur (exécution) | KV `TRANSFER`, **chiffré AES-256-GCM** avec une clé tirée du code et d'un secret serveur ; ni code ni contenu en clair | **72 h** (expiration Cloudflare), effacé dès la récupération | Celui qui a le code |
| Compteurs d'abus par membre et par jour | Limiter les abus | Intérêt légitime | DB `usage` | **2 jours** | Serveur |
| Adresse IP pour les limites par minute | Freiner les robots (création de profil, messages, compteur, transfert, entrée dans une cordée) | Intérêt légitime | Mémoire du limiteur Cloudflare (non enregistrée par l'éditeur) | 60 secondes | Serveur |
| Idées de la semaine | Contenu éditorial | — (aucune donnée de l'utilisateur) | Lu par le serveur dans la feuille Google de l'éditeur, gardé 6 h en cache | — | — |

## 3. Ce que le téléphone envoie directement à d'autres services

Chaque appel transmet l'adresse IP, le type de navigateur, l'en-tête Referer (`https://randodo.dlichtenauer.fr/`) et la demande ci-dessous. L'éditeur ne reçoit rien de ces échanges.

| Service (pays) | Ce qui est demandé | Quand |
|---|---|---|
| OpenTopoMap (Allemagne), tile.openstreetmap.org (OSM Foundation, Royaume-Uni), IGN Géoplateforme (France), swisstopo (Suisse) | Tuiles de la zone affichée : quand la carte suit l'utilisateur (« Ma position », guidage), elles révèlent où il se trouve, à la précision d'une tuile | Carte affichée, selon le fond choisi ; tuiles déjà vues servies par le cache |
| Overpass : overpass-api.de (Allemagne), overpass.kumi.systems, overpass.private.coffee | Sentiers et lieux d'une zone ; arrêts de transport autour d'un départ | Lieu sans rando précalculée, appui long, « En train ou en bus » |
| Open-Meteo (Suisse) | Coordonnées du départ d'une rando (prévisions) ; points d'une trace importée sans altitude (altitudes) | Fiche de rando ; import GPX |
| OSRM, serveur public de la FOSSGIS (Allemagne) | Point de départ choisi, **arrondi sur une grille de 0,02° (environ 2,2 × 1,5 km, plus de 3 km² : position « approximative » au sens de Google)**, et les lieux du catalogue à 260 km | Recherche guidée, une fois par point de départ et par mois |
| Photon, komoot (Allemagne) | Texte tapé pour chercher une commune ou un lieu | Recherche |
| **Wikimedia (États-Unis)** : Wikipédia, Wikidata, Commons | Photos et description de lieux OpenStreetMap hors catalogue | **Plus aucun appel direct depuis la 3.0.1** : ces demandes passent par le serveur de Randodo (`/api/wm`), qui les relaie sans l'adresse IP ni l'identité du téléphone |
| Liens externes (Komoot, AllTrails, Visorando, Waymarked Trails, Google Maps, Plans, moteur de recherche, Organic Maps) | Ouverture d'une page | Seulement si l'utilisateur touche le lien |
| Téléphone (112, Rega 1414) | Appel d'urgence | Bouton SOS, par l'appli téléphone |

## 4. Ce que voient les intermédiaires techniques

| Qui | Quoi | Durée | Contrat |
|---|---|---|---|
| Cloudflare, Inc. (sous-traitant) | Toutes les requêtes vers randodo.dlichtenauer.fr : IP, date, adresse, navigateur ; contenu chiffré des bases | Journaux internes selon Cloudflare ; **aucun journal activé par l'éditeur** (Workers Logs, Logpush et consommateurs de journaux désactivés, vérifié le 30/12/2026) | Accord de traitement de données (DPA) de Cloudflare, intégré aux conditions d'utilisation ; certification Data Privacy Framework revendiquée par Cloudflare (voir docs/juridique/sources.md) |
| GitHub, Inc. | Rien du visiteur : les fichiers de l'appli sont lus chez GitHub Pages par le serveur Cloudflare, pas par le téléphone | — | — |
| Google (feuille de l'éditeur) | Idées de la semaine (contenu de l'éditeur) ; avis « nouveau message » ou « nouveau signalement » au texte fixe, **sans donnée personnelle** | — | Compte Google personnel : pas d'accord de sous-traitance, d'où la règle de n'y envoyer aucune donnée d'utilisateur. Reste à nettoyer : voir docs/rgpd/a-supprimer.md |

## 5. Points de conformité vérifiés dans le code

- **Aucun cookie** ; pas de SDK tiers d'audience, de publicité ni de suivi. Le stockage local est strictement nécessaire au service demandé (art. 82 loi Informatique et Libertés, exemptions listées par la CNIL).
- **Compteur anonyme** dans les conditions d'exemption de la CNIL : finalité limitée à la mesure d'audience pour l'éditeur seul, statistiques agrégées, pas de recoupement avec le profil, pas de transmission à un tiers, traceur de 13 mois au plus non prolongé, données gardées 25 mois au plus, information et opposition dans Réglages.
- **Cloudflare Web Analytics** est activé sur la zone `dlichtenauer.fr` en mode « hors visiteurs de l'UE » (réglage de la zone du portfolio, hors périmètre de Randodo) : aucun script n'apparaît dans les pages de Randodo (vérifié), et la politique de sécurité du contenu (CSP) bloquerait de toute façon un script injecté. À désactiver ou à exclure pour randodo.dlichtenauer.fr : voir le bilan.
- **Durées** appliquées chaque nuit par `purge()` : profils 2 ans sans visite, signalements, messages et journal d'identification 1 an, compteur 395 jours, compteurs d'abus 2 jours, photos orphelines. Codes de transfert : 72 h par Cloudflare.
