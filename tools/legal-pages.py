# Génère les trois pages légales de randodo.dlichtenauer.fr avec un en-tête et un pied communs.
import pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / 'site'
DATE = '25 décembre 2026'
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
<p>Cloudflare sert le site et l'application, et conserve les codes de transfert. Les fichiers du site sont publiés depuis GitHub Pages :</p>
<div class="box"><address><b>GitHub, Inc.</b><br>88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis<br>Téléphone : +1 877 448 4820<br><a href="https://pages.github.com/" rel="noopener">pages.github.com</a></address></div>
<p>Les informations de la communauté sont conservées dans une feuille Google Sheets :</p>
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
<li>Photos : Wikimedia Commons et Wikipédia. L'auteur et la licence sont indiqués sous chaque photo, avec un lien vers sa page d'origine. Les photos ont été redimensionnées.</li>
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
<p>Dans l'appli, chaque rando partagée et chaque profil de la communauté a un bouton « Signaler ». Tu peux aussi signaler un contenu que tu estimes illicite ou contraire aux <a href="/conditions">conditions d'utilisation</a> en écrivant à <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a> en indiquant où il se trouve (prénom de l'auteur, lieu, date de la rando), en quoi il pose problème, et ton nom avec un moyen de te répondre. Les contenus manifestement illicites sont retirés dès que l'éditeur en a connaissance.</p>

<h2>Données personnelles</h2>
<p>Ce que Randodo fait de tes données, et comment exercer tes droits : voir la <a href="/confidentialite">politique de confidentialité</a>.</p>
'''

PRIVACY = '''
<div class="box">
<p><b>En bref.</b> Randodo n'a ni compte, ni publicité, ni traceur. Ce que tu fais dans l'appli reste sur ton téléphone. Quelque chose n'en sort que si tu le choisis : rejoindre la communauté, envoyer un message, créer un code de transfert. S'y ajoute un compteur anonyme, que tu peux couper. Pour afficher les cartes et la météo, ton téléphone interroge directement des services extérieurs, qui voient ton adresse IP et la zone demandée.</p>
</div>

<h2>Responsable du traitement</h2>
<p>Dorian Lichtenauer, éditeur de Randodo, particulier. Contact : <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a>. Il n'y a pas de délégué à la protection des données : écris à cette adresse pour toute question.</p>

<h2>Ce qui reste sur ton téléphone</h2>
<p>Ton prénom, ton historique, tes lieux cochés, tes envies, tes traces, tes réglages et les données gardées hors ligne sont enregistrés dans le stockage de l'appli sur ton téléphone (stockage local et base IndexedDB du navigateur). L'éditeur n'y a pas accès. Ce stockage sert au fonctionnement de l'appli, que tu as demandé en l'ouvrant : il ne demande pas de consentement (article 82 de la loi Informatique et Libertés). Randodo ne dépose aucun cookie.</p>
<p>Ta position n'est lue que lorsque tu la demandes (« Ma position », guidage, point de départ de la recherche), avec l'autorisation de ton téléphone. Elle reste sur ton téléphone. Seule exception : si tu prends ta position comme point de départ de la recherche guidée, ce point, arrondi à une centaine de mètres, est envoyé au service de temps de route (voir plus bas).</p>
<p>Tu peux tout exporter (Réglages, Sauvegarde, Exporter) et tout effacer (Réglages, Supprimer mes données). Désinstaller l'appli ou effacer les données du navigateur efface aussi tout. Les membres que tu masques dans la communauté sont notés sur ton téléphone seulement.</p>

<h2>Ce qui quitte ton téléphone</h2>
<div class="box proc" id="communaute">
<h3><b>Communauté</b>, seulement si tu la rejoins</h3>
<dl><dt>Données</dt><dd>Prénom, identifiant tiré au hasard propre à ton téléphone (ni ton numéro, ni ton adresse), dates d'inscription et de dernière visite, grade, nombre et liste des lieux du catalogue que tu as faits, randos que tu choisis de partager (lieu, date, distance, dénivelé, durée, niveau, note, commentaire).</dd><dt>Base légale</dt><dd>Ton consentement, donné en rejoignant la communauté. Tu peux le retirer à tout moment en la quittant.</dd><dt>Destinataires</dt><dd>Les autres membres (prénom, date d'inscription, grade, lieux faits, randos partagées). L'éditeur. Google, qui héberge la feuille. L'adresse du groupe figurant dans l'appli, ces informations doivent être considérées comme accessibles à tout utilisateur de Randodo.</dd><dt>Durée</dt><dd>Jusqu'à ce que tu quittes la communauté : tes randos partagées et ta fiche de membre sont alors effacées aussitôt. Une fiche sans visite depuis deux ans est supprimée, avec les randos partagées depuis ce téléphone.</dd></dl>
</div>
<div class="box proc">
<h3><b>Messages</b> « Un souci, une idée ? »</h3>
<dl><dt>Données</dt><dd>Ton message, ton prénom, la version de l'appli, le modèle de navigateur et de téléphone, la date.</dd><dt>Base légale</dt><dd>Intérêt légitime de l'éditeur : corriger l'appli et te répondre.</dd><dt>Destinataires</dt><dd>L'éditeur. Google, qui héberge la feuille.</dd><dt>Durée</dt><dd>Deux ans au plus après réception.</dd></dl>
</div>
<div class="box proc">
<h3><b>Signalements</b>, seulement si tu en fais un</h3>
<dl><dt>Données</dt><dd>Le motif choisi, tes précisions, le prénom et l'empreinte du membre signalé, la rando concernée, ton prénom, la version de l'appli, le modèle de navigateur, la date.</dd><dt>Base légale</dt><dd>Intérêt légitime de l'éditeur : retirer les contenus contraires aux conditions d'utilisation, et obligation de traiter les signalements.</dd><dt>Destinataires</dt><dd>L'éditeur. Google, qui héberge la feuille. Le membre signalé ne sait pas qui l'a signalé.</dd><dt>Durée</dt><dd>Deux ans au plus après réception.</dd></dl>
</div>
<div class="box proc">
<h3><b>Code de transfert</b>, seulement si tu en crées un</h3>
<dl><dt>Données</dt><dd>Une copie de tes données de l'appli (historique, traces, lieux, envies, prénom, identifiant du groupe), liée au code.</dd><dt>Base légale</dt><dd>Ta demande : passer tes données d'une adresse ou d'un téléphone à l'autre.</dd><dt>Destinataires</dt><dd>Cloudflare, qui stocke la copie. Personne d'autre que qui connaît le code ne peut la lire.</dd><dt>Durée</dt><dd>Effacée dès que la nouvelle appli l'a récupérée, et sinon automatiquement au bout de 72 heures.</dd></dl>
</div>
<div class="box proc">
<h3><b>Compteur anonyme</b></h3>
<dl><dt>Données</dt><dd>Un identifiant tiré au hasard, sans lien avec ton prénom, ton téléphone ni l'identifiant du groupe, l'indication « dans la communauté » ou « en solo », et la date. Une fois par semaine au plus.</dd><dt>Base légale</dt><dd>Intérêt légitime de l'éditeur : savoir combien de personnes utilisent l'appli. Cette mesure strictement anonyme, faite pour le seul compte de l'éditeur, est dispensée de consentement (article 82 de la loi Informatique et Libertés). Tu peux t'y opposer : Réglages, Vie privée.</dd><dt>Destinataires</dt><dd>L'éditeur. Google, qui héberge la feuille. Seul le total s'affiche dans l'appli.</dd><dt>Durée</dt><dd>L'identifiant est renouvelé chaque année. Une ligne sans signal depuis six mois est effacée.</dd></dl>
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
<tr><td>Serveurs Overpass publics (overpass-api.de, overpass.kumi.systems, overpass.private.coffee)</td><td>Sentiers autour d'un lieu, quand ses randos ne sont pas déjà calculées</td></tr>
<tr><td>Open-Meteo</td><td>Météo et altitude d'un point</td></tr>
<tr><td>OSRM, serveur public de la FOSSGIS</td><td>Temps de route depuis le point de départ que tu as choisi, arrondi à une centaine de mètres</td></tr>
<tr><td>Photon (Komoot)</td><td>Recherche de communes et de lieux : reçoit le texte que tu tapes</td></tr>
<tr><td>Wikimedia (Wikipédia, Wikidata, Commons)</td><td>Photos des lieux, avec leur auteur et leur licence</td></tr>
<tr><td>Google (Apps Script)</td><td>Communauté, messages, compteur, et vérification qu'un prénom n'est pas déjà pris</td></tr>
</table></div>
<p>Les liens vers d'autres sites (Komoot, AllTrails, Waymarked Trails, Organic Maps, moteur de recherche) ne s'ouvrent que si tu les touches.</p>

<h2>Transferts hors de l'Union européenne</h2>
<p>Cloudflare, GitHub et certains de leurs centres de données sont situés aux États-Unis. Cloudflare indique s'appuyer sur sa certification au Data Privacy Framework UE–États-Unis et sur les clauses contractuelles types de la Commission européenne. Google héberge la feuille de la communauté depuis Google Ireland Limited et s'appuie sur les mêmes mécanismes pour ses transferts.</p>

<h2>Tes droits</h2>
<p>Tu peux demander l'accès à tes données, leur rectification, leur effacement, la limitation de leur traitement, leur portabilité, et t'opposer à leur traitement fondé sur l'intérêt légitime. Tu peux retirer ton consentement à tout moment, sans effet sur ce qui a été fait avant. La plupart de ces droits s'exercent directement dans l'appli : Exporter, Supprimer mes données, Quitter la communauté, Retirer une rando partagée, couper le compteur. Pour le reste, écris à <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a> : réponse sous un mois. Comme l'appli n'a pas de compte, indique ton prénom dans la communauté pour qu'on retrouve tes données.</p>
<p>Pour faire effacer tes données de la communauté, même sans l'appli : voir <a href="/suppression-des-donnees">suppression des données</a>.</p>
<p>Si tu estimes que tes droits ne sont pas respectés, tu peux adresser une réclamation à la CNIL (<a href="https://www.cnil.fr/fr/plaintes" rel="noopener">cnil.fr/plaintes</a>). Si tu vis en Suisse, la loi fédérale sur la protection des données s'applique aussi, et tu peux t'adresser au Préposé fédéral à la protection des données et à la transparence (PFPDT).</p>

<h2>Mineurs</h2>
<p>L'appli s'utilise sans rien partager, à tout âge. La communauté repose sur le consentement : avant 15 ans, il faut aussi l'accord d'un parent (article 45 de la loi Informatique et Libertés).</p>

<h2>Sécurité</h2>
<p>Les échanges passent par des connexions chiffrées (HTTPS). Seul l'éditeur ouvre la feuille de la communauté. Le script qui la relie à l'appli n'a accès qu'à cette feuille, ne renvoie aux autres membres que les informations listées plus haut, et n'accepte qu'une rando partagée soit modifiée ou retirée que depuis le téléphone qui l'a partagée. Les messages et le compteur ne sont jamais renvoyés aux utilisateurs.</p>

<h2>Modifications</h2>
<p>Cette politique peut évoluer avec l'appli. La date de mise à jour figure en haut de la page. Un changement important est signalé dans l'appli.</p>
'''

TERMS = '''
<p>Ces conditions encadrent l'utilisation du site randodo.dlichtenauer.fr et de l'application Randodo, éditée par Dorian Lichtenauer (voir les <a href="/mentions-legales">mentions légales</a>). En utilisant Randodo, tu les acceptes.</p>

<h2>1. Le service</h2>
<p>Randodo aide à choisir une randonnée, à la préparer et à la suivre, y compris sans réseau. Il est gratuit, sans compte et sans publicité. Il est fourni tel quel, par un particulier, sur son temps libre : il peut évoluer, être interrompu ou s'arrêter à tout moment, sans préavis ni indemnité. Certaines fonctions dépendent de services extérieurs gratuits (cartes, sentiers, météo, temps de route) qui peuvent être lents ou indisponibles.</p>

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
<p>Dans la mesure permise par la loi, l'éditeur ne peut être tenu responsable des dommages liés à l'utilisation de Randodo, à une erreur ou une absence d'information, à l'indisponibilité du service, ni au contenu des services et des sites tiers. Ces limites ne s'appliquent pas en cas de faute lourde ou intentionnelle de l'éditeur, ni lorsqu'elles sont interdites par la loi.</p>

<h2>4. La communauté</h2>
<p>La communauté réunit les utilisateurs de Randodo qui choisissent de la rejoindre. C'est facultatif : avant 15 ans, il faut l'accord d'un parent. Ce que tu y partages (prénom, randos, commentaires, lieux faits) est visible par les autres membres, et doit être considéré comme accessible à tout utilisateur de l'appli : ne partage rien de privé.</p>
<p>Avant de rejoindre la communauté ou de partager une rando, l'appli te demande d'accepter ces conditions.</p>
<p>Tu restes responsable de ce que tu publies. Sont interdits dans la communauté :</p>
<ul>
<li>les contenus illicites, injurieux, diffamatoires, haineux, discriminatoires, violents, menaçants ou harcelants ;</li>
<li>tout contenu à caractère sexuel, et absolument tout contenu qui exploite ou met en danger des enfants : il est retiré et signalé aux autorités ;</li>
<li>les informations personnelles sur d'autres personnes sans leur accord (nom complet, adresse, téléphone, photos) ;</li>
<li>les contenus faux ou trompeurs, la publicité et le spam, l'usurpation de l'identité de quelqu'un ;</li>
<li>les contenus dont tu n'as pas les droits.</li>
</ul>
<p>Pour un commentaire, un prénom suffit : n'écris rien que tu ne dirais pas devant tout le groupe.</p>
<p>En partageant une rando, tu autorises son affichage dans la communauté, pour la durée de ton partage. Tu peux la retirer à tout moment depuis l'appli.</p>
<p>Chaque rando partagée et chaque profil a un bouton « Signaler », et tu peux masquer un membre pour ne plus voir ses contenus sur ton téléphone. Tu peux aussi écrire à <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a>. L'éditeur examine chaque signalement dans les meilleurs délais. Il peut retirer un contenu contraire à ces conditions, et retirer de la communauté un membre qui ne les respecte pas.</p>

<h2>5. Bon usage</h2>
<p>Tu t'engages à ne pas perturber le service ni les services extérieurs qu'il interroge (requêtes automatisées, téléchargement massif de données ou de fonds de carte, contournement des limites), et à ne pas collecter les informations de la communauté en dehors de l'appli.</p>

<h2>6. Propriété intellectuelle</h2>
<p>Randodo (code, textes, sélection des lieux, Didou le dodo, visuels) appartient à son éditeur : tu peux l'utiliser pour ton usage personnel, sans le copier ni le rediffuser. Les données de tiers restent soumises à leurs licences, détaillées dans les <a href="/mentions-legales">mentions légales</a>. Les fichiers GPX que tu exportes sont tirés d'OpenStreetMap et restent sous licence ODbL : si tu les rediffuses, mentionne « © contributeurs OpenStreetMap ».</p>

<h2>7. Données personnelles</h2>
<p>Voir la <a href="/confidentialite">politique de confidentialité</a>.</p>

<h2>8. Modifications</h2>
<p>Ces conditions peuvent évoluer. La version en vigueur est celle publiée sur cette page, avec sa date de mise à jour. Un changement important est signalé dans l'appli.</p>

<h2>9. Droit applicable et litiges</h2>
<p>Ces conditions sont soumises au droit français. En cas de désaccord, écris d'abord à <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a> pour chercher une solution amiable. À défaut, le litige sera porté devant les tribunaux compétents selon les règles de droit commun.</p>
'''

DELETION = '''
<p>Randodo n'a pas de compte : il n'y a ni mot de passe ni adresse e-mail à supprimer. Selon ce que tu as utilisé, voici comment tout effacer.</p>

<h2>Dans l'appli</h2>
<ul>
<li><b>Quitter la communauté</b> (Réglages, Communauté) : ta fiche de membre (prénom, grade, lieux faits) et toutes les randos que tu as partagées sont effacées aussitôt de la feuille du groupe.</li>
<li><b>Retirer une rando partagée</b> (Historique, Mes randos) : elle disparaît de la communauté.</li>
<li><b>Supprimer mes données</b> (Réglages) : tu quittes la communauté, puis tout ce qui est gardé sur ton téléphone est effacé (historique, traces, envies, réglages).</li>
<li><b>Couper le compteur anonyme</b> (Réglages, Vie privée) : ton identifiant tiré au hasard s'efface du compteur d'ici six mois.</li>
</ul>

<h2>Sans l'appli</h2>
<p>Si tu n'as plus l'appli ou plus le téléphone, écris à <a href="mailto:d@dlichtenauer.fr?subject=Randodo%20%3A%20suppression%20de%20mes%20donn%C3%A9es">d@dlichtenauer.fr</a> avec l'objet « Randodo : suppression de mes données », en indiquant le prénom que tu utilisais dans la communauté. Ta fiche, tes randos partagées et tes messages sont effacés sous un mois, et tu reçois une confirmation.</p>

<h2>Ce qui reste</h2>
<p>Rien n'est gardé après la suppression, sauf ce que la loi impose. Les codes de transfert s'effacent d'eux-mêmes au bout de 72 heures. Les journaux techniques de l'hébergeur suivent sa propre politique. Le détail est dans la <a href="/confidentialite">politique de confidentialité</a>.</p>
'''

for slug, title, desc, body in [
    ('/mentions-legales', 'Mentions légales', "Éditeur, hébergeurs, propriété intellectuelle et crédits de Randodo.", MENTIONS),
    ('/confidentialite', 'Confidentialité', "Ce que Randodo fait de tes données : ce qui reste sur ton téléphone, ce qui en sort, et tes droits.", PRIVACY),
    ('/conditions', "Conditions d'utilisation", "Conditions d'utilisation de Randodo : le service, la sécurité en montagne, la communauté.", TERMS),
    ('/suppression-des-donnees', 'Suppression des données', "Comment effacer tes données Randodo, dans l'appli ou sans l'appli.", DELETION),
]:
    (OUT / (slug.strip('/') + '.html')).write_text(page(slug, title, desc, body), encoding='utf-8')
print('ok')
