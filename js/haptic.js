// Petit retour tactile aux moments qui comptent (envie, rando lancée, appui maintenu validé).
// Android : vibration très courte. iPhone (iOS 18 et plus) : Safari n'a pas de vibration, mais basculer un
// interrupteur natif caché produit le même petit choc. Rien n'est envoyé, rien n'est enregistré.
let sw = null;
export function haptic() {
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (typeof navigator.vibrate === 'function') { navigator.vibrate(9); return; }
    if (!/iPhone|iPad|iPod/.test(navigator.userAgent)) return;
    if (!sw) {
      sw = document.createElement('label');
      sw.setAttribute('aria-hidden', 'true');
      sw.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      const i = document.createElement('input');
      i.type = 'checkbox'; i.tabIndex = -1; i.setAttribute('switch', '');
      sw.appendChild(i);
      document.body.appendChild(sw);
    }
    sw.click();
  } catch { /* sans retour tactile */ }
}
