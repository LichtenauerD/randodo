/**
 * @OnlyCurrentDoc
 * Accès limité à cette seule feuille : le script ne peut ni lire ni modifier tes autres fichiers.
 */
/**
 * Randodo : script de la feuille de l'éditeur, version du 30 décembre 2026.
 * Il ne reçoit plus aucune donnée d'utilisateur. Deux usages seulement :
 *  - doGet : les idées de randos de la semaine (onglet « Suggestions »), lues par le serveur de Randodo ;
 *  - doPost : les avis au texte fixe envoyés par le serveur (« nouveau message », « nouveau signalement »),
 *    acceptés seulement avec la clé partagée NOTIFY_KEY (Propriétés du script), écrits dans l'onglet « Avis ».
 * Mise en place :
 *  1. Extensions > Apps Script : remplacer tout le code par ce fichier, enregistrer.
 *  2. Paramètres du projet (roue) > Propriétés du script : ajouter NOTIFY_KEY = la valeur du fichier privé.
 *  3. Déployer > Nouveau déploiement > Application web (Exécuter en tant que : moi ; Accès : tout le monde).
 *  4. Donner la nouvelle adresse au serveur (variable SCRIPT_URL du Worker randodo), vérifier, puis
 *     Gérer les déploiements > archiver l'ancien (son adresse figure dans l'historique public du dépôt).
 * Les anciens onglets (Randos, Membres, Retours, Utilisateurs) ne servent plus : voir docs/rgpd/a-supprimer.md.
 */
const SUGG = ['week', 'title', 'place', 'lat', 'lon', 'type', 'level', 'km', 'why', 'source', 'url'];
function suggestions_(classeur) {
  let f = classeur.getSheetByName('Suggestions');
  if (!f) {
    f = classeur.insertSheet('Suggestions');
    f.appendRow(SUGG);
    f.setFrozenRows(1);
    f.getRange('A:C').setNumberFormat('@');
    return [];
  }
  const lignes = f.getDataRange().getValues();
  const fuseau = Session.getScriptTimeZone();
  const out = [];
  for (let i = Math.max(1, lignes.length - 40); i < lignes.length; i++) {
    const e = {};
    SUGG.forEach(function (c, k) {
      let v = lignes[i][k];
      if (v instanceof Date) v = Utilities.formatDate(v, fuseau, 'yyyy-MM-dd');
      e[c] = v === '' ? null : v;
    });
    if (e.title) out.push(e);
  }
  return out;
}

function sortie_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

function doGet() {
  try { return sortie_({ ok: true, suggestions: suggestions_(SpreadsheetApp.getActiveSpreadsheet()) }); }
  catch (err) { return sortie_({ ok: false }); }
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const cle = PropertiesService.getScriptProperties().getProperty('NOTIFY_KEY');
    if (!cle || typeof d.key !== 'string' || d.key !== cle) return sortie_({ ok: false });
    const c = SpreadsheetApp.getActiveSpreadsheet();
    let f = c.getSheetByName('Avis');
    if (!f) { f = c.insertSheet('Avis'); f.appendRow(['date', 'avis']); f.setFrozenRows(1); }
    f.appendRow([new Date().toISOString(), String(d.message || '').slice(0, 200)]);
    const l = f.getLastRow();
    if (l > 501) f.deleteRows(2, l - 501); // 500 avis au plus
    return sortie_({ ok: true });
  } catch (err) {
    return sortie_({ ok: false });
  }
}
