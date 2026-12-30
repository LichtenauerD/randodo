# Licences et conditions des services utilisés par Randodo

Vérifié le 30 décembre 2026, à partir du code (js/config.js, js/places.js, data/photos.js, vendor/). Les conditions des services gratuits peuvent changer sans préavis : les relire avant toute version payante, avec publicité, ou si l'appli prend beaucoup d'utilisateurs.

## Ce qui est en règle

| Élément | Licence ou conditions | Ce que fait Randodo | Source (consultée le 30/12/2026) |
|---|---|---|---|
| Données OpenStreetMap (lieux, sentiers, tracés, GPX) | ODbL, crédit « © contributeurs OpenStreetMap » et mention de la licence | Crédit sur la carte, désormais relié à la page de copyright d'OSM ; mention ODbL dans Réglages, Sources, et dans les mentions légales ; licence écrite dans chaque GPX exporté | https://www.openstreetmap.org/copyright |
| Tuiles tile.openstreetmap.org (fond « Plan ») | Politique d'usage OSMF : crédit visible sur la carte, pas de téléchargement en masse ni de « carte hors ligne », respect du cache, Referer exact pour un site, usage intensif interdit | Crédit visible en bas à droite ; aucun préchargement (seules les tuiles déjà vues restent dans le cache du téléphone, 2 500 au plus) ; l'appli Android est une TWA, donc du trafic web avec un Referer exact | https://operations.osmfoundation.org/policies/tiles/ |
| Tuiles OpenTopoMap (fond « Rando », par défaut) | CC BY-SA, toujours citer opentopomap.org ; prévenir l'équipe pour un « gros projet » | Crédit « style © OpenTopoMap (CC-BY-SA) », désormais relié à opentopomap.org | https://wiki.openstreetmap.org/wiki/OpenTopoMap (renvoie à opentopomap.org/about) |
| Plan IGN (data.geopf.fr) | Données IGN gratuites sous licence ouverte Etalab 2.0, crédit de la source | Crédit « © IGN » | https://www.ign.fr/files/default/2024-05/DP-IGN-operateur-data.pdf |
| IGN 1:25 000 (SCAN 25) | Licence restreinte, payante pour un usage numérique grand public | Désactivé par défaut ; seulement si l'utilisateur colle sa propre clé, sous sa responsabilité (texte dans Réglages) | https://geoservices.ign.fr/ressources_documentaires/Espace_documentaire/CGU-ressourcesgeoportail.pdf |
| Carte nationale swisstopo (wmts.geo.admin.ch) | Usage libre pour tout usage, mention de la source obligatoire ; prévenir geo.admin.ch si l'usage dépasse les limites | Crédit « © swisstopo » | https://www.swisstopo.admin.ch/en/conditions-geodata et https://www.geo.admin.ch/en/general-terms-of-use-fsdi |
| Photos des lieux (234, Wikimedia Commons) | CC BY, CC BY-SA, CC0 ou domaine public selon la photo | Chaque photo a son auteur, sa licence et le lien vers sa page Commons, affichés sur la fiche du lieu (vérifié : aucune entrée sans crédit ni lien) | data/photos.js |
| Photos et extraits Wikipédia chargés à la volée | Licence de chaque fichier ; textes CC BY-SA | Crédit et lien vers la page d'origine sur la fiche ; passage par le relais du serveur, sans modifier les images | js/places.js |
| Police Barlow Semi Condensed | SIL Open Font License 1.1 | Fichier OFL.txt livré avec la police | vendor/fonts/OFL.txt |
| Leaflet 1.9.4 | BSD 2 clauses | Fichier LICENSE livré | vendor/leaflet/LICENSE |
| Open-Meteo (météo) | Gratuit pour un usage non commercial, CC BY 4.0 | Crédit dans Sources ; Randodo est gratuit et sans publicité | voir docs/juridique/sources.md |
| Serveur OSRM de démonstration | Usage non commercial, 1 requête par seconde au plus | Une requête à la demande, espacée d'au moins 1,1 s | voir docs/juridique/sources.md |
| Waymarked Trails | Tuiles réservées aux applis libres | Tuiles retirées ; seuls des liens vers le site restent | js/config.js |

## Risques qui restent (aucun n'est une infraction aujourd'hui)

1. **Services publics gratuits sans garantie.** Photon (recherche de lieux) : le mainteneur rappelle que le serveur public est surtout fait pour la démonstration et les essais, et qu'un usage excessif est ralenti ou banni (https://github.com/komoot/photon). Overpass (lieux autour de soi) : des administrateurs d'OSM estiment que les serveurs publics servent d'abord aux contributeurs d'OSM, pas aux applis (forum OSM, https://community.openstreetmap.org/t/traversence-our-overpass-requests-get-406-what-we-did-wrong-what-weve-changed-and-a-question/150369). Ce n'est pas une règle écrite, mais si Randodo grossit, ces deux services peuvent couper l'accès. Conséquence : recherche ou lieux voisins en panne, pas de risque juridique.
2. **OpenTopoMap demande d'être prévenu pour un « gros projet ».** Un message court à l'équipe (adresse sur opentopomap.org/about) avant la sortie publique est prudent. Je ne l'ai pas envoyé, la consigne l'interdit.
3. **Cache des tuiles.** Les tuiles sont chargées sans CORS (réponses opaques), donc l'appli ne peut pas lire leurs en-têtes de cache. La politique d'OSM demande dans ce cas de les garder au moins 7 jours, ce que fait l'appli (jusqu'à 2 500 tuiles, les plus anciennes effacées). Elle ne les redemande pas ensuite : une tuile ancienne peut rester affichée. Conforme à la lettre ; à revoir si OSM précise la règle.
4. **Captures de la fiche Google Play.** Une photo sous CC BY-SA dans une capture d'écran oblige à créditer l'auteur. Les captures prévues utilisent donc une photo du domaine public ou CC0, et le crédit OpenStreetMap reste visible sur les captures de carte.

## Marques « Randodo » et « Didou » : recherche non faite

Les bases officielles n'ont pas pu être consultées d'ici : TMview (EUIPO) refuse les requêtes automatiques (« Request Rejected »), la recherche de data.inpi.fr ne s'affiche qu'avec JavaScript, et Claude in Chrome n'était pas joignable. Je n'ai pas contourné ces protections. Une recherche web ne remplace pas une recherche d'antériorité : je n'en tire aucune conclusion.

À faire toi-même, 15 minutes, gratuit :
- INPI : https://data.inpi.fr, onglet Marques, chercher « Randodo », puis « Didou », puis les formes proches (« Rando Dodo », « Randodo's »).
- EUIPO et offices nationaux d'Europe : https://www.tmdn.org/tmview/ (TMview), recherche par nom.
- Monde : https://branddb.wipo.int (Global Brand Database de l'OMPI).
- Classes à regarder en priorité : 9 (applications, logiciels), 42 (services en ligne), 39 (organisation de randonnées), 41 (divertissement, guides), 25 (vêtements, pour « Didou » seulement si tu vends un jour des produits).
- Si une marque identique ou très proche existe dans les classes 9 ou 42 : ne pas publier sous ce nom avant d'en parler à un conseil en propriété industrielle. Si rien n'apparaît, Randodo peut sortir tel quel ; un dépôt INPI (190 € pour une classe, 40 € par classe en plus, tarif à vérifier sur inpi.fr) protège le nom mais n'est pas obligatoire.
