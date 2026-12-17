import asyncio,json,urllib.request,glob,subprocess,time
from playwright.async_api import async_playwright
def put(w,d): urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8902'+w,json.dumps(d).encode(),method='PUT'))
def repo(): return json.load(urllib.request.urlopen('http://127.0.0.1:8902/_r'))
U='http://127.0.0.1:8901/'
root=__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/daten/'
n=0
async def warte(pg,js,timeout=8000):
  e=time.time()+timeout/1000
  while time.time()<e:
    if await pg.evaluate(js): return
    await asyncio.sleep(.03)
  await pg.screenshot(path='/tmp/brewbox-pruefung/a_fehler.png'); raise Exception('Zeit um: '+js)
def ok(b,t):
  global n; print('OK ' if b else 'FEHLER',t); n+= not b
async def main():
  for f in glob.glob(root+'beispielwelt/**/*.md',recursive=True): put('/_set',{'p':f[len(root):],'t':open(f).read()})
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=None)
    err=[]
    async def geraet(w,h):
      c=await b.new_context(viewport={'width':w,'height':h}); c.on('weberror',lambda e:err.append(str(e.error)))
      c.on('console',lambda m:err.append(m.text) if m.type=='error' else None)
      return c
    pc=await geraet(1422,800); s=await pc.new_page(); await s.goto(U)
    await s.wait_for_selector('#anmeldung:visible'); await s.screenshot(path='/tmp/brewbox-pruefung/a_start.png')
    await s.fill('#schluessel','falsch'); await s.click('#anmeldung button'); await s.wait_for_timeout(500)
    ok('lehnt den Schlüssel ab' in await s.inner_text('#meldung'),'falscher Schlüssel: '+await s.inner_text('#meldung'))
    put('/_opt',{'privat':False}); await s.fill('#schluessel','gut'); await s.click('#anmeldung button'); await s.wait_for_timeout(500)
    ok('öffentlich' in await s.inner_text('#meldung'),'öffentliches Datenrepo wird verweigert')
    put('/_opt',{'privat':True}); await s.click('#anmeldung button'); await s.wait_for_selector('#drin:visible')
    k=await pc.new_page(); await k.goto(U+'kasten.html#sammlung/alle'); t=await pc.new_page(); await t.set_viewport_size({'width':2259,'height':1225}); await t.evaluate("localStorage.setItem('brewbox-seiten','reiter')") if t.url.startswith(U) else await k.evaluate("localStorage.setItem('brewbox-seiten','reiter')"); await t.goto(U+'spieltisch.html') # offene Seiten prüft etappe7.py
    ok(await k.title()=='BrewBox Kasten' and await t.title()=='BrewBox Spieltisch','Fenstertitel')
    await warte(k,"document.querySelectorAll('.treffer').length===6")
    await t.wait_for_selector('#leer:visible'); ok(True,'leerer Tisch')
    for name in ('Die neue','Jorun','Schiefen'):
      await k.fill('#suche',name); await k.click('.treffer >> nth=0')
      await k.wait_for_selector('#name:visible'); await k.wait_for_timeout(100); t0=time.time(); await k.click('#tisch')
    await warte(t,"document.querySelectorAll('.karte').length===3"); ok(True,f'3 Karten auf dem Tisch, {int((time.time()-t0)*1000)} ms')
    print([await x.inner_text() for x in await t.query_selector_all('.karte h2')])
    await t.screenshot(path='/tmp/brewbox-pruefung/a_tisch.png')
    await t.click('.karte:has-text("Die neue Tür") button:has-text("Aufschlagen")'); await t.wait_for_selector('.bogen'); await t.screenshot(path='/tmp/brewbox-pruefung/a_gross.png')
    await t.click('button:has-text("Zurück zum Tisch")'); await warte(t,"!document.querySelector('.karte.gross')")
    karte=lambda n: t.locator(f'.karte:has-text("{n}")')
    ok(await karte('Die neue Tür').locator('.pegel span').inner_text()=='●○○','Pegel aus der Datei')
    await karte('Die neue Tür').locator('button:has-text("Spielen")').click(); await t.wait_for_selector('text=verdeckt bis Pegel 3')
    for _ in range(2): await karte('Die neue Tür').locator('.pegel').click(); await t.wait_for_timeout(120)
    ok('Die Tür steht offen' in await karte('Die neue Tür').inner_text(),'Seite bleibt offen, Tabubruch erst bei Pegel 3')
    for name in ('Trinkspruch','Das Ding'):
      await k.fill('#suche',name); await k.click('.treffer >> nth=0'); await k.wait_for_timeout(100); await k.click('#tisch')
    await t.wait_for_selector('.karte.regel'); tx=karte('Der Trinkspruch'); x=await tx.inner_text()
    ok('Trinkt aus.' in x and 'Von unten' not in x and '==' not in x and '**' not in x and ':::' not in x,'Skript: nur die erste Variante, keine Zeichen sichtbar')
    ok('Nie erklären' not in x,'Hinweise sind eingeklappt')
    await tx.locator('button:has-text("Keller offen")').click(); await t.wait_for_timeout(150); x=await tx.inner_text()
    ok('Von unten' in x and 'Trinkt aus.' not in x and 'offenen Tür' in x,'Variante umgeschaltet, Regie sichtbar')
    await tx.locator('button:has-text("Regie aus")').click(); await t.wait_for_timeout(150); ok('offenen Tür' not in await tx.inner_text(),'Regie ausgeblendet')
    await t.reload(); await t.wait_for_selector('.karte.regel'); ok('Von unten' in await tx.inner_text(),'Variante übersteht Neuladen')
    hoehen=await t.evaluate("[...new Set([...document.querySelectorAll('.karte')].map(k=>k.offsetHeight))]"); ok(max(hoehen)<=592,f'keine Karte höher als das Maß: {hoehen}')
    await t.screenshot(path='/tmp/brewbox-pruefung/a_familien.png')
    for name in ('Der Trinkspruch','Das Ding'): await karte(name).locator('button:has-text("Zurücklegen")').click(); await t.wait_for_timeout(150)
    await k.fill('#suche','Testnotiz'); await k.click('.treffer'); await k.click('.wert'); await k.wait_for_selector('#text')
    await k.fill('#text','PC sagt Grüße 🎲'); await k.wait_for_timeout(700); await warte(k,"document.querySelector('#stand').dataset.art==='gut'",timeout=15000)
    ok('PC sagt Grüße 🎲' in repo()['beispielwelt/notiz/testnotiz.md'],'PC -> GitHub, Umlaute und Emoji')
    ok(repo()['beispielwelt/notiz/testnotiz.md'].startswith('---\nart: notiz\nname: Testnotiz\n---\n\n'),'Dateiformat bleibt')
    # iPad
    ip=await geraet(744,1133); i=await ip.new_page(); await i.goto(U); await i.fill('#schluessel','gut'); await i.click('#anmeldung button'); await i.wait_for_selector('#drin:visible')
    await i.goto(U+'kasten.html#sammlung/alle'); await warte(i,"document.querySelectorAll('.treffer').length===6"); await i.screenshot(path='/tmp/brewbox-pruefung/a_ipad1.png')
    await i.fill('#suche','Idee unterwegs'); await i.click('#neu'); await i.click('#neuliste button:has-text("Notiz")'); await i.wait_for_selector('#text:focus'); await i.keyboard.type('Ein Turm ohne Tür.'); await i.wait_for_timeout(600)
    ok(await i.input_value('#name')=='Idee unterwegs','Suchwort wird zum Namen'); await i.screenshot(path='/tmp/brewbox-pruefung/a_ipad2.png')
    await warte(i,"document.querySelector('#stand').dataset.art==='gut'",timeout=15000)
    await k.click('.sammlung:has-text("Alle Einträge")'); await k.click('#stand'); await k.wait_for_selector('.treffer:has-text("Idee unterwegs")',timeout=5000); ok(True,'iPad -> PC')
    # Claude ändert im Repo, Karte liegt auf dem Tisch
    put('/_set',{'p':'beispielwelt/person/jorun-brandt.md','t':'---\nart: person\nname: Jorun Brandt der Alte\n---\n\nNeu von Claude.\n'})
    await t.click('#stand'); await t.wait_for_selector('.karte:has-text("Neu von Claude")',timeout=5000); ok(True,'Änderung im Repo erscheint auf der offenen Karte')
    # offline
    await ip.set_offline(True); await i.wait_for_timeout(300)
    await i.reload(); await i.wait_for_selector('#name',timeout=8000); await i.fill('#suche','Testnotiz'); await i.wait_for_selector('.treffer'); ok(True,'Neu laden ohne Netz')
    await i.click('.treffer:has-text("Testnotiz")'); await i.click('.wert'); await i.fill('#text','iPad offline'); await i.wait_for_timeout(700)
    print('   Stand:',await i.inner_text('#stand')); ok('Offline' in await i.inner_text('#stand') and '1 Änderung' in await i.inner_text('#stand'),'Offline-Anzeige')
    await k.click('.treffer:has-text("Testnotiz")'); await k.click('.wert'); await k.fill('#text','PC andere Fassung'); await k.wait_for_timeout(700); await k.click('.fertig'); await warte(k,"document.querySelector('#stand').dataset.art==='gut'",timeout=15000)
    await ip.set_offline(False); await i.wait_for_selector('#konflikt:visible',timeout=25000)
    ok(await i.inner_text('#hier')=='iPad offline' and await i.inner_text('#dort')=='PC andere Fassung','Konflikt zeigt beide Fassungen'); await i.screenshot(path='/tmp/brewbox-pruefung/a_konflikt.png')
    ok('PC andere' in repo()['beispielwelt/notiz/testnotiz.md'],'nichts still überschrieben')
    await i.click('#nimm-hier'); await warte(i,"document.querySelector('#stand').dataset.art==='gut'",timeout=15000); ok('iPad offline' in repo()['beispielwelt/notiz/testnotiz.md'],'Entscheidung hochgeladen')
    await k.click('#stand'); await warte(k,"document.querySelector('.wert')?.textContent==='iPad offline'",timeout=5000); ok(True,'offene Akte am PC übernimmt')
    # andere Wahl + Tippen während Abgleich
    await ip.set_offline(True); await i.click('.wert'); await i.fill('#text','weg damit'); await i.wait_for_timeout(600); put('/_set',{'p':'beispielwelt/notiz/testnotiz.md','t':'---\nart: notiz\nname: Testnotiz\n---\n\nvon dort\n'}); await ip.set_offline(False)
    await i.wait_for_selector('#konflikt:visible',timeout=25000); await i.click('#nimm-dort'); await warte(i,"document.querySelector('.wert')?.textContent==='von dort'"); ok(True,'andere Fassung gewählt')
    await k.click('#stand'); await warte(k,"document.querySelector('.wert')?.textContent==='von dort'",timeout=5000)
    await k.click('.stift'); await k.wait_for_selector('#text:focus'); txt=' langsam getippter Satz, während der Abgleich läuft, ohne verlorene Buchstaben.'
    await k.keyboard.type(txt,delay=110); ok((await k.inner_text('#text')).strip()=='von dort'+txt,'nichts beim Tippen verloren')
    await k.wait_for_timeout(700); await warte(k,"document.querySelector('#stand').dataset.art==='gut'",timeout=15000); ok(txt in repo()['beispielwelt/notiz/testnotiz.md'],'kompletter Satz im Repo'); await k.click('.fertig'); await k.click('.sammlung:has-text("Alle Einträge")')
    # löschen im Repo
    put('/_set',{'p':'beispielwelt/ort/zum-schiefen-krug.md','t':None}); await t.click('#stand'); await warte(t,"document.querySelectorAll('.karte:not([hidden])').length===2",timeout=5000); ok(True,'im Repo gelöscht -> Karte weg')
    # HTML im Text
    put('/_set',{'p':'beispielwelt/notiz/x.md','t':'---\nname: <img src=x onerror=alert(1)>\nart: constructor\n---\n<script>1</script>'}); await k.click('#stand'); await k.wait_for_selector('.treffer:has-text("<img")'); ok(await k.evaluate("document.querySelectorAll('img').length")==0,'HTML bleibt Text')
    await t.click('button:has-text("Zurücklegen") >> nth=0'); await t.wait_for_timeout(200); ok(len(await t.query_selector_all('.karte:not([hidden])'))==1,'Zurücklegen')
    await k.click('.treffer:has-text("Jorun")'); await k.wait_for_timeout(200); await k.screenshot(path='/tmp/brewbox-pruefung/a_kasten.png')
    await t.click('#licht'); await k.wait_for_timeout(200); ok(await k.evaluate("document.documentElement.dataset.licht")=='tag','Tagmodus gilt sofort im anderen Fenster'); await k.screenshot(path='/tmp/brewbox-pruefung/a_tag.png'); await t.screenshot(path='/tmp/brewbox-pruefung/a_tisch_tag.png')
    ok(await t.evaluate("document.fonts.check('20px Literata') && [...document.fonts].some(f=>f.family.includes('Source')&&f.status==='loaded')"),'Schriften geladen')
    for pg in (s,k,t,i): 
      if await pg.evaluate("document.documentElement.scrollWidth>innerWidth"): ok(False,'Querscroll '+pg.url)
    h=await geraet(390,800); m=await h.new_page(); await m.goto(U+'spieltisch.html'); await m.wait_for_url(U); ok(True,'ohne Anmeldung zurück zur Startseite')
    print('Konsole:',set(err)); await b.close()
asyncio.run(main()); print('Fehler:',n); raise SystemExit(n>0)
