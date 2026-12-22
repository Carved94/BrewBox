# Dieselben Handgriffe in echtem Firefox und in WebKit (Kern von Safari). Aufruf: browser.py firefox|webkit. Alle Inhalte sind erfunden.
# Braucht selenium, dazu FIREFOX und GECKODRIVER (Pfade) oder WebKitWebDriver mit laufendem X-Server.
import json,os,sys,time,urllib.request,tempfile,struct,zlib
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import Select
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.common.action_chains import ActionChains
from selenium.webdriver.common.actions.wheel_input import ScrollOrigin
W='hafenwelt/'; U='http://127.0.0.1:8901/'; n=0; art=sys.argv[1]
def put(w,d): urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8902'+w,json.dumps(d).encode(),method='PUT'))
def repo(): return json.load(urllib.request.urlopen('http://127.0.0.1:8902/_r'))
def ok(b,t):
  global n; print('OK ' if b else 'FEHLER',f'{art}:',t,flush=True); n+=not b
P=W+'person/'
D={'ort/hafen.md':'---\nart: ort\nname: Der Hafen\nalias: Hafen\n---\n','fraktion/gilde.md':'---\nart: fraktion\nname: Gilde\n---\n',
 'person/olga.md':'---\nart: person\nname: Olga Brenn\nalias: Olga\nort: hafenwelt/ort/hafen.md\nfraktion: hafenwelt/fraktion/gilde.md\nverbindung1: familie | hafenwelt/person/till.md | Geschwister\n---\n\nWill: Ruhe vor Till.\n\n## Auf einen Blick\n\nRiecht nach Teer.\n',
 'person/till.md':'---\nart: person\nname: Till Harms\nalias: Till\nfraktion: hafenwelt/fraktion/gilde.md\n---\n','notiz/lose.md':'---\nart: notiz\nname: Olga kann nicht schwimmen\n---\n','notiz/buch.md':'---\nart: notiz\nname: Logbuch\nort: hafenwelt/ort/hafen.md\n---\n\nErster Tag.\n',
 'szene/sturm.md':'---\nart: szene\nname: Sturm\n---\n\nAnker: Es pfeift.\n','skript/rede.md':'---\nart: skript\nname: Nebelrede\n---\n\n**OLGA**\n\nDer Nebel kommt.\n\n'+'\n\n'.join(f'Zeile {i} der langen Rede.' for i in range(40))+'\n',
 'hand/steg.md':'---\nart: hand\nname: Steg\n---\n\n## Spalte 1\n- hafenwelt/szene/sturm.md\n- hafenwelt/skript/rede.md\n\n## Spalte 2\n- hafenwelt/person/olga.md\n','playmat/erste.md':'---\nart: playmat\nname: Erste Nacht\n---\n\n- hafenwelt/hand/steg.md\n'}
R={'regelwerk/statblock/krabbe.md':'---\nart: statblock\nname: Strandkrabbe\nrang: 1\ntyp: Standard\nphase2: regelwerk/statblock/krabbe-2.md\n---\n\nSG: 11\nSchwellen: 4 / 8\nTreffer: 3\nStress: 2\nAngriff: +1\n\n## Fähigkeiten\n\n### Zwicken | Aktion | Countdown 2 ↻\n\nAua.\n','regelwerk/statblock/krabbe-2.md':'---\nart: statblock\nname: Wütende Krabbe\nrang: 1\ntyp: Standard\n---\n\nTreffer: 2\n','regelwerk/gegenstand/oel.md':'---\nart: gegenstand\nname: Lampenöl\nkategorie: Verbrauchsgut\n---\n\n## Beschreibung\n\nBrennt.\n','regelwerk/loot/kiste.md':'---\nart: loot\nname: Kiste\nwuerfel: 1W4\n---\n\n## Einträge\n\n- 1–4: regelwerk/gegenstand/oel.md\n'}
for p in repo(): put('/_set',{'p':p,'t':None})
for p,t in D.items(): put('/_set',{'p':W+p,'t':t})
for p,t in R.items(): put('/_set',{'p':p,'t':t})
if art=='firefox':
  o=webdriver.FirefoxOptions(); o.binary_location=os.environ['FIREFOX']; o.add_argument('-headless'); o.set_preference('intl.accept_languages','de'); o.set_preference('browser.download.alwaysOpenPanel',False) # sonst landen die Tasten nach einem Download im Download-Fenster
  d=webdriver.Firefox(options=o,service=webdriver.FirefoxService(os.environ['GECKODRIVER']))
else:
  o=webdriver.WebKitGTKOptions(); o.binary_location=os.environ.get('MINIBROWSER','/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser'); o.add_argument('--automation')
  d=webdriver.WebKitGTK(options=o)
js=d.execute_script
def bis(f,t=12):
  e=time.time()+t
  while time.time()<e:
    try:
      w=f() if callable(f) else js('return '+f)
      if w: return w
    except Exception as x: letzter=x
    time.sleep(.06)
  return None
def E(s,text=None): return bis(lambda:next((x for x in d.find_elements(By.CSS_SELECTOR,s) if x.is_displayed() and (text is None or text in x.text)),None))
def klick(s,text=None):
  for _ in range(6):
    try:
      x=E(s,text); assert x,f'{s} {text} fehlt'; js("arguments[0].scrollIntoView({block:'center'})",x); ActionChains(d).move_to_element(x).click().perform(); return x
    except AssertionError: raise
    except Exception as f: grund=f; time.sleep(.2)
  raise SystemExit(f'{s} {text} nicht klickbar: {grund!r}'[:280])
def tippe(*k):
  a=ActionChains(d)
  for x in k: a.send_keys(x)
  a.perform()
def zu(h): js(f"location.hash='{h}'"); time.sleep(.5)
def in_repo(f,t=20): return bis(lambda:f(repo()),t)
def fertig(): klick('.fertig'); time.sleep(.2)
try:
  d.set_window_size(1500,1000); d.get(U); E('#schluessel').send_keys('gut'); klick('#anmeldung button'); E('#drin'); d.get(U+'kasten.html')
  ok(bis("document.querySelector('#stand').dataset.art==='gut'"),'angemeldet und abgeglichen'); time.sleep(.6)
  js("window.fehler=[];addEventListener('error',e=>fehler.push(e.message));addEventListener('unhandledrejection',e=>fehler.push(String(e.reason)))")
  zu('#akte/'+P+'olga.md'); klick('[data-feld="seite:Auf einen Blick"] .wert p'); ok(bis("document.activeElement.className.includes('schreiben')"),'Tipp auf den Text öffnet das Feld'); tippe(Keys.END,' Lacht nie.'); fertig(); ok(in_repo(lambda r:r[P+'olga.md']==D['person/olga.md'].replace('nach Teer.','nach Teer. Lacht nie.')),'Feld geändert, Rest gleich')
  klick('[data-feld="seite:Chronik"] .wert'); time.sleep(.2); tippe('Erster Abend'); klick('.werkzeug button','Liste'); tippe(Keys.ENTER,'Zweiter Abend'); fertig(); ok(in_repo(lambda r:'## Chronik\n\n- Erster Abend\n- Zweiter Abend\n' in r[P+'olga.md']),'Liste'); 
  klick('.fehltliste button','Stimme'); time.sleep(.2); tippe('rau'); klick('[data-feld="zeile:Will"] .verweis'); ok(bis("document.querySelector('#name').value==='Till Harms'"),'Verweis wirkt beim ersten Klick'); ok(in_repo(lambda r:'Stimme: rau' in r[P+'olga.md']),'und nichts ging verloren')
  klick('.plus','Verbinden'); time.sleep(.2); tippe('Haf'); klick('.vorschlaege .bezug','Der Hafen'); klick('.festbezug'); ok(in_repo(lambda r:'ort: hafenwelt/ort/hafen.md' in r[P+'till.md']),'Verbinden')
  zu('#akte/hafenwelt/notiz/buch.md'); klick('.wert p'); time.sleep(.2); tippe(Keys.END,Keys.ENTER); klick('.werkzeug button','Tabelle'); tippe('A',Keys.TAB,'B',Keys.TAB,'1',Keys.TAB,'2',Keys.TAB,'3'); fertig(); ok(in_repo(lambda r:'| A | B |\n| --- | --- |\n| 1 | 2 |\n| 3 |  |' in r[W+'notiz/buch.md']),'Tabelle mit Tab'+('' if '| 3 |' in repo()[W+'notiz/buch.md'] else repr(repo()[W+'notiz/buch.md'])))
  klick('.wert p'); time.sleep(.2); ActionChains(d).send_keys(Keys.HOME).key_down(Keys.SHIFT).send_keys(Keys.END).key_up(Keys.SHIFT).perform(); klick('.werkzeug button','Fett'); fertig(); ok(in_repo(lambda r:'**Erster Tag.**' in r[W+'notiz/buch.md']),'Fett')
  zu('#sammlung/eingang'); klick('.einnotiz button','Geheimnis von'); ok(bis("document.activeElement.matches('.einsuche input')"),'Eingang: Strich steht im Suchfeld'); klick('.einsuche .chips button','Olga'); ok(in_repo(lambda r:'## Geheimnisse\n\n- Olga kann nicht schwimmen' in r[P+'olga.md']),'Geheimnis angehängt')
  klick('#schnell'); tippe('Möwen lügen',Keys.ENTER); ok(in_repo(lambda r:any('name: Möwen lügen' in v for v in r.values())),'Schnellnotiz')
  zu('#akte/hafenwelt/skript/rede.md'); E('.baustein'); x=d.find_elements(By.CSS_SELECTOR,'.baustein textarea')[1]; ActionChains(d).move_to_element(x).click().perform(); tippe(Keys.END,' Er bleibt.',Keys.ENTER,'Und schweigt.'); time.sleep(.2); klick('.unterzeile'); ok(in_repo(lambda r:'Der Nebel kommt. Er bleibt.\n\nUnd schweigt.\n\nZeile 0' in r[W+'skript/rede.md']),'Skript-Bausteine')
  # Bild
  def png(b,h): z=b''.join(b'\0'+b'\x30\x80\x60'*b for _ in range(h)); c=lambda t,v: struct.pack('>I',len(v))+t+v+struct.pack('>I',zlib.crc32(t+v)); return b'\x89PNG\r\n\x1a\n'+c(b'IHDR',struct.pack('>IIBBBBB',b,h,8,2,0,0,0))+c(b'IDAT',zlib.compress(z))+c(b'IEND',b'')
  f=tempfile.NamedTemporaryFile(suffix='.png',delete=False); f.write(png(2400,1200)); f.close()
  zu('#akte/hafenwelt/ort/hafen.md'); js("document.querySelector('.bildplatz').click=()=>{};const i=document.querySelector('body>input[type=file]');i.hidden=false;i.style.cssText='position:fixed;left:0;top:0;z-index:99'")
  if art=='firefox':
    d.find_element(By.CSS_SELECTOR,'body>input[type=file]').send_keys(f.name); ok(bis("document.querySelector('.bildknopf img')?.naturalWidth===2000"),'Bild verkleinert'); ok(in_repo(lambda r:'bild: ' in r[W+'ort/hafen.md']),'Bild hochgeladen')
  js("document.querySelector('body>input[type=file]').hidden=true")
  # Netz
  zu('#sammlung/netz'); E('.punkt'); js("document.querySelector('[data-k=\"blick:gruppen\"]').click()"); time.sleep(.8); r=js("const r=document.querySelector('.netzfeld').getBoundingClientRect();return [...document.querySelectorAll('.punkt .scheibe')].map(x=>x.getBoundingClientRect()).every(q=>q.left>r.left&&q.right<r.right&&q.top>r.top&&q.bottom<r.bottom)"); ok(r and len(d.find_elements(By.CSS_SELECTOR,'.punkt'))==2,'Netz ganz im Bild'); q=js("const q=document.querySelector('.punkt[aria-label=\"Olga Brenn\"] .scheibe').getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2]"); a=ActionChains(d); a.w3c_actions.pointer_action.move_to_location(int(q[0]),int(q[1])); a.click().perform(); ok(E('.netzseite') and 'Geschwister' in E('.netzseite').text,'Person gewählt')
  if art=='firefox': d.save_screenshot('/tmp/brewbox-pruefung/ff_netz.png')
  # Für Spieler
  zu('#akte/'+P+'olga.md'); klick('[data-feld="seite:Für Spieler"] .wert'); time.sleep(.2); tippe('Eine Lotsin.'); fertig(); klick('[data-k=weitergeben]'); ok(bis("document.querySelector('.spielerblatt').textContent.includes('Eine Lotsin.')"),'Für Spieler: Blatt')
  ST="document.querySelector('.exportrechts [role=status]').textContent"; klick('[data-k=kopiere]'); ok(bis(ST+".startsWith('Kopiert')"),'Text kopiert: '+js('return '+ST))
  if d.find_elements(By.CSS_SELECTOR,'[data-k=bildkopie]'): klick('[data-k=bildkopie]'); ok(bis(ST+".startsWith('Bild kopiert')"),'Bild kopiert: '+js('return '+ST))
  klick('[data-k=bilddatei]'); ok(bis(ST+".startsWith('Das Bild liegt')"),'Bild gesichert: '+js('return '+ST))
  # Zeit
  zu('#uhr/'); klick('[data-k=ereignisneu]'); ok(bis("document.activeElement.id==='name'"),'Ereignis: Name gleich tippbar'); tippe('Nebel steigt',Keys.ENTER); ok(in_repo(lambda r:any('name: Nebel steigt' in v for v in r.values())),'Ereignis angelegt')
  zu('#uhr/'); klick('[data-k=zeitvergeht]'); E('.zeitfenster'); klick('[data-k=uebernehmen]'); klick('.zeitfenster .steht button','Ist passiert'); ok(in_repo(lambda r:'tag: 2' in r.get(W+'zeit/kalender.md','') and any('name: Nebel steigt' in v and 'stand: passiert' in v for v in r.values())),'Lange Rast, Ereignis bestätigt'); ok(bis("!document.querySelector('.zeitfenster')"),'Fenster zu')
  # Nachtrag mit Text, offener Faden, abhaken
  h_=js('return location.href'); d.get(U+'spieltisch.html'); E('#nachtragknopf,#mehrknopf'); time.sleep(.6); js("document.querySelector('#nachtragknopf').click()"); E('[data-k=nabend]').send_keys('Olga fiel vom Steg.'); ok(bis("[...document.querySelectorAll('[data-k=ngenannt] .nachkarte')].some(x=>x.textContent.includes('Olga'))"),'Nachtrag zeigt Genannte'); E('[data-k=nfaeden]').send_keys('Till sucht das Boot.'); klick('.nachfuss .haupt'); klick('.nachfuss .haupt'); ok(in_repo(lambda r:any('/protokoll/' in k and '- Till sucht das Boot.' in v for k,v in r.items())),'Faden im Protokoll')
  d.get(U+'kasten.html#uhr/'); ok(bis("document.querySelector('.faeden')?.innerText.includes('Till sucht das Boot')"),'Faden auf der Weltenuhr'); klick('.fadenhaken'); ok(in_repo(lambda r:any('**Erledigt:** Till sucht das Boot.' in v for v in r.values())),'Faden abgehakt'); d.get(h_); time.sleep(1); js("window.fehler??=[]")
  zu('#uhr/'); klick('.gewesen button','Doch offen'); ok(in_repo(lambda r:any('name: Nebel steigt' in v and 'stand: passiert' not in v for v in r.values())),'versehentlich Abgehaktes wieder offen'); ok(E('.steht','Nebel steigt'),'steht wieder an')
  # Die Seite muss einem Auswahlfeld sofort folgen, auch wenn das Loslassen der Maus darin verschwindet.
  js("document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"); Select(E('[data-k=uhrholen]')).select_by_index(1); ok(E('.uhr.ohneuhr'),'ohne Countdown auf die Weltenuhr geholt, sofort zu sehen'); d.save_screenshot(f'/tmp/brewbox-pruefung/{art}_uhr.png')
  for x in ('kalender','ablauf'): zu(f'#{x}/'); ok(E('.monat' if x=='kalender' else '.ablauf table') and js('return document.documentElement.scrollWidth<=innerWidth'),x); d.save_screenshot(f'/tmp/brewbox-pruefung/{art}_{x}.png')
  # Lange Texte, eigener Abschnitt, Lore, Zeitleiste
  zu('#akte/'+W+'ort/hafen.md'); klick('[data-k="plus:teil:Ausführlich/Beschreibung"]'); time.sleep(.3); tippe('Teer und Salz.'); klick('.leithilfe summary'); time.sleep(.2); ok(js("return !document.querySelector('.leithilfe').open&&document.activeElement.className.includes('schreiben')"),'Leitfragen zuklappen, das Feld bleibt offen'); tippe(' Und Nebel.'); fertig(); ok(in_repo(lambda r:'## Ausführlich\n\n### Beschreibung\n\nTeer und Salz. Und Nebel.' in r[W+'ort/hafen.md']),'lange Beschreibung')
  klick('[data-k=abschnittneu]'); ok(bis("document.activeElement.matches('.titelfeld input')"),'Titelfeld gleich tippbar'); tippe('Der Brunnen',Keys.ENTER); ok(bis("document.activeElement.className.includes('schreiben')"),'Abschnitt gleich offen'); tippe('Salzig.'); fertig(); ok(in_repo(lambda r:'### Der Brunnen\n\nSalzig.' in r[W+'ort/hafen.md']),'eigener Abschnitt')
  zu('#geschichte/'); klick('[data-k="zlstart:0"]'); ok(bis("document.activeElement.dataset.k==='zf:name'"),'Formular: Name gleich tippbar'); tippe('Die Flut'); klick('[data-k=zfertig]'); ok(in_repo(lambda r:any('name: Die Flut' in v and 'von: -60' in v for v in r.values())),'Vergangenes eingetragen')
  klick('[data-k=zlneu]'); time.sleep(.2); tippe('Das Alter'); klick('[data-k="zw:Zeitalter"]'); klick('[data-k="zf:wann"]'); tippe('vor 300 Jahren bis vor 60 Jahren'); klick('[data-k=zfertig]'); ok(bis("document.querySelector('.zlalter')?.textContent==='Das Alter'"),'Zeitalter'); klick('[data-k=zlalles]'); time.sleep(.3)
  klick('[data-k=zlsetzen]'); q=js("const q=document.querySelector('.zeitleiste').getBoundingClientRect();return [q.left,q.top]"); a=ActionChains(d,duration=40); z=a.w3c_actions.pointer_action; z.move_to_location(int(q[0]+200),int(q[1]+250)); z.pointer_down(); z.move_to_location(int(q[0]+260),int(q[1]+250)); z.move_to_location(int(q[0]+330),int(q[1]+250)); z.pointer_up(); a.perform(); ok(bis("document.querySelector('[data-k=\"zf:bis\"]')?.value.length>0"),'auf die Leiste gezeichnet: '+str(js("return document.querySelector('[data-k=\"zf:wann\"]')?.value+' bis '+document.querySelector('[data-k=\"zf:bis\"]')?.value"))); klick('[data-k=zfab]')
  klick('[data-k=zlnah]'); klick('[data-k=zlnah]'); time.sleep(.2)
  v=js("return document.querySelector('.zlachse').textContent"); a=ActionChains(d,duration=40); z=a.w3c_actions.pointer_action; z.move_to_location(int(q[0]+400),int(q[1]+300)); z.pointer_down(); z.move_to_location(int(q[0]+300),int(q[1]+300)); z.move_to_location(int(q[0]+100),int(q[1]+300)); z.pointer_up(); a.perform(); ok(bis(lambda: js("return document.querySelector('.zlachse').textContent")!=v),'Leiste verschoben'); klick('[data-k=zlalles]'); time.sleep(.3)
  if art=='firefox': v=js("return document.querySelector('.zlachse').textContent"); ActionChains(d).scroll_from_origin(ScrollOrigin.from_element(E('.zeitleiste')),0,-600).perform(); ok(bis(lambda: js("return document.querySelector('.zlachse').textContent")!=v),'Mausrad zoomt'); klick('[data-k=zlalles]'); time.sleep(.3)
  klick('.zlding','Die Flut'); ok(bis("document.querySelector('.zlseite h2')?.textContent==='Die Flut'"),'ausgewählt'); d.save_screenshot(f'/tmp/brewbox-pruefung/{art}_geschichte.png'); ok(js('return document.documentElement.scrollWidth<=innerWidth'),'kein Querscroll'); klick('[data-k="zla:liste"]'); ok(E('.zlliste li'),'Liste'); klick('[data-k="zla:balken"]')
  zu('#sammlung/lore'); klick('[data-k="lorenneu:Legende"]'); ok(bis("document.activeElement.id==='name'"),'Lore aus dem Leitfaden'); tippe('Die Seekuh',Keys.ENTER); ok(in_repo(lambda r:any('name: Die Seekuh' in v and 'unterart: Legende' in v for v in r.values())),'Lore angelegt')
  # Regelwerk: Gegner ändern, Encounter bauen, Loot ziehen und ausgeben
  zu('#akte/regelwerk/statblock/krabbe.md'); klick('[data-k="r:bearbeiten"]'); klick('[data-k="r:tp"]'); js("document.activeElement.select()"); tippe('4',Keys.ENTER); ok(in_repo(lambda r:'Treffer: 4' in r['regelwerk/statblock/krabbe.md']),'Gegner geändert'); klick('[data-k="r:f:0t"]'); tippe(Keys.END,' Sehr.'); klick('[data-k="r:bearbeiten"]'); ok(in_repo(lambda r:'Aua. Sehr.' in r['regelwerk/statblock/krabbe.md']),'Fähigkeit geändert')
  zu('#sammlung/encounter'); klick('[data-k="r:eneu"]'); E('.kpkasten'); klick('#name'); time.sleep(.2); js("document.querySelector('#name').select()"); tippe('Kampf am Strand',Keys.ENTER); ok(in_repo(lambda r:any('name: Kampf am Strand' in v for v in r.values())),'Encounter angelegt'); klick('[data-k="r:erste"]'); klick('.auswahlzeile button','+1'); time.sleep(.3); klick('.auswahlzeile button','+1'); klick('[data-k=fensterzu]'); ok(bis("document.querySelectorAll('.gegnerzeile').length===2&&document.querySelector('.kpkasten').innerText.includes('4 von 15')"),'zwei Gegner, Kampfpunkte stimmen: '+js("return document.querySelector('.kpkasten').innerText.split('\\n')[0]")); klick('[data-k="r:tischauf"]')
  if art=='firefox': d.save_screenshot('/tmp/brewbox-pruefung/ff_encounter.png')
  zu('#akte/regelwerk/loot/kiste.md'); klick('[data-k="r:w0"]'); klick('[data-k="r:g0a"]'); klick('[aria-label="Anderer Name"]'); tippe('Mira'); klick('.zeitfenster .haupt'); ok(in_repo(lambda r:'| Mira | 1 |' in r.get(W+'beute/verteilt.md','')),'Loot gezogen und ausgegeben')
  d.get(U+'spieltisch.html'); klick('.kampfauf'); E('.kampfbrett'); V=lambda: js("return document.querySelector('#bogen .gegner .spur.tp').querySelectorAll('.voll').length")
  for i in range(1,5): klick(f'#bogen .gegner [aria-label="Treffer {i}"]')
  ok(bis(lambda:V()==4),f'vier schnelle Treffer: {V()}'); klick('.phasenknopf'); ok(bis("document.querySelector('#bogen .gegner').innerText.includes('Wütende Krabbe')&&!document.querySelector('#bogen .gegner .spur.tp .voll')"),'Phase 2'); klick('[data-k=kneu]'); klick('[data-k=kneu]'); ok(bis("document.querySelector('#bogen .gegner').querySelector('.phasenwahl [aria-pressed=true]').textContent==='Phase 1 läuft'"),'Neu beginnen'); d.save_screenshot(f'/tmp/brewbox-pruefung/{art}_kampf.png'); ok(js('return document.documentElement.scrollWidth<=innerWidth'),'Kampf ohne Querscroll'); klick('[data-k=zurueck]'); js("getComputedStyle(document.querySelector('#mehrknopf')).display!=='none'&&document.querySelector('#mehrknopf').click()"); klick('#raeumen')
  # Leisten, Menü und Stimmung
  d.get(U+'kasten.html'); E('#welt .sammlung'); zu('#akte/'+P+'olga.md'); E('#name'); d.set_window_size(1900,1000); b=lambda s:js("return Math.round(document.querySelector(arguments[0]).getBoundingClientRect().width)",s)
  v=b('#welt'); ActionChains(d).drag_and_drop_by_offset(E('#ziehlinks'),80,0).perform(); ok(abs(b('#welt')-v-80)<3,f'Leiste breiter gezogen {v} {b("#welt")}'); E('#linksknopf').click(); ok(bis("!document.querySelector('#welt').offsetParent"),'eingeklappt'); E('#linksknopf').click(); ok(bis("!!document.querySelector('#welt').offsetParent"),'und zurück')
  klick('[data-k=menueanpassen]'); klick('[data-k="z:notiz:hoch"]'); ok(js("return document.activeElement.dataset.k")=='z:notiz:hoch','Zeile verschoben, Fokus bleibt'); klick('[data-k=menuezurueck]'); klick('[data-k=menueanpassen]')
  klick('[data-k=uhr]'); klick('[data-k=stimmung]'); klick('[data-k="st:farbe:moos"]'); ok(bis("document.documentElement.dataset.stimmung==='moos'") and in_repo(lambda r:'farbe: moos' in r.get(W+'stimmung/stimmung.md','')),'Farbe der Welt')
  bild=os.path.join(tempfile.mkdtemp(),'h.png'); z=lambda a,c:struct.pack('>I',len(c))+a+c+struct.pack('>I',zlib.crc32(a+c)); open(bild,'wb').write(b'\x89PNG\r\n\x1a\n'+z(b'IHDR',struct.pack('>IIBBBBB',64,36,8,2,0,0,0))+z(b'IDAT',zlib.compress((b'\0'+b'\x50\x30\x60'*64)*36))+z(b'IEND',b''))
  if art=='firefox': # WebKitGTK öffnet hier keine Bilder aus dem Speicher, das gilt auch für die Bilder der Akten
    d.find_element(By.CSS_SELECTOR,'.stimmungsfenster input[type=file]').send_keys(bild); ok(bis("document.querySelector('#hintergrund:not([hidden]) img')?.naturalWidth===64"),'Hintergrundbild'); ok(bis("document.querySelector('.weltkopf.mitbild img')?.naturalWidth===64"),'Bild oben auf der Weltenuhr')
    klick('[data-k="st:banner:grund"]'); klick('[data-k="fensterzu"]'); zu('#akte/hafenwelt/ort/hafen.md'); ok(bis("document.querySelector('.aktenbanner .bannerbild')?.naturalWidth===2000&&document.querySelector('#hintergrund img:last-child')?.naturalWidth===768"),'Banner und verschwommener Hintergrund'); klick('[data-k=ausschnitt]'); x=E('.ausschnittrahmen'); h=js('return arguments[0].offsetTop',x); ActionChains(d).drag_and_drop_by_offset(x,0,40).perform(); ok(js('return arguments[0].offsetTop',x)>h+20,'Bereich geschoben'); klick('[data-k=ausschnittgut]'); ok(in_repo(lambda r:'ausschnitt: ' in r[W+'ort/hafen.md']),'Bereich gemerkt'); klick('[data-k=uhr]'); klick('[data-k=stimmung]')
  klick('[data-k="fensterzu"]')
  Select(E('#weltwahl')).select_by_value('+'); E('.weltzeile'); klick('[data-k=weltname]'); tippe('Zweite Welt',Keys.ENTER); ok(bis("document.querySelector('.weltkopf h1')?.textContent==='Zweite Welt'"),'neue Welt'); Select(E('#weltwahl')).select_by_value('hafenwelt'); bis("document.querySelector('.weltkopf h1')?.textContent==='Hafenwelt'")
  d.set_window_size(1500,1000)
  # Druck und Review
  d.get(U+'kasten.html'); E('#welt .sammlung'); zu('#akte/'+P+'olga.md'); klick('[data-k=drucken]'); ok(bis("document.querySelectorAll('.druckseiten canvas').length===1"),'Druckvorschau'); klick('[data-k="druck:rueckseite"]'); ok(bis("document.querySelectorAll('.druckseiten canvas').length===2"),'mit Rückseite'); klick('[data-k=pdf]'); ok(bis("document.querySelector('.druckrechts [role=status]').textContent.startsWith('Fertig')",30),'PDF: '+js("return document.querySelector('.druckrechts [role=status]').textContent")[:30]); ok(in_repo(lambda r:'gedruckt: ' in r[P+'olga.md']),'Druck vermerkt')
  # Firefox zeigt das PDF gleich in einem eigenen Tab. Im Hintergrund stünde sonst alles still, auch der Teleprompter.
  haupt=d.current_window_handle; bis(lambda:len(d.window_handles)>1,4)
  for h in [x for x in d.window_handles if x!=haupt]: d.switch_to.window(h); d.close()
  d.switch_to.window(haupt); ok(bis("document.visibilityState==='visible'"),'BrewBox wieder vorn')
  d.set_script_timeout(30); x=d.execute_async_script('''const f=arguments[0];import('./js/druck.js').then(async m=>{const c=document.createElement('canvas');c.width=c.height=10;const b=await new Promise(r=>c.toBlob(r,'image/jpeg'));const p=m.alsPdf([{breit:210,hoch:297,b:10,h:10,jpeg:new Uint8Array(await b.arrayBuffer())}],'Prüfung');f((await p.slice(0,8).text())+' '+p.type)}).catch(e=>f(String(e)))'''); ok(x=='%PDF-1.4 application/pdf','PDF gebaut: '+x)
  zu('#sammlung/druck'); klick('[data-k=gestalten]'); ok(bis("document.querySelector('.ksurteil')?.innerText.includes('Kontrast')"),'Baukasten')
  x=d.execute_async_script('''const f=arguments[0];Promise.all(['kartenstil','satz'].map(n=>import('./js/'+n+'.js'))).then(async([m])=>{const E=m.ENTWUERFE,aus=[];for(const [i,a] of Object.keys(m.ACHSEN.aufbau.werte).entries())for(const b of ['farbe','ein','strich']){const r={...E[i%4],aufbau:a,bild:b,rahmen:Object.keys(m.ACHSEN.rahmen.werte)[(i*3+b.length)%9],ruecken:Object.keys(m.ACHSEN.ruecken.werte)[i]};await m.ladeSchriften(r);const k=await m.setzeKarte({name:'Möwenklinge',art:'Waffe',zeichnung:'waffe',werte:[['Schaden','W8']],text:'Rostet nie.'},r),q=await m.setzeRuecken(r,'Hafen'),c=document.createElement('canvas');c.width=744;c.height=1039;const g=c.getContext('2d');for(const z of [k.vorn,q]){g.clearRect(0,0,744,1039);z(g,0,0);const p=g.getImageData(0,0,744,1039).data,s=new Set();for(let j=0;j<p.length;j+=4001*4)s.add(p[j]+','+p[j+1]+','+p[j+2]);if(s.size<2)aus.push(a+b)}}f(aus.length?'leer: '+aus:'gut')}).catch(e=>f(String(e)))'''); ok(x=='gut','alle Aufbauten und Bildarten gemalt: '+x)
  if art=='firefox': d.save_screenshot('/tmp/brewbox-pruefung/ff_druck.png')
  zu('#akte/'+P+'till.md'); klick('[data-k=zumreview]'); ok(bis("document.activeElement.matches('.wunschform input')"),'Wunsch gleich tippbar'); tippe('Ausarbeiten',Keys.ENTER); ok(in_repo(lambda r:'auftrag: Ausarbeiten' in r[P+'till.md']),'Auftrag vorgemerkt')
  alt=repo()[P+'till.md']; put('/_set',{'p':W+'vorschlag/till.md','t':f'---\nart: vorschlag\nname: Till\nziel: {P}till.md\nauftrag: Ausarbeiten\n---\n\n{alt}\n=== NEU ===\n{alt.rstrip()}\n\n## Auf einen Blick\n\nLeise.\n'}); js("import('./js/abgleich.js').then(m=>m.abgleichen())"); zu('#sammlung/review'); klick('.vorschlag .haupt'); ok(in_repo(lambda r:'Leise.' in r[P+'till.md'] and 'auftrag' not in r[P+'till.md']),'Vorschlag übernommen')
  # Tippen und sofort die Seite wechseln. WebKit ließ dabei früher den Speicher offen liegen, und die nächste Seite blieb leer.
  d.set_script_timeout(20); haengt=fehlt=0
  for r in range(10):
    d.get(U+'kasten.html#akte/'+P+'till.md'); klick('[data-feld="seite:Auf einen Blick"] .wert'); time.sleep(.15); tippe(Keys.END,f' w{r}'); time.sleep([0,.05,.2,.39,.41][r%5]); d.get(U+'spieltisch.html')
    x=d.execute_async_script('''const [w,f]=arguments;setTimeout(()=>f('HAENGT'),5000);import('./js/speicher.js').then(async m=>{await m.setzeAngabe('diag',1);await m.aendere('x/y.md',()=>undefined);for(let i=0;i<20;i++){const t=(await m.hole('hafenwelt/person/till.md')).text;if(t.includes(w)||i===19)return f(t);await new Promise(r=>setTimeout(r,100))}})''',f'w{r}'); haengt+=x=='HAENGT'; fehlt+=x!='HAENGT' and f'w{r}' not in x
  ok(not haengt and not fehlt,f'Seite gewechselt beim Tippen: {haengt} von 10 hängen, {fehlt} verloren')
  # Spieltisch
  d.get(U+'spieltisch.html'); klick('.oeffne','Steg'); bis("document.querySelectorAll('#matte .karte').length===3"); time.sleep(.5)
  js("window.fehler=[];addEventListener('error',e=>fehler.push(e.message));addEventListener('unhandledrejection',e=>fehler.push(String(e.reason)))")
  g=next(k for k in d.find_elements(By.CSS_SELECTOR,'#matte .karte') if 'Sturm' in k.text).find_element(By.CSS_SELECTOR,'.griff'); z=next(k for k in d.find_elements(By.CSS_SELECTOR,'#matte .karte') if 'Olga' in k.text)
  a=ActionChains(d,duration=40).move_to_element(g).click_and_hold(); a.move_by_offset(12,8); m=js("const a=arguments[0].getBoundingClientRect(),b=arguments[1].getBoundingClientRect();return [b.left+b.width/2-a.left-a.width/2,b.bottom-8-a.top-a.height/2]",g,z)
  for i in range(8): a.move_by_offset(int((m[0]-12)/8),int((m[1]-8)/8))
  a.release().perform(); ok(in_repo(lambda r:'## Spalte 2\n' in r[W+'hand/steg.md'] and 'szene/sturm.md' in r[W+'hand/steg.md'].split('## Spalte 2')[1]),'Karte in andere Spalte gezogen')
  # Akten hintereinander: Olga auf den Reiter einer zweiten Akte, dann nach vorn holen
  put('/_set',{'p':W+'hand/steg.md','t':repo()[W+'hand/steg.md'].rstrip()+'\n- '+P+'till.md\n'}); js("import('./js/abgleich.js').then(m=>m.abgleichen())"); ok(bis("document.querySelectorAll('#matte .karte.akte').length===2"),'zwei Akten'); time.sleep(.5)
  g,z=[k.find_element(By.CSS_SELECTOR,'.griff') for k in d.find_elements(By.CSS_SELECTOR,'#matte .karte.akte')]
  js("arguments[0].scrollIntoView({block:'center'})",g); a=ActionChains(d,duration=40).move_to_element(g).click_and_hold(); a.move_by_offset(12,8).perform()
  for _ in range(4): ActionChains(d,duration=80).move_to_element(z).perform()
  ActionChains(d).release().perform(); ok(in_repo(lambda r:'\nbuendel: ' in r[W+'hand/steg.md']),'Akten hintereinander gelegt'); time.sleep(.4)
  if bis("document.querySelector('.hinten')"):
    h=js("return document.querySelector('.hinten').textContent"); klick('.hinten'); ok(bis(f"document.querySelector('.buendel .karte h2').textContent==={json.dumps(h)}"),'hintere nach vorn geholt')
  klick('#furchtdazu'); ok(bis("document.querySelector('#furcht b').textContent==='1'"),'Furcht')
  x=next(k for k in d.find_elements(By.CSS_SELECTOR,'#matte .karte') if 'Nebelrede' in k.text).find_element(By.CSS_SELECTOR,'.auf'); js("arguments[0].scrollIntoView({block:'center'})",x); x.click(); klick('[data-p=prompter]'); time.sleep(.3); s="document.querySelector('#bogen .rolle').scrollTop"; a0=js('return '+s); tippe(' '); time.sleep(1.6); a1=js('return '+s); tippe(' '); ok(a1>a0+12,f'Teleprompter läuft: {a0:.0f} -> {a1:.0f}'); time.sleep(.2); a1=js('return '+s); time.sleep(.5); ok(abs(js('return '+s)-a1)<2,'und hält an'); tippe(Keys.ESCAPE); tippe(Keys.ESCAPE)
  klick('.karte .kartenstift'); d.switch_to.frame(E('#seitenkasten iframe')); ok(bis("document.querySelector('#name')?.value?.length>2"),'Kasten daneben'); d.switch_to.default_content(); klick('#seitenzu')
  put('/_set',{'p':W+'protokoll/eins.md','t':f"---\nart: protokoll\nname: Session 1: Nebel\nnummer: 9\ntag: 2099-01-05\n---\n\n## Ereignisse\n\n- Das Schiff läuft auf.\n  → betrifft: {W}ort/hafen.md\n"}); js("import('./js/abgleich.js').then(m=>m.abgleichen())"); time.sleep(1); ok(js('return fehler')==[],'bis hier keine Programmfehler'); d.get(U+'kasten.html#chronik/'); js("window.fehler=[];addEventListener('error',e=>fehler.push(e.message));addEventListener('unhandledrejection',e=>fehler.push(String(e.reason)))"); ok(bis("document.querySelectorAll('.cereignis .akteverweis').length===1"),'Chronik'); klick('.csession .plus','Ereignis'); time.sleep(.2); tippe('Olga pfeift.'); klick('[data-k=cfsichern]'); ok(in_repo(lambda r:f'- Olga pfeift.\n  → betrifft: {P}olga.md' in r[W+'protokoll/eins.md']),'Ereignis eingetragen'); klick('.cereignis .akteverweis'); ok(bis("document.querySelectorAll('.inchronik li').length===1"),'Akte zeigt es')
  ok(js('return fehler')==[],'keine Programmfehler '+str(js('return fehler')))
except (Exception,SystemExit) as x:
  ok(False,f'abgebrochen: {type(x).__name__} {str(x)[:300]}'); import traceback; traceback.print_exc(limit=2)
  try: d.save_screenshot(f'/tmp/brewbox-pruefung/{art}_fehler.png')
  except Exception: pass
finally: d.quit()
print(f'Fehler {art}:',n); raise SystemExit(n>0)
