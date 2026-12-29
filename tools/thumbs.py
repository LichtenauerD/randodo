# Vignettes des photos du catalogue : photos/t/<nom>.webp (360 px de large, quatre fois plus légères),
# pour les cartes, la grille et les bulles de la carte. Les grandes images gardent le JPEG d'origine
# (720 px) : en WebP, le gain n'y serait que de 15 %. À relancer après tools/photos.mjs.
import pathlib
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent / 'photos'
SIZES = {'t': (360, 72)}
for d, (w0, q) in SIZES.items():
    out = ROOT / d; out.mkdir(exist_ok=True); n = 0
    for f in sorted(ROOT.glob('*.jpg')):
        dst = out / (f.stem + '.webp')
        if dst.exists() and dst.stat().st_mtime >= f.stat().st_mtime: continue
        im = Image.open(f).convert('RGB')
        w, h = im.size
        if w > w0: im = im.resize((w0, round(h * w0 / w)), Image.LANCZOS)
        im.save(dst, 'WEBP', quality=q, method=6); n += 1
    files = list(out.glob('*.webp'))
    print(d, n, 'créées ;', sum(p.stat().st_size for p in files) // 1024, 'Ko pour', len(files), 'photos')
