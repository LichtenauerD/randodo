// Diagnostic en lecture seule du script Google de la communauté : quelle version est en ligne ?
import { readFileSync } from 'node:fs';
const url = readFileSync('js/config.js', 'utf8').match(/communityUrl:\s*'([^']+)'/)[1];
const r = await fetch(url, { redirect: 'follow' });
const txt = await r.text();
let d; try { d = JSON.parse(txt); } catch { console.log('Réponse non JSON', r.status, txt.slice(0, 300)); process.exit(0); }
console.log('statut', r.status, 'ok', d.ok, 'clés', Object.keys(d).join(','));
console.log('membres', (d.members || []).length, 'randos', (d.entries || []).length, 'suggestions', (d.suggestions || []).length);
console.log('compteur solo présent :', 'solo' in d, d.solo);
console.log('pid dans les randos (version récente) :', (d.entries || []).some((e) => 'pid' in e));
console.log('membres :', (d.members || []).map((m) => `${m.who}(${m.lieux || 0})`).join(', '));
