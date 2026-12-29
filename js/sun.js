// Lever et coucher du soleil, calculés sur le téléphone (équation du lever du soleil), sans réseau ni donnée envoyée.
// Précision : une ou deux minutes, pour un horizon dégagé. Au fond d'une vallée ou en forêt, la nuit tombe plus tôt.
const R = Math.PI / 180;
export function sunTimes(date, lat, lon) {
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const n = Math.round(noon.getTime() / 864e5 + 2440587.5 - 2451545.0);
  const js = n - lon / 360;
  const m = (357.5291 + 0.98560028 * js) % 360;
  const c = 1.9148 * Math.sin(m * R) + 0.02 * Math.sin(2 * m * R) + 0.0003 * Math.sin(3 * m * R);
  const lam = (m + c + 180 + 102.9372) % 360;
  const transit = 2451545.0 + js + 0.0053 * Math.sin(m * R) - 0.0069 * Math.sin(2 * lam * R);
  const dec = Math.asin(Math.sin(lam * R) * Math.sin(23.4397 * R));
  const cosw = (Math.sin(-0.833 * R) - Math.sin(lat * R) * Math.sin(dec)) / (Math.cos(lat * R) * Math.cos(dec));
  if (cosw > 1 || cosw < -1) return null; // nuit ou jour polaire : hors de la zone de l'appli
  const w = Math.acos(cosw) / R / 360;
  const at = (j) => new Date((j - 2440587.5) * 864e5);
  return { rise: at(transit - w), set: at(transit + w) };
}
export const hhmm = (d) => `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;

// Heure de départ la plus tardive pour rentrer avant le coucher du soleil : marche, petites pauses (10 %) et un quart d'heure de marge.
export function latestStart(set, minutes) {
  const t = new Date(set.getTime() - (minutes * 1.1 + 15) * 60000);
  t.setMinutes(Math.floor(t.getMinutes() / 5) * 5, 0, 0);
  return t;
}
