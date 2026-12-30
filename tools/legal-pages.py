# Génère les trois pages légales de randodo.dlichtenauer.fr avec un en-tête et un pied communs.
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from frtypo import frtypo
OUT = pathlib.Path(__file__).resolve().parent.parent / 'site'
DATE = '30 décembre 2026'
NAV = [('/mentions-legales', 'Mentions légales'), ('/confidentialite', 'Confidentialité'), ('/conditions', "Conditions d'utilisation")]

def page(slug, title, desc, body):
    nav = ''.join(f'<a href="{h}"{" aria-current=\"page\"" if h == slug else ""}>{t}</a>' for h, t in NAV)
    return f'''<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}, Randodo</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#173B2F">
<link rel="canonical" href="https://randodo.dlichtenauer.fr{slug}">
<link rel="icon" href="/app/icons/icon-192.png">
<link rel="stylesheet" href="/legal.css">
</head>
<body>
<header class="top"><div class="top-in">
  <a class="home" href="/"><img src="/app/icons/icon-192.png" alt="" width="34" height="34">Randodo</a>
  <nav aria-label="Informations légales"><a href="/app/">Ouvrir l'appli</a>{nav}</nav>
</div></header>
<main>
<h1>{title}</h1>
<p class="lead">Dernière mise à jour : {DATE}.</p>
{body}
</main>
<footer class="bottom"><div class="bottom-in">
  <p>Randodo, par Dorian Lichtenauer. Contact : <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a></p>
</div></footer>
</body>
</html>
'''

MENTIONS = '''
<h2>Éditeur</h2>
<p>Le site randodo.dlichtenauer.fr et l'application Randodo sont édités par <b>Dorian Lichtenauer</b>, particulier, à titre non professionnel. Randodo est gratuit, sans publicité, et ne vend rien.</p>
<p>Directeur de la publication : Dorian Lichtenauer.<br>Contact : <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a></p>
<p>Comme le permet l'article 1-1, II de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l'économie numérique, l'éditeur, qui agit à titre non professionnel, ne publie pas son adresse personnelle ni son numéro de téléphone. Ses éléments d'identification ont été communiqués à l'hébergeur.</p>

<h2>Hébergement</h2>
<div class="box"><address><b>Cloudflare, Inc.</b><br>101 Townsend Street, San Francisco, CA 94107, États-Unis<br>Téléphone : +1 650 319 8930<br><a href="https://www.cloudflare.com/" rel="noopener">cloudflare.com</a></address></div>
<p>Cloudflare sert le site et l'application, conserve les codes de transfert, et héberge les données de la communauté (profils, cordées, sorties partagées, avis et photos) dans des bases de données créées dans la juridiction Union européenne. Les fichiers du site sont publiés depuis GitHub Pages :</p>
<div class="box"><address><b>GitHub, Inc.</b><br>88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis<br>Téléphone : +1 877 448 4820<br><a href="https://pages.github.com/" rel="noopener">pages.github.com</a></address></div>
<p>Depuis le 29 décembre 2026, les messages envoyés depuis l'appli et le compteur anonyme sont eux aussi conservés par Cloudflare, dans la juridiction Union européenne, et l'appli ne contacte plus aucun service Google. Les messages reçus avant cette date restent, deux ans au plus, dans une feuille Google Sheets de l'éditeur :</p>
<div class="box"><address><b>Google Ireland Limited</b><br>Gordon House, Barrow Street, Dublin 4, Irlande<br>Téléphone : +353 1 543 1000</address></div>
<p>Le nom de domaine dlichtenauer.fr est enregistré auprès d'Infomaniak Network SA, Genève, Suisse.</p>

<h2>Propriété intellectuelle</h2>
<p>Le code, les textes, la sélection et la description des lieux, le personnage de Didou le dodo, le logo et les visuels de Randodo sont protégés par le droit d'auteur, © 2026 Dorian Lichtenauer. Toute reproduction, modification ou rediffusion, même partielle, est interdite sans son accord écrit.</p>
<p>Randodo utilise aussi des données et des contenus de tiers, chacun selon sa licence :</p>
<ul>
<li>Lieux, sentiers, balisage, limites administratives et tracés calculés : © contributeurs <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a>, licence ODbL. Les tracés dérivés de ces données, y compris les fichiers GPX exportés, restent sous licence ODbL.</li>
<li>Altitudes : Copernicus DEM GLO-30, © DLR e.V. 2010-2014 et © Airbus Defence and Space GmbH 2014-2018, fourni dans le cadre de COPERNICUS par l'Union européenne et l'ESA.</li>
<li>Occupation du sol (carte Conquête) : © ESA WorldCover project 2021, contient des données Copernicus Sentinel modifiées (2021) traitées par le consortium ESA WorldCover, licence CC BY 4.0.</li>
<li>Météo et altitude d'un point : données <a href="https://open-meteo.com/" rel="noopener">Open-Meteo.com</a>, licence CC BY 4.0.</li>
<li>Fonds de carte : OpenTopoMap (© contributeurs OpenStreetMap, SRTM, style © OpenTopoMap, CC BY-SA), OpenStreetMap, Plan IGN (© IGN, Licence Ouverte Etalab 2.0), carte nationale suisse (© swisstopo). Le fond IGN 1:25 000 n'apparaît qu'avec une clé d'accès personnelle saisie par l'utilisateur, sous la licence attachée à cette clé.</li>
<li>Photos : Wikimedia Commons et Wikipédia. L'auteur et la licence sont indiqués sous chaque photo, avec un lien vers sa page d'origine. Les photos ont été redimensionnées.@@CAPTURES@@</li>
</ul>
<p>Les noms Komoot, AllTrails, Waymarked Trails, Organic Maps et les autres services cités appartiennent à leurs propriétaires. Randodo n'est affilié à aucun d'eux.</p>

<h2>Logiciels libres</h2>
<ul>
<li>Leaflet 1.9.4, © 2010-2023 Volodymyr Agafonkin, © 2010-2011 CloudMade, licence BSD 2-Clause (<a href="/app/vendor/leaflet/LICENSE">texte de la licence</a>).</li>
<li>Police Barlow Semi Condensed, © 2017 The Barlow Project Authors, licence SIL Open Font License 1.1 (<a href="/app/vendor/fonts/OFL.txt">texte de la licence</a>).</li>
</ul>

<h2>Liens vers d'autres sites</h2>
<p>Randodo propose des liens vers des sites tiers (fiches de circuits, plateformes de randonnée, applications de navigation). L'éditeur ne contrôle pas ces sites et n'est pas responsable de leur contenu ni de leur traitement des données.</p>

<h2>Signaler un contenu</h2>
<p>Dans l'appli, chaque sortie, avis, photo et profil de la communauté a un bouton « Signaler ». Sans l'appli, tu peux signaler un contenu que tu estimes illicite ou contraire aux <a href="/conditions">conditions d'utilisation</a> en écrivant à <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a>. Indique où il se trouve (pseudo de l'auteur, lieu, date de la sortie), en quoi il pose problème, ton nom et ton adresse e-mail (sauf pour un contenu pédopornographique, qui peut être signalé anonymement), et confirme que ton signalement est fait de bonne foi. Les contenus manifestement illicites sont retirés dès que l'éditeur en a connaissance. Le point de contact pour les autorités et pour les utilisateurs, au sens du règlement européen sur les services numériques, est cette même adresse, en français ou en anglais.</p>

<h2>Point de contact</h2>
<p>Pour les autorités comme pour les utilisateurs (articles 11 et 12 du règlement européen sur les services numériques) : <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a>, en français ou en anglais.</p>
<h2>Données personnelles</h2>
<p>Ce que Randodo fait de tes données, et comment exercer tes droits : voir la <a href="/confidentialite">politique de confidentialité</a>.</p>
'''

PRIVACY = '''
<div class="box">
<p><b>En bref.</b> Randodo n'a ni compte à mot de passe, ni publicité, ni traceur. Ce que tu fais dans l'appli reste sur ton téléphone. Quelque chose n'en sort que si tu le choisis : créer un profil communauté, partager une sortie avec tes cordées, publier un avis, envoyer un message, créer un code de transfert. S'y ajoute un compteur anonyme, que tu peux couper. Les données de la communauté sont stockées dans l'Union européenne. Pour afficher les cartes et la météo, ton téléphone interroge directement des services extérieurs, qui voient ton adresse IP et la zone demandée.</p>
</div>

<h2>Responsable du traitement</h2>
<p>Dorian Lichtenauer, éditeur de Randodo, particulier. Contact : <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a>. Il n'y a pas de délégué à la protection des données : écris à cette adresse pour toute question.</p>

<h2>Ce qui reste sur ton téléphone</h2>
<p>Ton prénom, ton historique, tes lieux cochés, tes envies, tes traces, tes réglages et les données gardées hors ligne sont enregistrés dans le stockage de l'appli sur ton téléphone (stockage local et base IndexedDB du navigateur). L'éditeur n'y a pas accès. Ce stockage sert au fonctionnement de l'appli, que tu as demandé en l'ouvrant : il ne demande pas de consentement (article 82 de la loi Informatique et Libertés). Randodo ne dépose aucun cookie.</p>
<p>Ta position n'est lue que lorsque tu la demandes (« Ma position », guidage, point de départ de la recherche), avec l'autorisation de ton téléphone. Elle reste sur ton téléphone. Deux réserves. Si tu prends ta position comme point de départ de la recherche guidée, ce point, arrondi sur une grille d'environ 2 km sur 1,5 km, est envoyé au service de temps de route (voir plus bas). Et quand la carte est centrée sur toi (« Ma position », guidage), les tuiles de carte que ton téléphone télécharge correspondent à l'endroit où tu es : le service de cartes peut en déduire ta position approximative, comme pour toute carte en ligne. Les tuiles déjà vues restent en cache et ne sont plus redemandées.</p>
<p>Tu peux tout exporter (Réglages, Sauvegarde, Exporter) et tout effacer (Réglages, Supprimer mes données). Désinstaller l'appli ou effacer les données du navigateur efface ce qui est sur le téléphone, mais pas ce que tu as partagé en ligne : pour cela, quitte d'abord la communauté. Les membres que tu masques sont notés sur ton téléphone seulement. Le champ « Avec qui » d'une sortie n'est jamais envoyé.</p>

<h2>Cookies et traceurs</h2>
<p>Randodo ne dépose aucun cookie et n'utilise aucun outil tiers de mesure d'audience, de publicité, d'enregistrement de session ni de pistage, ni sur le site ni dans l'appli : il n'y a donc pas de bandeau à accepter. Le seul comptage est le compteur anonyme décrit plus bas, fait pour le seul compte de l'éditeur, dispensé de consentement et que tu peux couper. Le stockage sur ton téléphone décrit plus haut sert uniquement au fonctionnement de l'appli, que tu as demandé (article 82 de la loi Informatique et Libertés). La police de caractères et les photos des lieux du catalogue sont servies par Randodo lui-même, pas par Google ou un autre service ; pour les lieux hors catalogue, les photos viennent de Wikimedia (voir plus bas), qui agit selon ses propres règles.</p>

<h2>Ce qui quitte ton téléphone</h2>
<div class="box proc" id="communaute">
<h3><b>Profil communauté et cordées</b>, seulement si tu crées un profil</h3>
<dl><dt>Données</dt><dd>Pseudo, identifiant public (une empreinte de la clé tirée au hasard par ton téléphone, qui ne permet pas d'agir à ta place ; la clé elle-même n'est jamais conservée), dates de création et de dernière visite, version des conditions acceptées, grade, nombre et liste des lieux du catalogue que tu as faits, cordées dont tu fais partie (nom, date d'arrivée, rôle de chef). Sorties que tu partages avec tes cordées : lieu et sa position, date, distance, dénivelé, durée, niveau, note, état du sentier, commentaire. Bravos que tu donnes.</dd><dt>Base légale</dt><dd>Ton consentement, donné en créant ton profil, puis en choisissant toi-même si tes sorties sont partagées d'office avec tes cordées (la case n'est jamais cochée d'avance) et, sortie par sortie, ce que tu partages. Tu peux le retirer à tout moment en rendant une sortie privée, en coupant le partage d'office ou en quittant la communauté.</dd><dt>Destinataires</dt><dd>Les membres de tes cordées, et eux seuls : ton pseudo, ton grade, tes lieux faits et les sorties que tu partages avec eux. L'éditeur, pour la modération. Cloudflare, qui héberge la base dans l'Union européenne.</dd><dt>Durée</dt><dd>Une sortie est effacée du serveur dès que tu la rends privée ou la supprimes. En quittant la communauté, ton profil, tes cordées, tes sorties, tes avis, tes photos et tes bravos sont effacés aussitôt. Un profil sans visite depuis deux ans est supprimé avec tout son contenu.</dd></dl>
</div>
<div class="box proc">
<h3><b>Avis publics et photos</b>, seulement si tu coches « Publier pour tout le monde »</h3>
<dl><dt>Données</dt><dd>La sortie publiée (comme ci-dessus), ton pseudo et ton grade, jusqu'à trois photos, et le nombre de bravos reçus. Les photos sont réduites et réenregistrées sur ton téléphone avant l'envoi : leurs métadonnées (position GPS, date, modèle d'appareil) sont retirées, et le serveur refuse toute photo qui en contiendrait encore.</dd><dt>Base légale</dt><dd>Ton consentement, sortie par sortie.</dd><dt>Destinataires</dt><dd>Tout le monde, y compris des personnes qui n'ont pas l'appli : un avis public est visible sur la fiche du lieu et dans l'onglet Communauté, et ses photos ont une adresse web. L'éditeur. Cloudflare, qui héberge les bases dans l'Union européenne.</dd><dt>Durée</dt><dd>Jusqu'à ce que tu retires l'avis (le rendre privé efface aussi ses photos), que tu le supprimes ou que tu quittes la communauté. Une copie peut rester jusqu'à 24 heures dans le cache des téléphones qui l'ont affichée.</dd></dl>
</div>
<div class="box proc">
<h3><b>Signalements et modération</b></h3>
<dl><dt>Données</dt><dd>Pour un signalement : le contenu ou le membre visé, le motif, tes précisions éventuelles, ton identifiant public et la date. Pour une décision : la décision prise, son motif, son fondement et sa date. L'auteur du contenu voit cet exposé des motifs sur le contenu concerné, avec la façon de contester ; la personne qui a signalé voit dans l'appli où en est son signalement. L'éditeur est prévenu par un simple avis qui ne contient aucune donnée personnelle : le détail reste sur le serveur de la communauté, dans l'Union européenne.</dd><dt>Base légale</dt><dd>Obligations légales de l'hébergeur (loi pour la confiance dans l'économie numérique, règlement européen sur les services numériques) et intérêt légitime de l'éditeur : faire respecter les conditions d'utilisation.</dd><dt>Destinataires</dt><dd>L'éditeur. Le membre signalé ne sait pas qui l'a signalé ; il voit sur son contenu le motif d'un retrait. Les autorités, si la loi l'impose.</dd><dt>Durée</dt><dd>Un an au plus. Un contenu retiré reste visible de son seul auteur, avec le motif, jusqu'à ce qu'il le supprime.</dd></dl>
</div>
<div class="box proc">
<h3><b>Messages</b> « Un souci, une idée ? »</h3>
<dl><dt>Données</dt><dd>Ton message, la version de l'appli, le type d'appareil (système et navigateur, par exemple « Android 16, Chrome »), la date. Ni ton prénom, ni ton adresse IP, ni un identifiant de ton téléphone.</dd><dt>Base légale</dt><dd>Intérêt légitime de l'éditeur : corriger l'appli et améliorer le service.</dd><dt>Destinataires</dt><dd>L'éditeur, qui les lit dans l'appli. Cloudflare, qui héberge la base dans l'Union européenne. L'éditeur reçoit aussi un simple avis « nouveau message », sans son contenu.</dd><dt>Durée</dt><dd>Un an après réception, puis effacement automatique. Les messages reçus avant le 29 décembre 2026 restent deux ans au plus dans la feuille Google de l'éditeur.</dd></dl>
</div>
<div class="box proc">
<h3><b>Code de transfert</b>, seulement si tu en crées un</h3>
<dl><dt>Données</dt><dd>Une copie de tes données de l'appli (historique, traces, lieux, envies, prénom, clé de ton profil communauté), liée au code. Elle est chiffrée avec une clé tirée du code, et le code lui-même n'est pas conservé.</dd><dt>Base légale</dt><dd>Ta demande : passer tes données d'une adresse ou d'un téléphone à l'autre.</dd><dt>Destinataires</dt><dd>Cloudflare, qui stocke la copie chiffrée. Personne d'autre que qui connaît le code ne peut la lire, et les essais de codes à la chaîne sont bloqués.</dd><dt>Durée</dt><dd>Effacée dès que la nouvelle appli l'a récupérée, et sinon automatiquement au bout de 72 heures.</dd></dl>
</div>
<div class="box proc">
<h3><b>Compteur anonyme</b></h3>
<dl><dt>Données</dt><dd>L'empreinte d'un identifiant tiré au hasard, sans lien avec ton prénom, ton téléphone ni ton profil communauté, l'indication « avec un profil » ou « en solo », et le jour de la première et de la dernière visite. Une fois par semaine au plus. Ni adresse IP, ni autre information.</dd><dt>Base légale</dt><dd>Intérêt légitime de l'éditeur : savoir combien de personnes utilisent l'appli. Cette mesure strictement anonyme, faite pour le seul compte de l'éditeur, est dispensée de consentement (article 82 de la loi Informatique et Libertés). Tu peux t'y opposer : Réglages, Vie privée.</dd><dt>Destinataires</dt><dd>L'éditeur, qui ne voit que des totaux. Cloudflare, qui héberge la base dans l'Union européenne.</dd><dt>Durée</dt><dd>L'identifiant est renouvelé chaque année. Une ligne est effacée 13 mois après la dernière visite, et aussitôt si tu coupes le compteur.</dd></dl>
</div>
<div class="box proc">
<h3><b>Journal d'identification des contributions</b>, imposé par la loi</h3>
<dl><dt>Données</dt><dd>Quand tu crées, modifies ou supprimes ton profil, une cordée, une sortie partagée ou une photo : l'opération, sa date, l'identifiant du contenu, ton identifiant public, ton pseudo à ce moment-là, l'adresse IP de ta connexion et le protocole utilisé.</dd><dt>Base légale</dt><dd>Obligation légale de l'hébergeur : article 6 de la loi pour la confiance dans l'économie numérique et décret n° 2021-1362 du 20 octobre 2021, qui imposent de garder les données permettant d'identifier l'auteur d'un contenu mis en ligne.</dd><dt>Destinataires</dt><dd>Personne en temps normal : ce journal n'est montré dans aucun écran. L'éditeur ne le consulte que pour répondre à une réquisition de l'autorité judiciaire. Cloudflare, qui l'héberge dans l'Union européenne.</dd><dt>Durée</dt><dd>Un an, puis effacement automatique. Il reste ce délai même si tu quittes la communauté, la loi ne permettant pas de l'effacer plus tôt. Tu le retrouves dans « Télécharger mes données en ligne ».</dd></dl>
</div>
<div class="box proc">
<h3><b>Journaux techniques</b></h3>
<dl><dt>Données</dt><dd>Adresse IP, date, adresse demandée, type de navigateur, au passage de chaque requête vers le site.</dd><dt>Base légale</dt><dd>Intérêt légitime : faire fonctionner et protéger le site.</dd><dt>Destinataires</dt><dd>Cloudflare, selon sa propre politique. L'éditeur n'active aucun journal et ne conserve pas ces données.</dd><dt>Durée</dt><dd>Selon la politique de Cloudflare.</dd></dl>
</div>
<p>Rien de tout cela n'est vendu, ni utilisé pour de la publicité ou du profilage. Aucune décision automatisée n'est prise à ton sujet.</p>

<h2>Services contactés directement par ton téléphone</h2>
<p>Pour afficher les cartes, calculer les randos et donner la météo, ton téléphone interroge lui-même les services ci-dessous. Chacun reçoit ton adresse IP, le type de navigateur, l'adresse de Randodo et ce qui est demandé : une zone de carte, un lieu, un texte de recherche. Ils agissent selon leurs propres règles de confidentialité, et l'éditeur ne reçoit rien de ces échanges.</p>
<div class="table"><table>
<tr><th>Service</th><th>Pour quoi faire</th></tr>
<tr><td>OpenTopoMap, OpenStreetMap (OpenStreetMap Foundation), IGN Géoplateforme, swisstopo</td><td>Fonds de carte, selon celui que tu choisis</td></tr>
<tr><td>Serveurs Overpass publics (overpass-api.de, overpass.kumi.systems, overpass.private.coffee)</td><td>Sentiers autour d'un lieu, quand ses randos ne sont pas déjà calculées ; arrêts de bus et gares proches du départ, quand tu touches « En train ou en bus »</td></tr>
<tr><td>Open-Meteo</td><td>Météo et altitude d'un point</td></tr>
<tr><td>OSRM, serveur public de la FOSSGIS (Allemagne)</td><td>Temps de route depuis le point de départ que tu as choisi, arrondi sur une grille d'environ 2 km</td></tr>
<tr><td>Photon (Komoot)</td><td>Recherche de communes et de lieux : reçoit le texte que tu tapes</td></tr>

<tr><td>Serveur de Randodo (Cloudflare, bases dans l'Union européenne)</td><td>Profil, cordées, sorties partagées, avis, photos, bravos, signalements, vérification qu'un pseudo n'est pas déjà pris, messages, compteur anonyme, idées de randos de la semaine, et relais des photos et descriptions Wikimedia (Wikipédia, Wikidata, Commons) : le serveur les demande à la place de ton téléphone, sans transmettre ton adresse IP, pour que ton téléphone ne contacte pas ces serveurs situés aux États-Unis</td></tr>
</table></div>
<p>Les liens vers d'autres sites (Komoot, AllTrails, Visorando, Waymarked Trails, Organic Maps, Google Maps ou Plans pour l'itinéraire jusqu'au départ, moteur de recherche) ne s'ouvrent que si tu les touches. Le bouton SOS du guidage compose le 112 sur ton téléphone : rien ne passe par Randodo.</p>

<h2>Transferts hors de l'Union européenne</h2>
<p>Les bases de la communauté sont créées dans la juridiction Union européenne de Cloudflare : les données y sont stockées et traitées dans l'UE. Cloudflare, Inc. et GitHub, Inc. sont des sociétés américaines, et certains de leurs centres de données (pour le site, l'appli et les codes de transfert) sont situés hors de l'UE. Cloudflare indique s'appuyer sur sa certification au Data Privacy Framework UE–États-Unis et sur les clauses contractuelles types de la Commission européenne. Les idées de randos de la semaine sont lues par le serveur dans une feuille Google de l'éditeur : aucune donnée te concernant n'y part. Les anciens messages restés dans cette feuille sont hébergés par Google Ireland Limited, qui s'appuie sur les mêmes mécanismes pour ses transferts.</p>

<h2>Tes droits</h2>
<p>Tu peux demander l'accès à tes données, leur rectification, leur effacement, la limitation de leur traitement, leur portabilité, et t'opposer à leur traitement fondé sur l'intérêt légitime. Tu peux retirer ton consentement à tout moment, sans effet sur ce qui a été fait avant. La plupart de ces droits s'exercent directement dans l'appli : Exporter, Télécharger mes données en ligne, Supprimer mes données, Quitter la communauté, rendre une sortie privée, changer de pseudo, couper le compteur. Pour le reste, écris à <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a> : réponse sous un mois. Indique ton pseudo pour qu'on retrouve tes données.</p>
<p>Pour faire effacer tes données de la communauté, même sans l'appli : voir <a href="/suppression-des-donnees">suppression des données</a>.</p>
<p>Si une photo publiée te montre sans ton accord, signale-la avec le motif « Personne reconnaissable » : elle est masquée aussitôt, puis examinée. Sans l'appli, écris à l'adresse ci-dessus.</p>
<p>Si tu estimes que tes droits ne sont pas respectés, tu peux adresser une réclamation à la CNIL (<a href="https://www.cnil.fr/fr/plaintes" rel="noopener">cnil.fr/plaintes</a>). Si tu vis en Suisse, la loi fédérale sur la protection des données s'applique aussi, et tu peux t'adresser au Préposé fédéral à la protection des données et à la transparence (PFPDT).</p>

<h2>Mineurs</h2>
<p>L'appli s'utilise sans rien partager, à tout âge. La communauté est <b>réservée aux 15 ans et plus</b> : c'est l'âge à partir duquel on peut consentir seul au traitement de ses données en France (article 45 de la loi Informatique et Libertés), et l'appli ne peut pas vérifier l'accord d'un parent. Avant de créer un profil, tu déclares en cochant une case avoir 15 ans ou plus ; l'appli ne demande ni ta date de naissance ni de pièce d'identité, pour ne pas collecter plus que nécessaire. Les photos d'enfants reconnaissables sont interdites dans les avis publics.</p>

<h2>Sécurité</h2>
<p>Les échanges passent par des connexions chiffrées (HTTPS). Le serveur de la communauté ne garde que des empreintes des clés des téléphones, vérifie à chaque demande qui la fait, ne montre une sortie de cordée qu'aux membres d'une cordée commune, et n'accepte qu'une sortie ou une photo soit modifiée ou retirée que par son auteur. Des limites par jour et par minute freinent les abus. Le site n'exécute que ses propres scripts (politique de sécurité du contenu), refuse d'être affiché dans un autre site et impose les connexions chiffrées (HSTS). Les codes de transfert sont stockés chiffrés. Seul l'éditeur accède aux bases, aux messages et aux outils de modération. Les messages et le compteur ne sont jamais renvoyés aux utilisateurs. En cas de violation de données présentant un risque, l'éditeur prévient la CNIL dans les 72 heures et, si le risque est élevé, les personnes concernées.</p>

<h2>Modifications</h2>
<p>Cette politique peut évoluer avec l'appli. La date de mise à jour figure en haut de la page. Un changement important est signalé dans l'appli.</p>
'''

TERMS = '''
<p>Ces conditions encadrent l'utilisation du site randodo.dlichtenauer.fr et de l'application Randodo, éditée par Dorian Lichtenauer (voir les <a href="/mentions-legales">mentions légales</a>). En utilisant Randodo, tu les acceptes.</p>

<h2>1. Le service</h2>
<p>Randodo aide à choisir une randonnée, à la préparer et à la suivre, y compris sans réseau. Il est gratuit, sans compte à mot de passe et sans publicité. Rien n'y est vendu : il n'y a ni abonnement, ni paiement, ni frais, donc rien à rembourser. Il est fourni tel quel, par un particulier, sur son temps libre : il peut évoluer, être interrompu ou s'arrêter à tout moment, sans préavis ni indemnité. Certaines fonctions dépendent de services extérieurs gratuits (cartes, sentiers, météo, temps de route) qui peuvent être lents ou indisponibles.</p>

<h2>2. Sécurité en montagne</h2>
<div class="box warn">
<p>La randonnée comporte des risques. Randodo est une aide, pas une garantie.</p>
<ul>
<li>Les « Circuits balisés » sont des itinéraires officiels tels qu'ils sont enregistrés dans OpenStreetMap. Les « Boucles » sont assemblées automatiquement sur des sentiers cartographiés : elles n'ont pas été parcourues par l'éditeur.</li>
<li>Les distances, dénivelés, durées, niveaux, temps de route et prévisions météo sont des estimations. Les données cartographiques, faites par des bénévoles, peuvent être incomplètes ou fausses.</li>
<li>Un sentier peut être fermé, dégradé, enneigé, privé, réglementé (réserve naturelle, période de chasse, propriété privée) ou dangereux sans que la carte le sache.</li>
<li>Avant de partir, vérifie les conditions et la météo du jour, préviens quelqu'un, emporte une carte, de l'eau, une batterie chargée et de quoi te couvrir. Respecte la signalisation et la réglementation locales. Renonce en cas de doute.</li>
<li>En cas d'urgence, appelle le 112.</li>
</ul>
<p>Tu restes seul juge de ta capacité à faire une sortie et des décisions prises sur le terrain.</p>
</div>

<h2>3. Responsabilité</h2>
<p>Randodo informe, il ne décide pas à ta place : les itinéraires, durées, niveaux et prévisions sont des estimations (voir 2). L'éditeur s'efforce de donner des informations exactes et corrige les erreurs qu'on lui signale, mais il ne peut garantir ni l'exactitude des données de tiers (OpenStreetMap, météo, cartes), ni un service sans interruption. Il ne répond pas du contenu des sites et services tiers vers lesquels Randodo renvoie, ni de ce que les membres publient : il le retire quand il est signalé et manifestement illicite ou contraire à ces conditions (voir 5). Pour le reste, sa responsabilité suit les règles du droit français, que ces conditions n'ont pas pour but d'écarter.</p>

<h2>4. La communauté</h2>
<p>La communauté est facultative. Elle demande un profil (un pseudo unique), l'acceptation de ces conditions et la déclaration d'avoir 15 ans ou plus. Elle n'est pas ouverte aux moins de 15 ans.</p>
<p><b>Cordées.</b> Une cordée est un groupe privé. Ses membres voient les sorties que chacun partage avec ses cordées, son grade et ses lieux faits ; personne d'autre ne les voit. On la rejoint avec un code d'invitation : toute personne qui a le code peut entrer, alors ne le donne qu'aux personnes voulues. Le chef de cordée peut la renommer, créer un nouveau code et retirer un membre. Chacun peut la quitter à tout moment ; si le chef part, le membre le plus ancien le remplace.</p>
<p><b>Avis publics.</b> En cochant « Publier pour tout le monde », ta sortie devient un avis visible par tous, y compris par des personnes qui n'ont pas l'appli, sous ton pseudo : lieu, date, note, état du sentier, commentaire et photos. Un avis sert à informer les autres randonneurs : décris honnêtement ce que tu as vu, à la date de ta sortie.</p>
<p><b>Photos.</b> Tu ne publies que des photos que tu as prises toi-même, ou dont tu as les droits. Pas de personne reconnaissable sans son accord, pas d'enfant reconnaissable, pas de plaque d'immatriculation lisible ni d'information personnelle. Tu gardes tes droits sur tes photos et tes textes : tu autorises seulement l'éditeur, gratuitement et pour la durée de leur publication, à les conserver, les réduire et les afficher dans Randodo et sur son site, et à les examiner en cas de signalement. Aucun autre usage n'en est fait.</p>
<p>Tu restes responsable de ce que tu publies. Sont interdits :</p>
<ul>
<li>les contenus illicites, injurieux, diffamatoires, haineux, discriminatoires, violents, menaçants ou harcelants ;</li>
<li>tout contenu à caractère sexuel, et absolument tout contenu qui exploite ou met en danger des enfants : il est retiré et signalé aux autorités ;</li>
<li>les informations personnelles sur d'autres personnes sans leur accord (nom complet, adresse, téléphone, photos où l'on reconnaît quelqu'un) ;</li>
<li>les informations fausses ou dangereuses, la publicité et le spam, l'usurpation de l'identité de quelqu'un, un pseudo trompeur ou injurieux ;</li>
<li>les contenus dont tu n'as pas les droits.</li>
</ul>
<p>Tu peux rendre privée ou supprimer à tout moment une sortie partagée ou un avis, et quitter la communauté : ce que tu as partagé est alors effacé du serveur.</p>

<h2>5. Signalements et modération</h2>
<p>Randodo ne surveille pas de façon générale ce qui est publié. Chaque sortie, avis, photo et profil a un bouton « Signaler », et tu peux masquer un membre pour ne plus voir ses contenus sur ton téléphone. Sans l'appli, écris à <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a> en suivant les indications des <a href="/mentions-legales">mentions légales</a>.</p>
<p>Pour protéger les personnes en attendant l'examen, certains contenus sont masqués automatiquement : une photo signalée pour une personne reconnaissable ou un contenu sexuel ou choquant dès le premier signalement, et tout contenu signalé par trois membres différents. L'éditeur examine ensuite chaque signalement dans les meilleurs délais. Il peut laisser le contenu en ligne, le retirer, ou exclure le membre qui ne respecte pas ces conditions ; un membre exclu ne peut plus publier, et ses contenus ne sont plus visibles.</p>
<p>L'auteur d'un contenu retiré, ou d'un profil exclu, voit sur ce contenu l'exposé des motifs : la décision, son motif, son fondement et la façon de la contester. S'il estime que c'est une erreur, il peut contester depuis l'appli (Réglages, « Un souci, une idée ? ») ou en écrivant à <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a> : sa demande est réexaminée. La personne qui a signalé voit dans l'appli (Réglages, Communauté) où en est son signalement. Les abus du bouton « Signaler » peuvent eux aussi conduire à une exclusion.</p>
<p>Un signalement envoyé sans l'appli devrait indiquer où se trouve le contenu (pseudo, lieu, date), en quoi il est illicite ou contraire à ces conditions, ton nom et ton adresse e-mail (sauf s'il s'agit d'exploitation sexuelle d'enfants), et que tu le signales de bonne foi. Tu reçois un accusé de réception, puis la décision. Les contenus laissant soupçonner une infraction qui menace la vie ou la sécurité de personnes sont signalés aux autorités.</p>
<p>L'éditeur peut fermer temporairement l'espace public (avis et photos visibles de tous), par exemple s'il ne peut plus le modérer : les avis sont alors cachés, pas effacés, et les cordées continuent de fonctionner.</p>
<p>Pour éviter les abus, le nombre de sorties, de photos, de signalements et de bravos par jour est limité, et l'espace de stockage des photos aussi : s'il est plein, un avis est publié sans photo.</p>

<h2>6. Bon usage</h2>
<p>Tu t'engages à ne pas perturber le service ni les services extérieurs qu'il interroge (requêtes automatisées, téléchargement massif de données ou de fonds de carte, contournement des limites), et à ne pas collecter les avis, photos ou profils de la communauté en dehors de l'appli, par exemple de façon automatisée.</p>

<h2>7. Propriété intellectuelle</h2>
<p>Randodo (code, textes, sélection des lieux, Didou le dodo, visuels) appartient à son éditeur : tu peux l'utiliser pour ton usage personnel, sans le copier ni le rediffuser. Les données de tiers restent soumises à leurs licences, détaillées dans les <a href="/mentions-legales">mentions légales</a>. Les fichiers GPX que tu exportes sont tirés d'OpenStreetMap et restent sous licence ODbL : si tu les rediffuses, mentionne « © contributeurs OpenStreetMap ».</p>

<h2>8. Données personnelles</h2>
<p>Voir la <a href="/confidentialite">politique de confidentialité</a>.</p>

<h2>9. Modifications</h2>
<p>Ces conditions peuvent évoluer. La version en vigueur est celle publiée sur cette page, avec sa date de mise à jour. Un changement important est signalé dans l'appli, qui demande de les accepter à nouveau avant le prochain partage.</p>

<h2>10. Droit applicable et litiges</h2>
<p>Ces conditions sont soumises au droit français. En cas de désaccord, écris d'abord à <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a> pour chercher une solution amiable. À défaut, le litige sera porté devant les tribunaux compétents selon les règles de droit commun.</p>
'''

import html as _html, json as _json
_CAP = _json.loads((pathlib.Path(__file__).resolve().parent.parent / 'docs' / 'play' / 'credits-captures.json').read_text(encoding='utf-8'))
_CAPHTML = (' Photos visibles en vignette sur les captures d\'écran de la fiche Google Play : '
            + ' ; '.join(f'{_html.escape(c["lieu"])}, <a href="{_html.escape(c["url"])}" rel="noopener">{_html.escape(c["credit"])}</a>' for c in _CAP) + '.')
MENTIONS = MENTIONS.replace('@@CAPTURES@@', _CAPHTML)

DELETION = '''
<p>Randodo n'a pas de compte à mot de passe : il n'y a ni mot de passe ni adresse e-mail à supprimer. Selon ce que tu as utilisé, voici comment tout effacer.</p>

<h2>Dans l'appli</h2>
<ul>
<li><b>Quitter la communauté</b> (Réglages, Communauté) : ton profil, ta place dans tes cordées, tes sorties partagées, tes avis, tes photos et tes bravos sont effacés aussitôt du serveur.</li>
<li><b>Rendre une sortie privée ou la supprimer</b> (Historique, Mes randos, Modifier) : elle disparaît de tes cordées et des avis publics, avec ses photos.</li>
<li><b>Télécharger mes données en ligne</b> (Réglages, Communauté) : une copie de tout ce que le serveur garde sur toi.</li>
<li><b>Supprimer mes données</b> (Réglages) : tu quittes la communauté, puis tout ce qui est gardé sur ton téléphone est effacé (historique, traces, envies, réglages).</li>
<li><b>Couper le compteur anonyme</b> (Réglages, Vie privée) : ton identifiant tiré au hasard est effacé du compteur aussitôt.</li>
</ul>

<h2>Sans l'appli</h2>
<p>Si tu n'as plus l'appli ou plus le téléphone, écris à <a href="mailto:d@dlichtenauer.fr?subject=Randodo%20%3A%20suppression%20de%20mes%20donn%C3%A9es">d@dlichtenauer.fr</a> avec l'objet « Randodo : suppression de mes données », en indiquant le pseudo que tu utilisais dans la communauté. Ton profil, tes sorties partagées, tes avis, tes photos et tes messages sont effacés sous un mois, et tu reçois une confirmation.</p>

<h2>Ce qui reste</h2>
<p>Rien n'est gardé après la suppression, sauf ce que la loi impose : le journal d'identification des contributions (opérations, dates, pseudo, adresse IP), gardé un an au titre de l'article 6 de la loi pour la confiance dans l'économie numérique, consulté seulement sur réquisition judiciaire, puis effacé automatiquement. Une photo publique peut rester jusqu'à 24 heures dans le cache des téléphones qui l'ont affichée. Les codes de transfert s'effacent d'eux-mêmes au bout de 72 heures. Les journaux techniques de l'hébergeur suivent sa propre politique. Le détail est dans la <a href="/confidentialite">politique de confidentialité</a>.</p>
'''

for slug, title, desc, body in [
    ('/mentions-legales', 'Mentions légales', "Éditeur, hébergeurs, propriété intellectuelle et crédits de Randodo.", MENTIONS),
    ('/confidentialite', 'Confidentialité', "Ce que Randodo fait de tes données : ce qui reste sur ton téléphone, ce qui en sort, et tes droits.", PRIVACY),
    ('/conditions', "Conditions d'utilisation", "Conditions d'utilisation de Randodo : le service, la sécurité en montagne, les cordées, les avis publics et la modération.", TERMS),
    ('/suppression-des-donnees', 'Suppression des données', "Comment effacer tes données Randodo, dans l'appli ou sans l'appli.", DELETION),
]:
    (OUT / (slug.strip('/') + '.html')).write_text(frtypo(page(slug, title, desc, body)), encoding='utf-8')
print('ok')
