# Normalizeaza o captura de text (capture.js) inainte de comparatie: scoate emoji-urile, ca diferentele sa arate doar schimbarile reale.
# Folosire: python3 normcap.py captura.json captura_norm.json
# v0.8: emoji-urile de pe randurile tabelelor (devenite iconite SVG). v0.33: TOATE emoji-urile (Unicode Extended_Pictographic, fara
# (c) si (R), plus selectorul de varianta U+FE0F) si spatiul de dupa ele: la 0.33 emoji-urile devin iconite desenate (SVG, fara text),
# iar spatiul dintre iconita si text il da CSS-ul. Aceeasi regula ca `check_translation.js --strip-emoji`. Apoi, ca inainte, spatiile de
# la sfarsitul randurilor. Intervalele: emoji_ranges.json.
import json,re,sys
# 0.33 (fix-ul 47a): intervalele vin din emoji_ranges.json (definitia unica, scrisa o data de emoji_ranges_gen.js), aceeasi pentru
# testul zero emoji si check_translation --strip-emoji; nu se mai scriu in cod.
import os
EP=[tuple(r) for r in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'emoji_ranges.json'),encoding='utf8'))['ranges']]
CLS=''.join((chr(a) if a==b else chr(a)+'-'+chr(b)) for a,b in EP)
EMO=re.compile('['+re.escape(CLS).replace('\\-','-')+']\ufe0f? ?')
def norm(o):
    if isinstance(o,dict): return {k:norm(v) for k,v in o.items()}
    if isinstance(o,list): return [norm(v) for v in o]
    if isinstance(o,str): return re.sub(r'[ \t]+(\n|$)',r'\1',EMO.sub('',o.replace('\ufe0f','')))
    return o
if __name__=='__main__':
    json.dump(norm(json.load(open(sys.argv[1]))),open(sys.argv[2],'w'),ensure_ascii=False)
