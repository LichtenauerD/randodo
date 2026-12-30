# Que faire en cas de violation de données

Une violation, c'est une fuite, une perte ou une modification de données personnelles qui ne devait pas arriver : base copiée, clé d'accès Cloudflare volée, bug qui montre des sorties privées à d'autres, photo publique qui ne devait pas l'être.

1. **Arrêter la fuite tout de suite.** Couper ce qui fuit : révoquer le jeton Cloudflare en cause, redéployer la version précédente du Worker (onglet Déploiements de Cloudflare), ou désactiver la route `/api/` le temps de corriger. Restaurer les bases si besoin avec le « voyage dans le temps » de D1 (30 jours).
2. **Noter les faits** dans un registre des violations (date, ce qui s'est passé, données et personnes touchées, mesures prises), même si on décide ensuite de ne pas notifier. C'est obligatoire (article 33.5 du RGPD).
3. **Évaluer le risque** pour les personnes : quelles données (pseudo seul, ou sorties privées, positions, photos), combien de personnes, réutilisation possible.
4. **Prévenir la CNIL dans les 72 heures** après en avoir eu connaissance, sauf si la violation ne présente vraisemblablement aucun risque pour les personnes : téléservice de notification sur cnil.fr (« Notifier une violation de données personnelles »). On peut compléter la notification plus tard.
5. **Prévenir les personnes concernées** si le risque est élevé : message dans l'appli et sur la page de présentation, en termes simples (ce qui s'est passé, ce qu'on a fait, ce qu'elles peuvent faire, contact).
6. **Corriger la cause**, ajouter un test qui la couvre, et mettre à jour le registre des traitements si quelque chose a changé.

Contacts : CNIL, 3 place de Fontenoy, 75007 Paris, cnil.fr. Cloudflare : tableau de bord, Support. Pour la Suisse : PFPDT (edoeb.admin.ch), si des personnes y résidant sont touchées.

## Points propres à Randodo (mis à jour le 30 décembre 2026)
- **Ce qui serait le plus grave** : fuite de la base `randodo` (pseudos, sorties de cordées privées, journal d'identification avec adresses IP) ou des fichiers de photos. Les clés des téléphones n'y sont qu'en empreintes : une fuite ne permet pas de se faire passer pour un membre.
- **Couper vite sans rien effacer** : mettre `ESPACE_PUBLIC` à `off` dans les variables du Worker `randodo` (Cloudflare, Workers, randodo, Paramètres, Variables) cache aussitôt tous les avis et photos publics ; supprimer la route n'est nécessaire que si les cordées sont touchées.
- **Restaurer** : D1 garde 30 jours d'historique (« Time Travel ») : `wrangler d1 time-travel restore randodo --timestamp=…`. Le Worker se remet à une version antérieure depuis l'onglet Déploiements.
- **Délai** : 72 heures pour notifier la CNIL à partir du moment où l'on a connaissance de la violation (art. 33 RGPD), téléservice : https://www.cnil.fr/fr/notifier-une-violation-de-donnees-personnelles.

## Registre des violations (art. 33, paragraphe 5)
| Date de découverte | Ce qui s'est passé | Données et personnes touchées | Risque | Mesures | Notifiée à la CNIL ? | Personnes prévenues ? |
|---|---|---|---|---|---|---|
| (aucune à ce jour) | | | | | | |

## Message type aux personnes (si risque élevé)
> Objet : Randodo, incident de sécurité
> Le [date], nous avons découvert que [ce qui s'est passé, en une phrase]. Les données concernées sont [lesquelles]. [Ce qui n'est pas touché.] Nous avons [mesures prises]. Par prudence, nous te conseillons de [action concrète, par exemple supprimer et recréer ton profil, ne pas réutiliser ton pseudo ailleurs]. Pour toute question : d@dlichtenauer.fr. Tu peux aussi saisir la CNIL (cnil.fr/plaintes).
