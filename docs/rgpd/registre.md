# Registre des activités de traitement de Randodo

Tenu par le responsable du traitement (article 30 du RGPD). Mis à jour le 29 décembre 2026.

**Responsable du traitement** : Dorian Lichtenauer, particulier, éditeur de Randodo. Contact : d@dlichtenauer.fr. Pas de délégué à la protection des données (non obligatoire).

**Sous-traitant principal** : Cloudflare, Inc. (hébergement du site, de l'appli et du serveur ; bases D1 créées dans la juridiction UE). Accord de traitement des données de Cloudflare (DPA) accepté avec les conditions du service ; transferts éventuels hors UE encadrés par le Data Privacy Framework et les clauses contractuelles types.

Rien n'est vendu, ni utilisé pour de la publicité ou du profilage. Aucune décision automatisée. Ce que l'appli garde sur le téléphone (historique, traces, envies, réglages, position) n'est pas un traitement de l'éditeur : il n'y a pas accès.

| Traitement | Finalité | Personnes | Données | Base légale | Destinataires | Durée | Où |
|---|---|---|---|---|---|---|---|
| Profil communauté et cordées | Permettre de partager ses sorties avec ses amis | Membres | Pseudo, identifiant public (empreinte de clé), dates, version des conditions acceptées, grade, lieux faits, cordées, sorties partagées, bravos | Consentement (création du profil, partage sortie par sortie, jamais coché d'avance) | Membres des cordées communes ; éditeur (modération) | Effacement immédiat au retrait ou au départ ; profil inactif 2 ans supprimé | D1 « randodo », UE |
| Avis publics et photos | Informer les randonneurs sur l'état des sentiers | Membres qui publient | Sortie publiée, pseudo, grade, jusqu'à 3 photos sans métadonnées | Consentement (case « Publier ») | Tout le monde ; éditeur | Jusqu'au retrait ; cache 24 h | D1 « randodo » et « randodo-photos », UE |
| Signalements et modération | Faire respecter les conditions, obligations LCEN et DSA | Signaleurs, membres signalés | Contenu visé, motif, précisions, identifiant du signaleur, décision | Obligation légale, intérêt légitime | Éditeur ; autorités sur réquisition | 1 an | D1 « randodo », UE |
| Messages « Un souci, une idée ? » | Corriger l'appli, répondre | Personnes qui écrivent | Message, prénom facultatif, version, type d'appareil, date (ni IP ni identifiant) | Intérêt légitime | Éditeur (dans l'appli) | 1 an, effacement automatique | D1 « randodo », UE |
| Compteur anonyme | Savoir combien de personnes utilisent l'appli | Utilisateurs qui ne l'ont pas coupé | Empreinte d'un identifiant aléatoire renouvelé chaque année, solo ou profil, jours de première et dernière visite | Intérêt légitime ; dispensé de consentement (art. 82 loi Informatique et Libertés, mesure d'audience strictement anonyme) ; opposition dans Réglages | Éditeur (totaux seulement) | 13 mois après la dernière visite ; effacé aussitôt si le compteur est coupé | D1 « randodo », UE |
| Codes de transfert | Passer ses données d'un téléphone ou d'une adresse à l'autre | Utilisateurs qui en créent un | Copie de la sauvegarde de l'appli, chiffrée (AES-GCM, clé tirée du code et d'un secret du serveur) | Demande de la personne | Personne d'autre que le porteur du code | Effacée à la récupération, sinon 72 h | KV Cloudflare |
| Journaux techniques | Faire fonctionner et protéger le service | Visiteurs | IP, date, adresse, navigateur | Intérêt légitime | Cloudflare | Selon Cloudflare ; aucun journal activé par l'éditeur | Cloudflare |

**Anciennes données chez Google** : jusqu'au 28 décembre 2026, les messages et le compteur passaient par une feuille Google Sheets (Google Ireland). Les anciens messages y restent deux ans au plus. L'onglet « Membres » de l'ancienne version (avec des clés en clair, déjà migrées) est à effacer, sur décision de l'éditeur.

**Mesures de sécurité** : HTTPS imposé (HSTS) ; politique de sécurité du contenu stricte (seuls les scripts du site s'exécutent), pas d'affichage dans un autre site ; empreintes des clés seulement ; contrôle d'accès à chaque requête ; limites par jour et par minute ; photos réencodées sur le téléphone, métadonnées refusées ; codes de transfert chiffrés ; accès aux bases réservé à l'éditeur ; purge quotidienne automatique (voir `purge` dans `cloudflare/api.js`).

**Droits** : la plupart s'exercent dans l'appli (exporter, télécharger mes données en ligne, supprimer, quitter, rendre privé, couper le compteur). Sinon par courriel, réponse sous un mois. Procédure en cas de violation : voir `violation.md`.
