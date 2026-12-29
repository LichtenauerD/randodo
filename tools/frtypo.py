# Espaces insécables de la typographie française dans une page HTML : avant « : ; ! ? » et à l'intérieur des
# guillemets, seulement dans le texte (jamais dans les balises, les scripts ni les styles).
import re, sys
def frtypo(html):
    out, skip = [], None
    for part in re.split(r'(<[^>]+>)', html):
        if part.startswith('<'):
            m = re.match(r'<\s*(/?)\s*(script|style)\b', part, re.I)
            if m: skip = None if m.group(1) else m.group(2).lower()
            out.append(part); continue
        if skip: out.append(part); continue
        part = re.sub(r' ([:;!?»])', '&nbsp;\\1', part)
        part = part.replace('« ', '«&nbsp;')
        out.append(part)
    return ''.join(out)
if __name__ == '__main__':
    for f in sys.argv[1:]:
        s = open(f, encoding='utf-8').read(); t = frtypo(s)
        if t != s: open(f, 'w', encoding='utf-8').write(t); print(f, s.count(' :') - t.count(' :'), 'deux-points corrigés')
