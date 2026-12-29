# Vignettes des photos du catalogue : photos/t/<nom>.webp (360 px de large), pour les cartes, la grille et la carte.
# Les photos d'origine (720 px) restent pour les grandes images. À relancer après tools/photos.mjs.
import pathlib
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent / 'photos'
OUT = ROOT / 't'; OUT.mkdir(exist_ok=True)
n = 0
for f in sorted(ROOT.glob('*.jpg')):
    dst = OUT / (f.stem + '.webp')
    if dst.exists() and dst.stat().st_mtime >= f.stat().st_mtime: continue
    im = Image.open(f).convert('RGB')
    w, h = im.size
    if w > 360: im = im.resize((360, round(h * 360 / w)), Image.LANCZOS)
    im.save(dst, 'WEBP', quality=72, method=6)
    n += 1
print(n, 'vignettes créées ;', sum(p.stat().st_size for p in OUT.glob('*.webp')) // 1024, 'Ko au total pour', len(list(OUT.glob('*.webp'))), 'photos')
