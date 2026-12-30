# Appli Android de Randodo : construire, signer, envoyer

État au 30 décembre 2026 : version 3.0.1, code de version 1, paquet `fr.dlichtenauer.randodo`.

## Ce que c'est

Une « Trusted Web Activity » (TWA) faite avec Bubblewrap 1.28.1 : une coquille Android qui ouvre https://randodo.dlichtenauer.fr/app/ dans Chrome, en plein écran, sans barre d'adresse. Le contenu reste le site : une mise à jour du site met à jour l'appli sans nouvel envoi sur Google Play. Un nouvel envoi n'est nécessaire que si la coquille change (icône, nom, autorisations, niveau d'API exigé par Google).

| Réglage | Valeur |
|---|---|
| SDK cible et de compilation | 36 (Android 16), exigé pour les nouvelles applis depuis le 31 août 2026 |
| SDK minimum | 24 (Android 7) |
| Autorisations | Localisation précise et approximative, au premier plan seulement (déléguées à Chrome). Pas de localisation en arrière-plan, pas de notifications, pas de caméra, pas d'accès aux fichiers |
| Liens | https://randodo.dlichtenauer.fr/app/… s'ouvre dans l'appli (vérification automatique par Digital Asset Links) |

Vérifié sur le paquet construit (aapt2) : seules `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION` et une autorisation interne d'Android (`DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`, ajoutée par la bibliothèque AndroidX) sont demandées.

## Les fichiers livrés

| Fichier | Usage |
|---|---|
| `randodo-3.0.1.aab` | À envoyer sur Google Play (piste de test fermé d'abord) |
| `randodo-3.0.1.apk` | À installer à la main sur ton OnePlus 10 Pro pour essayer |
| `randodo-upload.jks` + mot de passe | Clé d'importation, à garder hors du dépôt (voir le fichier privé) |

Les deux paquets sont signés avec la clé d'importation (vérifié : `jarsigner -verify` pour l'AAB, `apksigner verify` pour l'APK).

## Installer l'APK sur le OnePlus

1. Copier `randodo-3.0.1.apk` sur le téléphone (câble, Google Drive, ou e-mail à toi-même).
2. L'ouvrir depuis l'application Fichiers. Android demande d'autoriser l'installation depuis cette source : accepter pour cette fois.
3. Ouvrir Randodo. Au premier lancement, Chrome peut afficher brièvement une barre d'adresse tant que la vérification des liens n'est pas faite ; elle disparaît quand assetlinks.json correspond à la clé (c'est le cas pour cette APK, signée avec la clé d'importation).
4. Après les essais, désinstaller cette APK avant d'installer la version du test fermé : Android refuse une mise à jour signée par une autre clé (celle de Google Play).

## Envoyer sur Google Play

1. Play Console, ton appli, Tests, Test fermé, Créer une version.
2. Accepter Play App Signing (Google garde la clé de signature finale ; ta clé ne sert qu'à prouver que l'envoi vient de toi).
3. Envoyer `randodo-3.0.1.aab`. Notes de version : « Première version de test. »
4. Après l'envoi : Configuration, Intégrité de l'appli, Signature de l'appli. Copier l'**empreinte du certificat SHA-256 de la clé de signature de l'appli**.
5. L'ajouter dans `site/assetlinks.json`, dans la liste `sha256_cert_fingerprints`, **à côté** de celle déjà présente (ne pas la remplacer : l'APK de test l'utilise) :
   ```json
   "sha256_cert_fingerprints": [
     "DA:BA:48:65:36:BA:F5:B1:B5:0A:23:06:3D:BE:4D:70:21:A5:A2:74:27:1C:57:AC:B5:C6:9A:CA:62:09:8C:C5",
     "EMPREINTE:DE:LA:CLE:GOOGLE:PLAY"
   ]
   ```
   Pousser sur GitHub : le Worker sert ce fichier à `https://randodo.dlichtenauer.fr/.well-known/assetlinks.json` (cache GitHub Pages de quelques minutes).
6. Vérifier avec l'outil de Google (remplacer l'empreinte) :
   `https://digitalassetlinks.googleapis.com/v1/assetlinks:check?source.web.site=https://randodo.dlichtenauer.fr&relation=delegate_permission/common.handle_all_urls&target.android_app.package_name=fr.dlichtenauer.randodo&target.android_app.certificate.sha256_fingerprint=EMPREINTE`
   Réponse attendue : `"linked": true`. Vérifié le 30/12/2026 pour la clé d'importation.
7. Lancer le **rapport de pré-lancement** (automatique après l'envoi sur une piste de test) et lire les éventuelles alertes d'accessibilité ou de plantage.

## Reconstruire après un changement de la coquille

Dans l'espace de travail de Claude (ou sur un ordinateur avec JDK 17 et le SDK Android 36) :
1. Changer `appVersionCode` (toujours +1, Google refuse un code déjà envoyé) et `appVersionName` dans `android/twa-manifest.json`, puis `versionCode` et `versionName` dans `android/app/build.gradle`.
2. `./gradlew bundleRelease assembleRelease` dans le dossier `android/` (avec `JAVA_HOME` sur un JDK 17).
3. Signer l'AAB : `jarsigner -keystore randodo-upload.jks app/build/outputs/bundle/release/app-release.aab randodo`.
4. Aligner et signer l'APK : `zipalign -p 4 app-release-unsigned.apk aligned.apk` puis `apksigner sign --ks randodo-upload.jks --ks-key-alias randodo --out randodo.apk aligned.apk`.
5. Vérifier : `jarsigner -verify` et `apksigner verify --print-certs`.

Remarque : dans l'espace de travail, Maven Central limite les téléchargements ; `jcenter()` a été remplacé par `mavenCentral()` dans les fichiers Gradle et le script de construction réessaie plusieurs fois.

## Pas testé

- **Émulateur** : impossible ici (pas d'accélération matérielle dans l'espace de travail). L'appli n'a donc tourné sur aucun Android réel ou émulé : premier vrai essai à faire sur ton OnePlus.
- Comportement de la délégation de position à Chrome sur Android 16, du bouton retour et du mode hors ligne dans la coquille : à vérifier sur le téléphone (liste dans le bilan).

## Licence du SDK Android

Pour construire, j'ai accepté la licence du SDK Android (Android Software Development Kit License Agreement) dans l'espace de travail, au moment de télécharger les outils. C'est une acceptation technique nécessaire à la construction ; si tu reconstruis sur ta machine, tu l'accepteras toi-même.
