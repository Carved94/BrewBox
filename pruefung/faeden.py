# Offene Fäden, Countdown startet mit einem Ereignis, Nachtrag fragt nach Fälligem. Aufruf: faeden.py [chromium|firefox|webkit]. Alle Inhalte sind erfunden.
import asyncio,json,urllib.request,time,sys
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; n=0; W='hafenwelt/'; art=sys.argv[1] if len(sys.argv)>1 else 'chromium'; B=f'/tmp/brewbox-pruefung/f_{art}_'
def put(w,d): urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8902'+w,json.dumps(d).encode(),method='PUT'))
def repo(): return json.load(urllib.request.urlopen('http://127.0.0.1:8902/_r'))
def ok(b,t):
  global n; print('OK ' if b else 'FEHLER',t,flush=True); n+=not b
async def bis(pg,js,t=8):
  e=time.time()+t
  while time.time()<e:
    if await pg.evaluate(js): return True
    await asyncio.sleep(.05)
  return False
async def repo_bis(f,t=25):
  e=time.time()+t
  while time.time()<e:
    if f(repo()): return True
    await asyncio.sleep(.1)
  return False
D={'ort/hafen.md':'---\nart: ort\nname: Der Hafen\nalias: Hafen\n---\n','person/olga.md':'---\nart: person\nname: Olga Brenn\nrolle: Fischerin mit Narbe\n---\n','person/till.md':'---\nart: person\nname: Till Harms\n---\n',
 'ereignis/markt.md':'---\nart: ereignis\nname: Markttag\ntag: 1\nstufe: 1\nort: hafenwelt/ort/hafen.md\nlaeuft: allein\n---\n\n## Auf einen Blick\n\nHändler füllen den Kai.\n\n## Wenn die Gruppe eingreift\n\n- Der Zoll bleibt aus.\n\n## Wenn nicht\n\n- Olga verliert ihren Stand.\n- Der Preis steigt.\n',
 'ereignis/fest.md':'---\nart: ereignis\nname: Lichterfest\ntag: 3\nstufe: 2\nlaeuft: allein\n---\n\n## Auf einen Blick\n\nLaternen auf dem Wasser.\n','ereignis/still.md':'---\nart: ereignis\nname: Geheimer Handel\ntag: 0\nstufe: 1\nstand: passiert\nwissen: verborgen\n---\n','ereignis/laut.md':'---\nart: ereignis\nname: Bekanntes Gefecht\ntag: 0\nstufe: 1\nstand: passiert\nwissen: bekannt\n---\n',
 'plot/sucht.md':'---\nart: plot\nname: Die Sucht\nuhr: 4 | 4\ntakt: tag\nstartnach: hafenwelt/ereignis/markt.md\n---\n',
 'protokoll/eins.md':'---\nart: protokoll\nname: Session 1\nnummer: 1\ntag: 2026-01-01\nwelttag: 0\n---\n\n## Offene Fäden\n\n- Till schuldet Olga Geld.\n',
 'zeit/kalender.md':'---\nart: zeit\nname: Kalender\ntag: 1\nstufe: 1\n---\n','hand/abend.md':'---\nart: hand\nname: Abend\n---\n\n## Spalte 1\n- hafenwelt/person/till.md\n','playmat/erste.md':'---\nart: playmat\nname: Erste Nacht\n---\n\n- hafenwelt/hand/abend.md\n','sammlung/ordner-plot.md':'---\nart: sammlung\nname: Ordner in Plots\nvon: plot\n---\n\n## Hafen\n- hafenwelt/plot/sucht.md\n'}
M=W+'ereignis/markt.md'; P1=W+'protokoll/eins.md'
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':W+p,'t':t})
  async with async_playwright() as p:
    b=await getattr(p,art).launch(); err=[]; c=await b.new_context(viewport={'width':1500,'height':1000}); c.on('weberror',lambda e:err.append(str(e.error)))
    k=await c.new_page(); await k.goto(U); await k.fill('#schluessel','gut'); await k.click('#anmeldung button'); await k.wait_for_selector('#drin:visible'); await k.goto(U+'kasten.html'); await k.wait_for_selector('#stand[data-art=gut]'); await k.wait_for_selector('.faeden')
    t=await k.inner_text('#mitte'); ok('Händler füllen den Kai.' in t,'Steht an: ein Satz, worum es geht'); ok('Lichterfest' in t and 'noch 2 Tage' in t and 'Laternen auf dem Wasser.' in t,'Termin zählt die Tage herunter'); ok('nur du weißt es' in t and 'Spieler wissen es' in t,'Schon entschieden sagt, wer es weiß'); ok('Till schuldet Olga Geld.' in t and 'aus: Session 1' in t and 'Wartet auf eine Bedingung (1)' in t,'Faden mit Herkunft, Countdown wartet')
    await k.click('[data-k="fach:wartet"]'); ok(await bis(k,"document.querySelector('#mitte').innerText.includes('Startet mit: Markttag')"),'worauf der Countdown wartet')
    await k.fill('[data-k=fadenfeld]','Ein Boot fehlt.'); await k.click('[data-k=fadendazu]'); ok(await repo_bis(lambda r:'- Till schuldet Olga Geld.\n- Ein Boot fehlt.' in r[P1]),'neuer Faden'); await bis(k,"document.querySelectorAll('.fadenhaken').length===2"); await k.click('.faeden li:has-text("Boot") .fadenhaken'); ok(await repo_bis(lambda r:'- **Erledigt:** Ein Boot fehlt.' in r[P1]) and await bis(k,"document.querySelectorAll('.fadenhaken').length===1"),'abgehakt')
    await k.screenshot(path=B+'uhr.png')
    await k.click('.steht:has-text("Markttag") button:has-text("Ist passiert")'); ok(await repo_bis(lambda r:'stand: passiert' in r[M] and '## Offene Fäden\n\n- Olga verliert ihren Stand.\n- Der Preis steigt.' in r[M]),'passiert: die Folgen werden offene Fäden'); ok(await bis(k,"document.querySelector('.uhr[data-k*=sucht] em')?.textContent==='noch 4 von 4'"),'Countdown läuft von selbst an')
    await k.click('[data-k=zeitvergeht]'); ok(await bis(k,"document.querySelector('.zeitfenster')?.innerText.includes('Die Sucht: 4 → 3')"),'und rückt mit der Zeit vor'); await k.click('[data-k=fensterzu]')
    await k.evaluate("location.hash='#akte/hafenwelt/ereignis/markt.md'"); await k.wait_for_selector('.zeitblock'); await k.click('[data-k="Stand:verhindert"]'); ok(await repo_bis(lambda r:'## Offene Fäden\n\n- Der Zoll bleibt aus.\n' in r[M] and '- Olga' not in r[M].split('Offene Fäden')[1]),'umentschieden: die Folgen wechseln'); await k.click('[data-k="Stand:"]'); ok(await repo_bis(lambda r:r[M]==D['ereignis/markt.md']),'wieder offen: Datei wie vorher')
    await k.evaluate("location.hash='#sammlung/plot'"); await k.wait_for_selector('.fachkopf'); ok(await k.evaluate("(()=>{const x=document.querySelector('.fachkopf').getBoundingClientRect(),y=document.querySelector('.fach .treffer').getBoundingClientRect();return y.top>=x.bottom-2&&Math.abs(x.left-y.left)<40})()"),'Ordner: Einträge stehen unter dem Kopf')
    # Nachtrag
    s=await c.new_page(); await s.goto(U+'spieltisch.html'); await s.wait_for_selector('.oeffne'); await s.click('.oeffne:has-text("Abend")'); await s.wait_for_selector('#matte .karte'); await s.evaluate("document.querySelector('#nachtragknopf').click()"); await s.wait_for_selector('[data-k=nfaellig] .nachkarte')
    ok('Händler füllen den Kai.' in await s.inner_text('[data-k=nfaellig]') and 'Tag 1 · Mittag' in await s.inner_text('[data-k=nfaellig]'),'Fälliges mit Satz und Weltzeit'); await s.fill('[data-k=nabend]','Olga hat am Hafen gewonnen.'); ok(await bis(s,"document.querySelectorAll('[data-k=ngenannt] .nachkarte').length===2"),'nur genannte Karten, auch wenn sie nicht auf dem Tisch lagen'); ok('Fischerin mit Narbe' in await s.inner_text('[data-k=ngenannt]') and 'Till' not in await s.inner_text('[data-k=ngenannt]'),'mit einem Satz dazu')
    await s.click('[data-k^="nf:passiert:"]'); await s.click('[data-k=nalt] summary'); await s.click('[data-k^="nd:"]'); await s.fill('[data-k=nfaeden]','Der Zöllner sinnt auf Rache.'); await s.fill('[data-k=ntag]','2026-02-03'); await s.keyboard.press('Tab'); await s.screenshot(path=B+'nachtrag.png',full_page=True); await s.wait_for_timeout(500); ok(repo()[M]==D['ereignis/markt.md'],'vorher ändert sich nichts')
    await s.click('.nachfuss .haupt'); await s.click('.nachfuss .haupt'); ok(await repo_bis(lambda r:'stand: passiert' in r[M] and '- Olga verliert' in r[M].split('Offene Fäden')[-1] and '**Erledigt:** Till schuldet' in r[P1] and any('tag: 2026-02-03' in v and 'nummer: 2' in v and '- Der Zöllner sinnt auf Rache.' in v and '- Till Harms' not in v for x,v in r.items() if '/protokoll/' in x)),'alles in einem Schritt geschrieben')
    await k.bring_to_front(); await k.evaluate("location.hash='#uhr/'"); ok(await bis(k,"document.querySelector('.faeden')?.innerText.includes('Zöllner sinnt') && document.querySelector('.faeden').innerText.includes('aus: Session 2')",20),'neuer Faden steht auf der Weltenuhr')
    await k.set_viewport_size({'width':744,'height':1133}); await k.wait_for_timeout(400); ok(await k.evaluate("document.documentElement.scrollWidth<=innerWidth"),'iPad-Breite ohne Querscroll'); await k.screenshot(path=B+'schmal.png')
    ok(not err,'keine Programmfehler '+str(err)); await b.close()
asyncio.run(main()); print('Fehler Fäden:',n); raise SystemExit(n>0)
