# Réponses aux formulaires de la Play Console, dans l'ordre des écrans

Préparées le 30 décembre 2026 pour Randodo 3.0.1 (fr.dlichtenauer.randodo, code de version 1). Chaque réponse sur les données correspond à docs/rgpd/carte-des-donnees.md, établie en lisant le code. Si tu changes une réponse ici, change aussi la carte et la politique de confidentialité.

Règle suivie partout : en cas de doute, déclarer plus plutôt que moins. Une déclaration trop large ne coûte rien ; une déclaration trop étroite est une infraction aux règles de Google.

Les cases d'acceptation (règlement des développeurs, lois américaines sur l'exportation, conditions de Play App Signing) sont des contrats : c'est à toi de les lire et de les cocher, je ne l'ai pas fait.

---

## 0. Création du compte développeur (avant l'appli)

| Question | Réponse | Pourquoi |
|---|---|---|
| Type de compte | Personnel | Projet de particulier, sans entreprise |
| Statut de commerçant (trader, DSA) | **Non-commerçant** | Appli gratuite, sans publicité, sans achat, sans revenu. Conséquence : ni adresse ni téléphone affichés. À changer si l'appli rapporte un jour de l'argent (voir docs/play-store.md). |
| E-mail public du développeur | d@dlichtenauer.fr | Déjà publié dans les mentions légales |
| Site web | https://randodo.dlichtenauer.fr | |
| Téléphone | Celui que Google demande pour la vérification (non affiché pour un non-commerçant) | |

Vérification d'identité : Google demande une pièce d'identité et parfois une preuve d'appareil Android. Prévoir le OnePlus.

## 1. Créer l'application

| Champ | Réponse |
|---|---|
| Nom de l'appli | Randodo : randonnée et cartes |
| Langue par défaut | Français (France) – fr-FR |
| Appli ou jeu | Appli |
| Gratuite ou payante | Gratuite (définitif : une appli gratuite ne peut plus devenir payante) |
| Déclarations | À lire et cocher toi-même |

## 2. Tableau de bord, « Configurer votre application » (Règles, Contenu de l'appli)

### 2.1 Règles de confidentialité
URL : `https://randodo.dlichtenauer.fr/confidentialite`

### 2.2 Accès à l'application
« Toutes les fonctionnalités de mon application sont disponibles sans restriction d'accès particulière. » Aucun identifiant à fournir aux testeurs de Google : la communauté se crée avec un pseudo, sans mot de passe.

### 2.3 Annonces
« Non, mon application ne contient pas d'annonces. »

### 2.4 Classification du contenu (questionnaire IARC)
- E-mail de contact : d@dlichtenauer.fr
- Catégorie : « Toutes les autres types d'applications » (ni jeu, ni réseau social : l'échange entre membres est secondaire).
- Violence, peur, sexualité, langage grossier, substances contrôlées, humour cru : **Non** partout.
- Jeux d'argent, simulation de jeux d'argent : **Non**.
- « Les utilisateurs peuvent-ils interagir ou échanger du contenu ? » **Oui** (cordées, avis publics avec photos, bravos, commentaires).
- « L'appli partage-t-elle la position actuelle de l'utilisateur avec d'autres utilisateurs ? » **Non** : un avis montre le lieu de la rando, choisi par l'utilisateur, après la sortie ; la position GPS n'est jamais montrée à personne.
- « Achats de biens numériques ? » **Non**.
- « Navigateur web ou moteur de recherche ? » **Non**.
- La classification (PEGI en Europe) est calculée par l'IARC à partir de ces réponses ; je ne la prédis pas. La mention « Les utilisateurs interagissent » est attendue.

### 2.5 Public cible et contenu
- Tranches d'âge : **16 à 17 ans** et **18 ans et plus**. Ne pas cocher 13-15 ni moins de 13 ans.
- « L'appli pourrait-elle attirer les enfants ? » **Non** (pas de personnage enfantin au premier plan dans la fiche, pas de jeu ; Didou est une mascotte de randonneur).
- Pourquoi 16 ans et plus alors que la communauté est ouverte dès 15 ans : la communauté suit l'âge du consentement numérique en France (15 ans, art. 45 loi Informatique et Libertés) ; le public visé par l'appli reste adulte. Déclarer 13-15 ans ferait entrer l'appli dans les contrôles renforcés de Google sur les mineurs sans bénéfice.

### 2.6 Applications d'actualités
**Non**.

### 2.7 Sécurité des données (formulaire Data safety)

**Écran « Collecte et sécurité des données »**
| Question | Réponse |
|---|---|
| Votre application collecte-t-elle ou partage-t-elle des données utilisateur de types obligatoires ? | **Oui** |
| Toutes les données collectées sont-elles chiffrées en transit ? | **Oui** (HTTPS partout, HSTS) |
| Votre application permet-elle de créer un compte ? | **Oui, autre méthode** : profil communauté facultatif, identifié par une clé gardée sur le téléphone, sans e-mail ni mot de passe |
| Lien pour demander la suppression du compte | `https://randodo.dlichtenauer.fr/suppression-des-donnees` |
| Les utilisateurs peuvent-ils demander la suppression de certaines données sans supprimer leur compte ? | **Oui** (supprimer une sortie, une photo, un avis ; couper le compteur anonyme ; quitter une cordée) |

**Écran « Types de données »** : cocher exactement ceux-ci.

| Catégorie Google > type | Collectée | Partagée | Traitement éphémère | Obligatoire ou facultative | Finalités | Ce que c'est dans Randodo |
|---|---|---|---|---|---|---|
| Position > Position approximative | Oui | **Oui** | Oui | Facultative | Fonctionnement de l'appli | Point de départ arrondi à environ 3 km² envoyé au calcul du temps de route (OSRM) ; zone envoyée à Overpass pour les lieux et arrêts autour |
| Position > Position exacte | Oui | **Oui** | Oui | Facultative | Fonctionnement de l'appli | Quand la carte suit « Ma position » ou le guidage, les tuiles demandées aux serveurs de cartes révèlent la position à quelques centaines de mètres ; coordonnées du lieu d'une sortie partagée |
| Informations personnelles > Nom | Oui | Non | Non | Facultative | Fonctionnement de l'appli, Gestion du compte | Pseudo du profil communauté |
| Photos et vidéos > Photos | Oui | Non | Non | Facultative | Fonctionnement de l'appli | Photos jointes à un avis public, réencodées sans métadonnées |
| Messages > Autres messages dans l'appli | Oui | Non | Non | Facultative | Fonctionnement de l'appli | Messages « Un souci, une idée ? » envoyés à l'éditeur |
| Activité dans l'appli > Historique des recherches dans l'appli | Oui | **Oui** | Oui | Facultative | Fonctionnement de l'appli | Texte tapé dans la recherche de lieux, envoyé au service Photon |
| Activité dans l'appli > Autres contenus générés par l'utilisateur | Oui | Non | Non | Facultative | Fonctionnement de l'appli ; Prévention des fraudes, sécurité et conformité | Sorties partagées, avis, état du sentier, commentaires, signalements |
| Activité dans l'appli > Autres actions | Oui | Non | Non | Facultative | Fonctionnement de l'appli | Lieux cochés, grade, cordées, bravos |
| Infos et performances de l'appli > Diagnostics | Oui | Non | Non | Facultative | Fonctionnement de l'appli | Version de l'appli et type d'appareil joints à un message |
| Appareil ou autres identifiants | Oui | Non | Non | **Obligatoire** | Fonctionnement de l'appli ; Données analytiques ; Gestion du compte ; Prévention des fraudes, sécurité et conformité | Identifiant anonyme du compteur (actif par défaut, désactivable) ; empreinte de la clé du profil ; adresse IP du journal d'identification (1 an, obligation légale) |

Ne pas cocher : informations financières, santé et forme physique, contacts, agenda, e-mails, SMS, fichiers et documents (les GPX importés restent sur le téléphone), audio, vidéos, historique de navigation web, applis installées, identifiant publicitaire.

Pourquoi « partagée : oui » pour la position et la recherche : ces données partent du téléphone directement vers des services tiers (serveurs de cartes, OSRM, Overpass, Photon) qui ne sont pas des sous-traitants liés par contrat à l'éditeur. L'exception de Google pour une « action de l'utilisateur » pourrait s'appliquer, mais elle est discutable pour l'affichage automatique des tuiles ; déclarer le partage est la lecture prudente.

**Écran « Pratiques de sécurité »** : chiffrement en transit, oui ; suppression sur demande, oui ; examen de sécurité indépendant, non (ne pas cocher le badge).

### 2.8 Applications gouvernementales
**Non**.

### 2.9 Fonctionnalités financières
« Mon application ne propose aucune fonctionnalité financière. »

### 2.10 Applications de santé (obligatoire pour toutes les applis)
Cocher **« Activité et forme physique »** et rien d'autre. Raison : le guidage suit une randonnée (chrono, distance, dénivelé). Randodo ne lit aucune donnée de santé, n'utilise pas Health Connect, ne demande aucune autorisation de capteur corporel. Cocher « aucune fonctionnalité de santé » serait défendable, mais Google pourrait considérer le suivi d'une sortie comme une fonction d'activité physique ; la déclaration prudente ne crée aucune obligation nouvelle (politique de confidentialité et avertissements déjà en place).

### 2.11 Identifiant publicitaire
« Non, mon application n'utilise pas d'identifiant publicitaire. » (Vérifié : le paquet ne demande pas l'autorisation AD_ID.)

### 2.12 Autorisations sensibles
Aucune déclaration à faire : pas de localisation en arrière-plan, pas d'accès aux photos (sélecteur du système), pas de service au premier plan, pas d'alarme exacte, pas de SMS ni de journal d'appels.

## 3. Paramètres de la fiche (Croissance, Présence sur le Play Store, Paramètres de la fiche)

| Champ | Réponse |
|---|---|
| Catégorie | **Cartes et navigation** (l'usage principal : choisir et suivre un tracé). Variante acceptable : Voyages et infos locales |
| Tags | Ceux que Google propose autour de randonnée, cartes, plein air (5 au plus) |
| E-mail | d@dlichtenauer.fr |
| Site web | https://randodo.dlichtenauer.fr |
| Téléphone | Vide |
| Promotion externe | Laisser décoché |

## 4. Fiche principale
Textes et images : docs/play/fiche.md et ce dossier.

## 5. Pays et régions
Conseil prudent : **France, Belgique, Luxembourg, Suisse** au départ (appli en français, lieux en France, Allemagne et Suisse, textes légaux écrits pour le droit français et européen). Ajouter l'Allemagne ensuite si tu veux, sans changement juridique (même droit européen). Éviter une diffusion mondiale : elle ferait entrer des droits que les textes ne couvrent pas (États-Unis, Royaume-Uni, etc.).

## 6. Test fermé (obligatoire pour un compte personnel)
- Piste : Test fermé, liste de testeurs par adresses e-mail (ou un groupe Google).
- Au moins **12 testeurs inscrits pendant 14 jours d'affilée** avant de demander l'accès à la production. Viser 15 à 20 : un testeur qui se désinscrit ne compte plus.
- Message aux amis : docs/play/testeurs.md.
- Après les 14 jours, Google pose des questions sur le test (comment tu as recruté, ce que les retours ont changé) : répondre honnêtement, une ou deux phrases par question.

## 7. Intégrité de l'appli (Play App Signing)
Accepter Play App Signing (proposé à la première mise en ligne d'un AAB). Ensuite : copier l'empreinte SHA-256 de la **clé de signature de l'appli** (Configuration, Intégrité de l'appli, Signature de l'appli) et l'ajouter dans site/assetlinks.json, à côté de celle de la clé d'importation (procédure : docs/play/android.md).
