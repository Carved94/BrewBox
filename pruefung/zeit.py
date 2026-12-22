# Weltenuhr, Kalender, Ablaufplan, Countdowns, Rast am Tisch. Alle Inhalte sind erfunden.
import asyncio,json,urllib.request,time,base64
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/z_'; n=0; W='hafenwelt/'
def put(w,d): urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8902'+w,json.dumps(d).encode(),method='PUT'))
def repo(): return json.load(urllib.request.urlopen('http://127.0.0.1:8902/_r'))
def ok(b,t):
  global n; print('OK ' if b else 'FEHLER',t); n+=not b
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
H='hafenwelt/ort/hafen.md'
def ev(name,tag,stufe,*mehr): return f'---\nart: ereignis\nname: {name}\n'+(f'tag: {tag}\nstufe: {stufe}\n' if tag else '')+''.join(x+'\n' for x in mehr)+'---\n'
D={'ort/hafen.md':'---\nart: ort\nname: Der Hafen\nalias: Hafen\n---\n','ort/turm.md':f'---\nart: ort\nname: Leuchtturm\nort: {H}\n---\n',
 'plot/flut.md':f'---\nart: plot\nname: Die Flut\nort: hafenwelt/ort/turm.md\nuhr: 3 | 6\ntakt: tag\n---\n\n## Auslöser\n\nRegen.\n\n## Phasen\n\n- 2: Der Keller läuft voll\n- 1: Der Steg bricht\n\n## Ausgänge\n\n- 2: Der Turm fällt\n- Der Damm hält\n',
 'plot/wrack.md':'---\nart: plot\nname: Das Wrack\nuhr: 4 | 4\nbedingung: jemand taucht\n---\n',
 'ereignis/markt.md':ev('Markttag',1,2,f'ort: {H}','laeuft: allein'),'ereignis/streit.md':ev('Streit am Kai',2,1,f'ort: {H}','laeuft: gruppe','nach: hafenwelt/ereignis/markt.md','verbindung1: plot | hafenwelt/plot/flut.md'),'ereignis/fest.md':ev('Lichterfest',5,2,'laeuft: allein'),'ereignis/irgendwann.md':ev('Ein Brief kommt',None,None),
 'zeit/kalender.md':'---\nart: zeit\nname: Kalender\ntag: 1\nstufe: 1\ntageszeiten: Früh | Tag | Spät\nwoche: Raben | Wolf | Markt\nmonate: Nebel = 10 | Frost = 5\nerster: 8 | 1 | 735\n---\n',
 'hand/abend.md':'---\nart: hand\nname: Abend\n---\n\n## Spalte 1\n- hafenwelt/ort/hafen.md\n','playmat/erste.md':'---\nart: playmat\nname: Erste Nacht\n---\n\n- hafenwelt/hand/abend.md\n'}
E=lambda x:W+'ereignis/'+x+'.md'; KAL=W+'zeit/kalender.md'; F=W+'plot/flut.md'
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':W+p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); await t.goto(U+'kasten.html'); await t.wait_for_selector('#stand[data-art=gut]'); await t.wait_for_timeout(300); return c,t
    c,k=await geraet(1500,1000)
    await k.click('[data-k="fach:wartet"]'); await bis(k,"document.body.innerText.includes('Bedingung offen')") # wartende Countdowns sind zugeklappt
    ok(await k.is_visible('.uhrleiste') and 'Tag 1 · Tag' in await k.inner_text('.uhrjetzt') and '8. Nebel' in await k.inner_text('.uhrjetzt'),'Weltenuhr ist die Startseite, Datum im eigenen Kalender'); t=await k.inner_text('.uhrspalten'); ok(await k.locator('.uhrkarte').count()==0,'Karte liegt nicht auf der Weltenuhr'); ok('noch 3 von 6' in t and 'Als Nächstes: Der Keller läuft voll' in t and 'Bedingung offen: jemand taucht' in t,'Countdowns mit Phase und Bedingung'); ok(not await k.locator('.stehtan').count(),'nichts steht an'); await k.screenshot(path=B+'uhr.png')
    # Lange Rast
    await k.click('[data-k=zeitvergeht]'); t=await k.inner_text('.zeitfenster'); ok('Die Flut: 3 → 2' in t and 'Das Wrack' not in t and 'Tag 1 · Spät: Markttag' in t and await k.input_value('[data-k=bistag]')=='2' and await k.input_value('[data-k=bisstufe]')=='0','Lange Rast: Vorschau bis zum nächsten Morgen'); ok(repo()[KAL]==D['zeit/kalender.md'],'noch nichts geändert')
    await k.click('[data-k=uebernehmen]'); ok(await bis(k,"document.querySelectorAll('.zeitfenster .steht').length===2"),'danach steht an: Ereignis und Phase'); ok(await repo_bis(lambda r:'tag: 2\nstufe: 0' in r[KAL] and 'uhr: 2 | 6' in r[F]) and repo()[E('markt')]==D['ereignis/markt.md'],'Zeit und Countdown gerückt, Ereignis wartet auf Bestätigung'); await k.screenshot(path=B+'rast.png')
    await k.click('.zeitfenster .steht[data-was=phase] button:has-text("Passiert")'); ok(await repo_bis(lambda r:'phasenda: 2' in r[F] and any('name: Der Keller läuft voll' in v and 'stand: passiert' in v and 'wissen: verborgen' in v and 'plot | hafenwelt/plot/flut.md' in v for v in r.values())),'Phase bestätigt, steht als Ereignis fest')
    await k.click('.zeitfenster .steht[data-was=ereignis] button:has-text("Fällt aus")'); ok(await repo_bis(lambda r:'stand: verhindert' in r[E('markt')]) and await bis(k,"!document.querySelector('.zeitfenster')"),'ausgefallen, Fenster schließt sich')
    # Ablaufplan
    await k.click('[data-k="ansicht:ablauf"]'); await k.wait_for_selector('.ablauf table'); ok(await k.locator('.ereignis.verhindert').count()==0,'Erledigtes erst auf Wunsch'); await k.click('[data-k=erledigt]'); await k.wait_for_selector('.ereignis.verhindert'); ok(await k.locator('.ereignis.verhindert:has-text("Markttag")').count()==1 and await k.locator('.ereignis.pruefen:has-text("Streit")').count()==1,'was daran hängt, ist zu prüfen, nicht gelöscht'); ok(await k.locator('thead th.jetzt').inner_text()=='Früh\njetzt' or 'jetzt' in await k.locator('thead th.jetzt').inner_text(),'Marke jetzt'); ok('Ohne Zeit' in await k.inner_text('.ablauf thead'),'Ereignisse ohne Zeit'); await k.screenshot(path=B+'ablauf.png')
    await k.click('[data-k="reihen:plot"]'); ok(await bis(k,"[...document.querySelectorAll('.ablauf tbody th')].some(x=>x.textContent.includes('Die Flut'))"),'nach Plot')
    await k.click('.ereignis.pruefen'); await k.click('[data-k=bleibtso]'); ok(await repo_bis(lambda r:'geprueft: ja' in r[E('streit')]) and await bis(k,"!document.querySelector('.zeitblock .pruefen')"),'geprüft: bleibt'); await k.fill('[data-k=ereignistag]','3'); await k.keyboard.press('Tab'); ok(await repo_bis(lambda r:'tag: 3' in r[E('streit')]),'Zeitpunkt in der Akte geändert'); await k.select_option('[data-k=ereignisstufe]','2'); ok(await repo_bis(lambda r:'stufe: 2' in r[E('streit')]),'Tageszeit'); await k.screenshot(path=B+'ereignis.png')
    # Kalender
    await k.evaluate("location.hash='#kalender/'"); await k.wait_for_selector('.monat'); ok('Nebel, Jahr 735' in await k.inner_text('.monatskopf') and await k.locator('.tag').count()==10 and await k.locator('.tag.heute').get_attribute('data-tag')=='2','Monat mit eigener Länge'); await k.click('[data-k=mnach]'); ok(await bis(k,"document.querySelector('.monatskopf h2').textContent==='Frost, Jahr 735' && document.querySelectorAll('.tag').length===5"),'blättern'); ok(await k.locator('.tag[data-tag="5"] .frist').count()==1,'Fest steht am richtigen Tag'); await k.click('[data-k=mnach]'); ok(await bis(k,"document.querySelector('.monatskopf h2').textContent==='Nebel, Jahr 736'"),'Jahreswechsel'); await k.click('[data-k=heute]')
    await k.click('[data-k=namen]'); await k.fill('[aria-label=Monate]','Wolfsmond 12\nFrost 5'); await k.click('[data-k=kalendersichern]'); ok(await repo_bis(lambda r:'monate: Wolfsmond = 12 | Frost = 5' in r[KAL] and 'tag: 2' in r[KAL]) and await bis(k,"document.querySelectorAll('.tag').length===12"),'umbenannt, die Tage stimmen weiter'); await k.screenshot(path=B+'kalender.png')
    await k.click('.tag[data-tag="4"]'); await k.click('[data-k=amtag]'); await k.wait_for_selector('#name:focus'); await k.keyboard.type('Sturmwarnung'); await k.keyboard.press('Enter'); ok(await repo_bis(lambda r:any('name: Sturmwarnung' in v and 'tag: 4' in v for v in r.values())),'Ereignis am Tag angelegt')
    # Countdown bis zum Ende, Ausgang, Rückgängig
    await k.evaluate("location.hash='#akte/hafenwelt/plot/flut.md'"); await k.wait_for_selector('.felderuhr'); ok(await k.locator('.felderuhr .voll').count()==2,'Countdown in der Akte'); await k.click('[data-k=uhrweg]'); ok(await bis(k,"document.querySelectorAll('.felderuhr .voll').length===1"),'von Hand gerückt'); await k.click('[data-k=uhrweg]'); await bis(k,"document.querySelectorAll('.felderuhr .voll').length===0"); await k.evaluate("location.hash='#uhr/'"); await k.wait_for_selector('.steht[data-was=ende]'); ok(await k.locator('.steht[data-was=ende] .ausgaenge button').count()==2,'abgelaufen: Ausgänge zur Wahl'); await k.click('[data-k^="wurf:"]'); ok(await bis(k,"document.querySelectorAll('.ausgaenge .gezogen').length===1") and 'uhrende' not in repo()[F],'gewürfelt, gilt aber erst nach Bestätigung'); await k.click('.ausgaenge button:has-text("Der Turm fällt")'); ok(await repo_bis(lambda r:'uhrende: ja' in r[F] and any('name: Der Turm fällt' in v for v in r.values())),'Ausgang bestätigt')
    await k.click('#rueck'); ok(await repo_bis(lambda r:'uhrende' not in r[F] and any('name: Der Turm fällt' in v and 'papierkorb' in v for v in r.values())),'Rückgängig nimmt auch das neue Ereignis zurück')
    # Eingriff, bekannt, Export
    await k.click('[data-k=eingriff]'); await k.wait_for_selector('.zeitfenster textarea:focus'); await k.keyboard.type('Die Gruppe hat den Damm gestopft'); await k.select_option('.zeitfenster [aria-label="Was ändert sich dadurch?"]',label='Die Flut: 1 Schritt mehr Zeit'); await k.click('[data-k=festhalten]'); ok(await repo_bis(lambda r:'uhr: 1 | 6' in r[F] and any('name: Die Gruppe hat den Damm gestopft' in v and 'wissen: bekannt' in v for v in r.values())),'Eingriff der Spieler'); await k.click('.sammlung:has-text("Für Spieler")'); await k.wait_for_selector('.exportliste'); t=await k.inner_text('.exportliste'); ok('Damm gestopft' in t and 'Keller' not in t,'nur Bekanntes geht zu den Spielern')
    await k.evaluate("location.hash='#uhr/'"); await k.click('.gewesen li:has-text("Keller") .wissen'); ok(await repo_bis(lambda r:any('name: Der Keller läuft voll' in v and 'wissen: bekannt' in v for v in r.values())),'verborgen und bekannt umschalten')
    # Landkarte mit Pins
    put('/_set',{'p':W+'landkarte/kueste.md','t':f'---\nart: landkarte\nname: Küste\nbild: hafenwelt/bild/x.jpg\npin1: {H} | 0.3 | 0.5\n---\n'}); await k.click('[data-k="ansicht:karte"]'); await k.click('#stand'); ok(await bis(k,"document.querySelector('.uhrpin b')?.textContent==='2'",20),'Pin zählt Countdowns und Ereignisse, auch aus dem Unterort')
    # Am Tisch
    s=await c.new_page(); await s.goto(U+'spieltisch.html'); ok(await bis(s,"document.querySelector('#zeitknopf').textContent.startsWith('Tag 2 · Früh')"),'Zeit am Tisch'); await s.click('#zeitknopf'); await s.click('[data-k="rast:kurz"]'); await s.click('[data-k=weiter]'); await s.click('[data-k=uebernehmen]'); ok(await repo_bis(lambda r:'tag: 2\nstufe: 1' in r[KAL]) and await bis(s,"document.querySelector('#zeitknopf').textContent.startsWith('Tag 2 · Tag')"),'kurze Rast, eine Stufe weiter'); ok('uhr: 1 | 6' in repo()[F],'Tages-Countdown bleibt dabei stehen')
    x=s.locator('[data-k=spaeterentscheiden]'); 
    if await x.count(): await x.click()
    await s.click('#kastenknopf'); f=s.frame_locator('#seitenkasten iframe'); await f.locator('.kommt').first.wait_for(); ok('Als Nächstes, wenn niemand eingreift' in await f.locator('#mitte').inner_text(),'Kasten am Tisch zeigt, was kommt'); await s.click('#rueck'); ok(await repo_bis(lambda r:'tag: 2\nstufe: 0' in r[KAL]),'Rast zurückgenommen'); await s.screenshot(path=B+'tisch.png')
    # Zwei Geräte drehen zugleich an der Uhr
    c2,i=await geraet(744,1133,has_touch=True); await c2.set_offline(True); await i.tap('[data-k=zeitvergeht]'); await i.tap('[data-k="rast:tage"]'); await i.tap('[data-k="tage:3"]'); await i.tap('[data-k=uebernehmen]'); await i.wait_for_timeout(500); await i.screenshot(path=B+'ipadrast.png')
    x=i.locator('[data-k=spaeterentscheiden]')
    if await x.count(): await x.tap()
    await i.screenshot(path=B+'ipad.png'); await s.click('#zeitknopf'); await s.click('[data-k=uebernehmen]'); await repo_bis(lambda r:'tag: 3\nstufe: 0' in r[KAL]); await c2.set_offline(False); ok(await bis(i,"document.querySelector('#stand').textContent.includes('zwei Fassungen') || document.querySelector('#stand').textContent.includes('haben zwei')",25),'beide gedreht: zwei Fassungen, nichts überschrieben'); await i.goto(U+'kasten.html#sammlung/zwei'); await i.wait_for_selector('.treffer:has-text("Kalender")'); await i.tap('.treffer:has-text("Kalender")'); await i.tap('#nimm-dort'); ok(await bis(i,"!document.querySelector('#nimm-dort')"),'Kalender lässt sich entscheiden')
    for g in (k,i): await g.evaluate("location.hash='#uhr/'"); await g.wait_for_timeout(300); ok(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"),'kein Querscroll')
    ok(await i.evaluate("[...document.querySelectorAll('#mitte button')].filter(b=>b.offsetParent&&b.offsetHeight<36).map(b=>b.textContent)")==[],'Knöpfe groß genug für den Finger '+str(await i.evaluate("[...document.querySelectorAll('#mitte button')].filter(b=>b.offsetParent&&b.offsetHeight<36).map(b=>b.textContent+b.offsetHeight)"))); ok(not err,'keine Programmfehler '+str(err)); await b.close()
asyncio.run(main()); print('Fehler Zeit:',n); raise SystemExit(n>0)
