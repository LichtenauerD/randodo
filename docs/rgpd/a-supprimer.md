# Ce qu'il faudrait supprimer (à décider par Dorian)

Liste établie le 30 décembre 2026, après lecture de la feuille « Randodo, randos du groupe » (onglets Suggestions, Utilisateurs, Retours, Randos, Membres ; les clés de l'onglet Membres n'ont pas été lues). Rien de tout cela n'a été supprimé : la consigne était de ne supprimer aucune donnée réelle et de ne pas réécrire l'historique GitHub. Classé du plus urgent au moins urgent.

| N° | Quoi | Où | Pourquoi le supprimer | Risque si on garde | Comment |
|---|---|---|---|---|---|
| 1 | Onglet **Membres** (lu le 30/12 : 3 lignes) : pseudos et **clés d'appareil en clair** de Dorian, apo et Quentin | Feuille Google de Randodo | Plus utilisé depuis le passage sur Cloudflare. Ces clés sont celles qui ouvrent les profils actuels : quelqu'un qui aurait accès à la feuille pourrait se faire passer pour ces membres | Moyen (feuille privée, mais compte Google personnel sans contrat de sous-traitance) | Supprimer l'onglet. Ensuite, si tu veux être tranquille, chacun peut quitter puis recréer son profil pour changer de clé |
| 2 | Onglet **Randos** (lu le 30/12 : vide, seulement l'en-tête) | Feuille Google | Plus utilisé | Nul (vide) | Supprimer l'onglet, par propreté |
| 3 | Onglet **Utilisateurs** (lu le 30/12 : 3 identifiants) : anciens identifiants du compteur anonyme | Feuille Google | Plus utilisé depuis le 29/12 | Faible | Supprimer l'onglet |
| 4 | Onglet **Retours** (lu le 30/12 : 1 message, du 18/11/2026) : prénom, version, appareil, message | Feuille Google | La politique annonce « deux ans au plus » : rien n'oblige à attendre | Faible | Lire ce qui t'intéresse, puis supprimer l'onglet (ou le garder au plus jusqu'au 28/12/2028) |
| 5 | **Ancien déploiement du script Google** (son adresse est publique dans l'historique du dépôt) | Apps Script | N'importe qui peut encore y écrire (messages ou compteur factices) | Faible (pollution de la feuille, pas de fuite si les onglets 1 à 4 sont supprimés) | Coller la nouvelle version `apps-script/Code.gs`, faire un nouveau déploiement avec la clé NOTIFY_KEY, donner la nouvelle adresse au Worker, archiver l'ancien déploiement |
| 6 | Codes de transfert créés avant le chiffrement (29/12 avant 3 h) | KV Cloudflare | — | Nul | S'effacent seuls au plus tard le 1er janvier 2027 ; ensuite, la ligne « ancien format » de `cloudflare/worker.js` peut être retirée |
| 7 | Comptes de test créés le 30/12 pour les essais en ligne | Base D1 `randodo` | Ce sont des données de test, pas des données réelles | Nul | Déjà supprimés par les tests eux-mêmes (voir le journal de la journée) |

Rien à supprimer dans le dépôt GitHub : l'historique complet ne contient ni secret, ni clé, ni mot de passe, ni donnée personnelle d'utilisateur (recherche du 30/12/2026 sur les 232 commits : seules l'adresse publique de contact et l'adresse du script Google y figurent).
