// Déménagement de l'appli vers randodo.dlichtenauer.fr.
// Sur iPhone, chaque appli installée garde ses données à part : l'ancienne (github.io) envoie donc
// une copie de ses données contre un code à 6 caractères, valable 72 h, que la nouvelle appli récupère.
import { store } from './state.js';
import { fetchJson } from './util.js';

export const NEW_HOME = 'https://randodo.dlichtenauer.fr/app/';
const API = 'https://randodo.dlichtenauer.fr/api/transfert';

export const isOldHome = () => /github\.io$/.test(location.hostname);

// Envoie une copie de toutes les données (historique, traces, lieux, envies, prénom, identité de groupe).
export async function createTransferCode() {
  const body = await store.exportAll();
  const j = await fetchJson(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }, 20000);
  if (!j || !j.code) throw new Error((j && j.error) || 'Pas de code reçu');
  return { code: j.code, until: Date.now() + (j.expiresIn || 259200) * 1000 };
}

// Récupère les données liées au code et les ajoute à celles du téléphone (rien n'est écrasé).
export async function useTransferCode(raw) {
  const code = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z2-9]{6}$/.test(code)) throw new Error('Le code fait 6 caractères, lettres et chiffres.');
  let res;
  try { res = await fetch(`${API}/${code}`, { cache: 'no-store' }); } catch { throw new Error('Pas de réseau : réessaie avec une connexion.'); }
  if (res.status === 404) throw new Error('Code inconnu ou expiré. Crée un nouveau code dans l\'ancienne appli.');
  if (!res.ok) throw new Error('Le service de transfert ne répond pas, réessaie dans un instant.');
  const text = await res.text();
  const r = await store.importAll(text);
  fetch(`${API}/${code}`, { method: 'DELETE' }).catch(() => {}); // la copie temporaire est effacée dès qu'elle a servi
  let d = null; try { d = JSON.parse(text); } catch { /* déjà vérifié par importAll */ }
  return { ...r, data: d };
}
