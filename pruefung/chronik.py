# Die Chronik: Sessions lesen, filtern, nachtragen, Verweise in beide Richtungen. Alle Inhalte sind erfunden.
import asyncio,json,urllib.request,time
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/c_'; n=0; W='hafenwelt/'
def put(w,d): urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8902'+w,json.dumps(d).encode(),method='PUT'))
def repo(): return json.load(urllib.request.urlopen('http://127.0.0.1:8902/_r'))
def ok(b,t):
  global n; print('OK ' if b else 'FEHLER',t,flush=True); n+=not b
async def bis(pg,js,t=6):
  e=time.time()+t
  while time.time()<e:
    if await pg.evaluate(js): return True
    await asyncio.sleep(.04)
  return False
async def repo_bis(f,t=15):
  e=time.time()+t
  while time.time()<e:
    if f(repo()): return True
    await asyncio.sleep(.1)
  return False
O=W+'person/olga.md'; H=W+'ort/hafen.md'; S1=W+'protokoll/2026-01-05.md'; S2=W+'protokoll/2026-02-09.md'
D={'person/olga.md':f'---\nart: person\nname: Olga Brenn\n---\n\n## Auf einen Blick\n\nLotsin.\n','person/till.md':'---\nart: person\nname: Till Harms\n---\n\n## Chronik\n\n- **05.01.2026:** Das Schiff läuft auf.\n- Von Hand.\n','ort/hafen.md':'---\nart: ort\nname: Der Hafen\nalias: Hafen\n---\n',
'hand/steg.md':'---\nart: hand\nname: Steg\n---\n\n## Spalte 1\n- hafenwelt/person/olga.md\n- hafenwelt/sc/mara.md\n','playmat/erste.md':'---\nart: playmat\nname: Erste Nacht\n---\n\n- hafenwelt/hand/steg.md\n',
'szene/sturm.md':'---\nart: szene\nname: Sturm\n---\n\nAnker: Es pfeift.\n',
'protokoll/2026-01-05.md':f'---\nart: protokoll\nname: Session 1: Ankunft im Nebel\nnummer: 1\ntag: 2026-01-05\n---\n\n## Auf einen Blick\n\nDie Gruppe kommt an. Olga Brenn winkt.\n\n## Ereignisse\n\n- Das Schiff läuft auf.\n  - zwei Planken\n  Zweite Zeile.\n  → betrifft: {H} | {W}szene/sturm.md | Mara\n  → weiß davon: Der Graf über seine Möwen\n- Olga lügt über den Schlüssel.\n  → betrifft: {O} | {W}person/weg.md\n\n## Hinter den Kulissen\n\nDer Graf zählt mit.\n',
'protokoll/2026-02-09.md':f'---\nart: protokoll\nname: Session 2: Die Flut\nnummer: 2\ntag: 2026-02-09\n---\n\n## Auf einen Blick\n\nDas Wasser steigt.\n\n## Ereignisse\n\n- Der Steg bricht.\n  → betrifft: {H}\n\n## Für Spieler\n\nIhr seid nass geworden.\n'}
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':W+p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); await t.goto(U+'kasten.html#chronik/'); await t.wait_for_selector('.csession'); return c,t
    c,t=await geraet(1422,950); txt=lambda s: t.inner_text(s)
    ok(await t.evaluate("import('./js/chronik.js').then(async m=>{const s=await import('./js/speicher.js'),x=(await s.hole('"+S1+"')).text;return m.setzeEreignisse(x,m.ereignisseAus(x))===x})"),'lesen und schreiben verliert kein Zeichen')
    ok(await t.locator('.csession').count()==2 and 'Die Flut' in await txt('.csession >> nth=0') and await t.locator('.csession[open]').count()==1,'jüngste Session oben und offen'); ok(await t.locator('[data-k="chronik"]').count()==1 and 'Abende' not in await txt('#welt'),'eigener Platz im Menü')
    await t.click('[data-k=calle]'); ok(await t.locator('.csession[open]').count()==2,'alle aufgeklappt'); E=t.locator(f'[data-ereignis="{S1}#0"]'); x=await E.inner_text()
    ok('Zweite Zeile.' in x and 'zwei Planken' in x and 'Der Graf weiß es, über seine Möwen' in x and await E.locator('.akteverweis').count()==2 and await E.locator('.ohneakte').inner_text()=='Mara','Ereignis nennt Akten, Mitwisser und Mara ohne Akte'); ok(await t.locator(f'[data-ereignis="{S1}#1"] .akteverweis').count()==1,'ein Verweis ins Leere stört nicht'); await t.screenshot(path=B+'chronik.png',full_page=True)
    # Mara bekommt eine Akte: der Name findet sie von selbst
    put('/_set',{'p':W+'sc/mara.md','t':'---\nart: sc\nname: Mara\n---\n'}); await t.evaluate("import('./js/abgleich.js').then(m=>m.abgleichen())"); ok(await bis(t,f"document.querySelector('[data-ereignis=\"{S1}#0\"]').querySelectorAll('.akteverweis').length===3"),'sobald Mara eine Akte hat, ist sie verlinkt')
    # Filter und Suche
    await t.select_option('[data-k="cw:mit"]',O); ok(await t.locator('.cereignis').count()==1 and 'lügt' in await txt('.cereignis'),'nur Ereignisse mit Olga'); await t.select_option('[data-k="cw:mit"]',''); await t.select_option('[data-k="cw:wissen"]','-Der Graf'); ok(await t.locator('.cereignis').count()==2,'was der Graf nicht weiß'); await t.select_option('[data-k="cw:wissen"]','')
    await t.click('[data-k=csuche]'); await t.keyboard.type('steg'); ok(await t.locator('.cereignis').count()==1 and await t.evaluate("document.activeElement.dataset.k==='csuche'"),'Suche, ohne das Feld zu verlassen'); await t.fill('[data-k=csuche]','')
    # hin und zurück
    await E.locator('.akteverweis:has-text("Hafen")').click(); await t.wait_for_selector('.inchronik'); ok(await t.locator('.inchronik li').count()==2 and 'Session 2' in await txt('.inchronik li >> nth=0') and await t.locator('[data-feld="seite:Chronik"]').count()==0,'Akte zeigt ihre Ereignisse, jüngstes zuerst, leere Chronik ist weg'); await t.screenshot(path=B+'akte.png')
    await t.click('.inchronik li >> nth=1 >> button'); await t.wait_for_selector('.gefunden'); ok(await t.get_attribute('.gefunden','data-ereignis')==S1+'#0' and await t.locator('.csession[open]').count()==1,'Sprung genau zum Ereignis')
    await t.evaluate(f"location.hash='#akte/{W}szene/sturm.md'"); ok(await bis(t,"document.querySelectorAll('.inchronik li').length===1"),'auch in Szenen'); await t.evaluate(f"location.hash='#akte/{W}person/till.md'"); await t.wait_for_selector('[data-feld="seite:Chronik"]'); ok('Von Hand.' in await txt('[data-feld="seite:Chronik"]') ,'von Hand Geschriebenes bleibt')
    # Ereignis anlegen: Namen aus dem Text, Auswahl, Freies
    await t.evaluate("location.hash='#chronik/'"); await t.wait_for_selector('.csession'); await t.evaluate(f"document.querySelector('[data-k=\"cs:{S2}\"]').parentElement.open||document.querySelector('[data-k=\"cs:{S2}\"]').click()"); await t.click(f'[data-k="cn:{S2}"]'); await t.fill('[data-k=cftext]','Olga zieht Till Harms aus dem Wasser.\nAm Hafen jubeln alle.'); ok(await t.locator('.chronikform [aria-label$="herausnehmen"]').count()==3,'Namen im Text werden erkannt')
    await t.click('[aria-label="Der Hafen herausnehmen"], [aria-label="Hafen herausnehmen"]'); await t.fill('[data-k=cfmehr]','stu'); await t.click(f'[data-k="cfn:{W}szene/sturm.md"]'); await t.fill('[data-k=cfmehr]','Der Bote'); await t.click('[data-k=cfohne]'); await t.fill('[data-k=cfwissen]','Der Graf über Till'); await t.screenshot(path=B+'form.png'); await t.evaluate("import('./js/abgleich.js').then(m=>m.abgleichen())"); ok(await t.is_visible('.chronikform'),'Abgleich unterbricht das Schreiben nicht'); await t.click('[data-k=cfsichern]')
    ok(await repo_bis(lambda r:f'- Olga zieht Till Harms aus dem Wasser.\n  Am Hafen jubeln alle.\n  → betrifft: {W}person/till.md | {O} | {W}szene/sturm.md | Der Bote\n  → weiß davon: Der Graf über Till\n\n## Für Spieler' in r[S2]),'liegt in der Session '+repr(repo()[S2][-260:])); ok(repo()[O]==D['person/olga.md'],'die Akte selbst bleibt unverändert')
    await t.click(f'[data-k="ca:{S2}:0"]'); await t.fill('[data-k=cftext]','Der Steg bricht ganz.'); await t.keyboard.press('Control+Enter'); ok(await repo_bis(lambda r:'- Der Steg bricht ganz.\n  → betrifft' in r[S2]),'ändern mit Strg+Enter'); await t.click(f'[data-k="ca:{S2}:0"]'); await t.click('[data-k=cfweg]'); ok(await repo_bis(lambda r:'Steg' not in r[S2] and 'Olga zieht' in r[S2]),'entfernen'); await t.click('text=Rückgängig'); ok(await repo_bis(lambda r:'Der Steg bricht ganz.' in r[S2]),'rückgängig')
    # zwei Geräte tragen gleichzeitig Verschiedenes in eine Session ein
    c2,i=await geraet(744,1133,has_touch=True); await i.evaluate(f"document.querySelector('[data-k=\"cs:{S1}\"]').click()"); await i.screenshot(path=B+'ipad.png'); ok(await i.evaluate("document.querySelector('#mitte').scrollWidth<=document.querySelector('#mitte').clientWidth"),'iPad: nichts ragt hinaus'); await i.tap(f'[data-ereignis="{S1}#1"] .cfuss .leise'); await i.fill('[data-k=cftext]','Olga lügt schon wieder.'); await i.tap('[data-k=cfsichern]'); ok(await repo_bis(lambda r:'lügt schon wieder' in r[S1]),'mit dem Finger geändert')
    # Rückblick und neue Session
    await t.evaluate("location.hash='#chronik/'"); await t.wait_for_selector(f'[data-k="cr:{S2}"]'); await t.click(f'[data-k="cr:{S2}"]'); ok(await repo_bis(lambda r:any(k.startswith(W+'skript/') and 'Ihr seid nass geworden.' in v for k,v in r.items())),'Rückblick als Skript, nur aus dem Text für die Spieler'); await t.evaluate("location.hash='#chronik/'"); await t.click('[data-k=cneu]'); await t.wait_for_selector('.aktenkopf'); ok(await t.input_value('.chronikkopf input[type=number]')=='3','neue Session trägt die nächste Nummer'); await t.fill('.chronikkopf input[type=date]','2026-01-20'); await t.locator('.chronikkopf input[type=date]').blur()
    ok(await repo_bis(lambda r:any('nummer: 3\n' in v and 'tag: 2026-01-20' in v for v in r.values())),'Tag frei wählbar'); await t.locator('[data-feld="seite:Auf einen Blick"] .wert').click(); await t.keyboard.type('Ruhiger Abend'); await t.click('.unterzeile'); ok(await repo_bis(lambda r:any('## Auf einen Blick\n\nRuhiger Abend' in v for v in r.values())),'Zusammenfassung in der Akte der Session'); await t.screenshot(path=B+'session.png')
    await t.click('[data-k=cneuhier]'); ok(await bis(t,"!!document.querySelector('.csession[open] .chronikform')"),'+ Ereignis führt in die Chronik'); await t.click('.chronikform >> text=Abbrechen'); ok(await t.evaluate("[...document.querySelectorAll('.cnr')].map(x=>x.textContent.replace(/\\D/g,'')).join()")=='2,3,1','geordnet nach dem Tag')
    # auf der Karte am Spieltisch, nur zum Lesen
    s=await c.new_page(); await s.goto(U+'spieltisch.html'); await s.click('.oeffne:has-text("Steg")'); ok(await bis(s,"[...document.querySelectorAll('#matte .karte')].filter(k=>/Session \\d:/.test(k.textContent)).length===2") ,'Karten am Tisch zeigen, was zuletzt geschah, auch über den bloßen Namen'); await s.screenshot(path=B+'tisch.png'); ok('## Chronik' not in repo()[O],'gespeichert wird das nicht')
    await t.evaluate(f"location.hash='#akte/{W}person/till.md'"); await t.wait_for_selector('.abschrift'); ok(not await t.is_visible('text=Das Schiff läuft auf.') and 'Von Hand.' in await txt('[data-feld="seite:Chronik"]') and '**05.01.2026:**' in repo()[W+'person/till.md'],'Abschriften sind zugeklappt, gelöscht wird nichts')
    ok(not err,'keine Programmfehler '+str(err)); await b.close()
asyncio.run(main()); print('Fehler Chronik:',n); raise SystemExit(n>0)
