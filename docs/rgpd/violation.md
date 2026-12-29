# Que faire en cas de violation de données

Une violation, c'est une fuite, une perte ou une modification de données personnelles qui ne devait pas arriver : base copiée, clé d'accès Cloudflare volée, bug qui montre des sorties privées à d'autres, photo publique qui ne devait pas l'être.

1. **Arrêter la fuite tout de suite.** Couper ce qui fuit : révoquer le jeton Cloudflare en cause, redéployer la version précédente du Worker (onglet Déploiements de Cloudflare), ou désactiver la route `/api/` le temps de corriger. Restaurer les bases si besoin avec le « voyage dans le temps » de D1 (30 jours).
2. **Noter les faits** dans un registre des violations (date, ce qui s'est passé, données et personnes touchées, mesures prises), même si on décide ensuite de ne pas notifier. C'est obligatoire (article 33.5 du RGPD).
3. **Évaluer le risque** pour les personnes : quelles données (pseudo seul, ou sorties privées, positions, photos), combien de personnes, réutilisation possible.
4. **Prévenir la CNIL dans les 72 heures** après en avoir eu connaissance, sauf si la violation ne présente vraisemblablement aucun risque pour les personnes : téléservice de notification sur cnil.fr (« Notifier une violation de données personnelles »). On peut compléter la notification plus tard.
5. **Prévenir les personnes concernées** si le risque est élevé : message dans l'appli et sur la page de présentation, en termes simples (ce qui s'est passé, ce qu'on a fait, ce qu'elles peuvent faire, contact).
6. **Corriger la cause**, ajouter un test qui la couvre, et mettre à jour le registre des traitements si quelque chose a changé.

Contacts : CNIL, 3 place de Fontenoy, 75007 Paris, cnil.fr. Cloudflare : tableau de bord, Support. Pour la Suisse : PFPDT (edoeb.admin.ch), si des personnes y résidant sont touchées.
