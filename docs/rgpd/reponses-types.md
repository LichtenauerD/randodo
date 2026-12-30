# Réponses types aux demandes des utilisateurs

Délai légal : **un mois** à compter de la réception, prolongeable de deux mois si la demande est complexe, en prévenant la personne dans le premier mois (art. 12, paragraphe 3, RGPD). Gratuit. Garder une trace de chaque demande et de la réponse (date, nature, suite donnée).

**Vérifier l'identité sans collecter plus** : Randodo n'a ni e-mail ni mot de passe. Le plus sûr est de faire faire l'action dans l'appli (le téléphone détient la clé du profil). Par courriel, demander le pseudo et, au choix, une capture de l'écran Réglages, Communauté montrant le pseudo, ou un message envoyé depuis l'appli (« Un souci, une idée ? ») avec un mot convenu. Ne jamais demander de pièce d'identité sauf doute sérieux (CNIL).

## Accès ou copie de mes données
> Bonjour,
> Tu peux télécharger à tout moment tout ce que le serveur garde sur toi : Réglages, Communauté, « Télécharger mes données en ligne ». Le fichier contient ton profil, tes cordées, tes sorties, tes photos, tes bravos, tes signalements et le journal d'identification que la loi impose de garder un an. Ce qui est sur ton téléphone s'exporte avec Réglages, Sauvegarde, « Exporter ».
> Si tu n'as plus accès à l'appli, réponds avec ton pseudo et [preuve convenue] : je t'envoie le même fichier sous un mois.
> Dorian, éditeur de Randodo

## Rectification
> Bonjour,
> Tu peux changer ton pseudo dans Historique, Cordées (ou Réglages, Communauté), et corriger une sortie partagée en la modifiant dans Historique, Mes randos : la version du serveur est remplacée aussitôt. Si une donnée ne peut pas être corrigée dans l'appli, dis-moi laquelle et je la corrige sous un mois.

## Effacement (« droit à l'oubli »)
> Bonjour,
> Dans l'appli : Réglages, Communauté, « Quitter la communauté » efface aussitôt ton profil, ta place dans tes cordées, tes sorties partagées, tes avis, tes photos et tes bravos. « Supprimer mes données » efface en plus tout ce qui est sur ton téléphone.
> Sans l'appli : j'ai effacé le [date] le profil « [pseudo] » et tout ce qui y était rattaché.
> Seule exception, imposée par la loi : le journal d'identification des contributions (opérations, dates, pseudo, adresse IP), gardé un an au titre de l'article 6 de la loi pour la confiance dans l'économie numérique, consulté seulement sur réquisition judiciaire, puis effacé automatiquement.

Pour effacer un membre à la main : Cloudflare, D1, base `randodo`, console : retrouver l'identifiant (`SELECT id, who FROM members WHERE who_norm = 'pseudo en minuscules sans accents'`), puis utiliser l'appli de modération (exclure) ou, mieux, la fonction de suppression du serveur via l'appli de la personne. À défaut, exécuter dans l'ordre les requêtes de `deleteMember()` (cloudflare/api.js) et `DELETE FROM blobs WHERE id IN (…)` dans `randodo-photos`.

## Opposition
> Bonjour,
> Le seul traitement fondé sur l'intérêt légitime qui te concerne directement est le compteur anonyme : coupe-le dans Réglages, Vie privée, « Être compté parmi les utilisateurs » ; ta ligne est effacée aussitôt. Les messages que tu m'as envoyés peuvent être supprimés sur simple demande.

## Limitation
> Bonjour,
> J'ai noté ta demande de limitation pour [données] : elles sont conservées mais plus utilisées jusqu'au [date ou fin de la vérification]. [Pour un avis contesté : il est masqué le temps de l'examen.]

## Portabilité
> Bonjour,
> Les fichiers « Exporter » (téléphone) et « Télécharger mes données en ligne » (serveur) sont au format JSON, lisible par une machine, que tu peux réutiliser ailleurs.

## Demande d'une autorité (réquisition judiciaire)
- Vérifier que la demande vient bien d'une autorité judiciaire ou d'un officier de police judiciaire agissant sur réquisition (numéro de procédure, signature, service), au besoin en rappelant le service par son numéro officiel.
- Ne communiquer que les données visées, depuis la console D1 (`SELECT * FROM idlog WHERE …`), et garder une copie de la réquisition et de la réponse.
- Ne pas prévenir la personne si la réquisition l'interdit.

## Refus ou demande manifestement infondée
> Bonjour,
> Je ne peux pas donner suite à ta demande parce que [motif précis : identité non établie, demande répétitive…]. Tu peux saisir la CNIL (cnil.fr/plaintes) ou former un recours devant le juge.
