#!/usr/bin/env python3
# Stempelt sw.js mit einer neuen Fassung: jede Datei mit ihrem Fingerabdruck. Vor jedem Hochladen aufrufen.
# Aufruf: fassung.py [ordner]            stempeln
#         fassung.py --pruefe [ordner]   nur nachsehen, ob der Stempel zu den Dateien passt
import datetime,glob,hashlib,json,os,re,sys
pruefe='--pruefe' in sys.argv; rest=[a for a in sys.argv[1:] if a!='--pruefe']
d=rest[0] if rest else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pfade=[*sorted(glob.glob('*.html',root_dir=d)),'manifest.webmanifest',*sorted(glob.glob('css/*.css',root_dir=d)+glob.glob('js/*.js',root_dir=d)+glob.glob('bild/*.png',root_dir=d)+glob.glob('schrift/*.woff2',root_dir=d))]
kurz=lambda p: hashlib.sha256(open(os.path.join(d,p),'rb').read()).hexdigest()[:12]
neu={p:kurz(p) for p in pfade}; neu['./']=neu['index.html']
sw=os.path.join(d,'sw.js'); t=open(sw).read(); alt=json.loads(re.search(r'^const DATEIEN = (\{.*\});$',t,re.M)[1])
if pruefe:
  if alt!=neu: raise SystemExit('FEHLER Stempel veraltet, pruefung/fassung.py ausführen: '+', '.join(sorted(k for k in {*alt,*neu} if alt.get(k)!=neu.get(k))))
  print('OK  Stempel passt'); raise SystemExit
if alt==neu: print('Nichts geändert'); raise SystemExit
name=f"{datetime.date.today():%d.%m.%Y}, {hashlib.sha256(json.dumps(neu,sort_keys=True).encode()).hexdigest()[:4]}"
t=re.sub(r'^const FASSUNG = .*$',lambda m:f"const FASSUNG = '{name}';",t,flags=re.M); t=re.sub(r'^const DATEIEN = .*$',lambda m:'const DATEIEN = '+json.dumps(neu,separators=(',',':'))+';',t,flags=re.M)
open(sw,'w').write(t); print('Fassung',name)
