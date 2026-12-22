# Etappe 7: Rückgängig im Kampf, Platz am Tisch, Zusammenführen, Bündeln, Fassungen, Spielercharaktere, Spielerfenster, Nachtrag. Alle Inhalte sind erfunden.
import asyncio,json,os,subprocess,sys,time,urllib.request
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/e7_'; APP='/tmp/brewbox-pruefung/app'; n=0; W='hafenwelt/'; HIER=os.path.dirname(os.path.abspath(__file__))
def put(w,d): urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8902'+w,json.dumps(d).encode(),method='PUT'))
def repo(): return json.load(urllib.request.urlopen('http://127.0.0.1:8902/_r'))
def ok(b,t):
  global n; print('OK ' if b else 'FEHLER',t,flush=True); n+=not b
async def bis(pg,js,t=8):
  e=time.time()+t
  while time.time()<e:
    if await pg.evaluate(js): return True
    await asyncio.sleep(.04)
  return False
async def repo_bis(f,t=25):
  e=time.time()+t
  while time.time()<e:
    if f(repo()): return True
    await asyncio.sleep(.1)
  return False
P=W+'person/'; LANG='\n'.join(f'- Punkt {i} mit ein paar Worten dazu, was hier geschieht' for i in range(14))
D={'person/olga.md':'---\nart: person\nname: Olga Brenn\nwerte: regelwerk/statblock/krabbe.md\n---\n\nStimme: rau\nGeste: wischt die Hände ab\nWill: Ruhe\n\n## Auf einen Blick\n\nLotsin.\n\n## Geheimnisse\n\n- Kann nicht schwimmen.\n\n## Für Spieler\n\nEine Lotsin mit rauer Stimme.\n',
 'person/till.md':'---\nart: person\nname: Till Harms\n---\n','szene/sturm.md':'---\nart: szene\nname: Sturm\n---\n\nAnker: Es pfeift.\n\n## Spielen\n\n### Bild\n\n'+LANG+'\n\n## Ausgang\n\n- **Sie fliehen:** Das Boot ist weg. Mirabell sieht es.\n',
 'sc/anna.md':'---\nart: sc\nname: Mirabell Dorn\nspieler: Anna\n---\n\nAusweichen: 12\nSchwellen: 7 / 14\n','sc/ben.md':'---\nart: sc\nname: Korvin Asch\nspieler: Ben\n---\n\nAusweichen: 10\n',
 'encounter/mole.md':'---\nart: encounter\nname: Kampf an der Mole\nsc: 4\nstufe: 1\n---\n\n## Gruppen\n\n### Am Wasser\n- regelwerk/statblock/krabbe.md | Krabbe 1 |  | a1\n- regelwerk/statblock/krabbe.md | Krabbe 2 |  | a2\n',
 'hand/steg.md':'---\nart: hand\nname: Steg\n---\n\n## Spalte 1\n- hafenwelt/szene/sturm.md\n\n## Spalte 2\n- hafenwelt/person/olga.md\n','hand/kampf.md':'---\nart: hand\nname: Mole\n---\n\n## Spalte 1\n- hafenwelt/encounter/mole.md\n','playmat/erste.md':'---\nart: playmat\nname: Erste Nacht\n---\n\n- hafenwelt/hand/steg.md\n- hafenwelt/hand/kampf.md\n'}
R={'regelwerk/statblock/krabbe.md':'---\nart: statblock\nname: Strandkrabbe\nrang: 1\ntyp: Standard\n---\n\nSG: 11\nSchwellen: 4 / 8\nTreffer: 5\nStress: 2\nAngriff: +1\n'}
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in {**{W+k:v for k,v in D.items()},**R}.items(): put('/_set',{'p':p,'t':t})
  async with async_playwright() as pw:
    b=await pw.chromium.launch(); err=[]
    async def geraet(w,h,vor=None,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      if vor: await vor(c)
      t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); await t.goto(U+'spieltisch.html'); await t.wait_for_selector('#stand[data-art=gut]'); await t.wait_for_selector('.oeffne'); return c,t
    jetzt=lambda g: g.evaluate("import('./js/abgleich.js').then(m=>m.abgleichen({sofort:true}))")
    ROLLT="[...document.querySelectorAll('#matte .karte:not([hidden]) .inhalt')].filter(i=>i.scrollHeight>i.clientHeight+4).length"
    # ---- Großer Bildschirm
    c,t=await geraet(2259,1225); await t.click('.oeffne:has-text("Steg")'); await t.wait_for_selector('#matte .seitenreihe')
    ok(await t.locator('#matte .karte[data-art=szene] .seitenname').all_inner_texts()==['Spielen','Ausgang'],'viel Platz: alle Seiten offen nebeneinander'); ok(await t.evaluate(ROLLT)==0,'keine Karte rollt in sich'); await t.screenshot(path=B+'tisch.png')
    await t.click('#seiten'); ok(await bis(t,"document.querySelectorAll('#matte .reiter').length>0&&!document.querySelector('.seitenreihe')"),'auf Wunsch wieder Reiter'); await t.click('#seiten'); await t.wait_for_selector('.seitenreihe')
    # ---- Rückgängig
    await t.click('#furchtdazu'); await t.wait_for_timeout(150); await t.click('#rueck'); ok(await bis(t,"document.querySelector('#furcht b').textContent==='0'") and await t.locator('#matte .karte').count()==2,'Furcht zurück, der Tisch bleibt'); ok('Furcht steht wieder auf 0' in await t.inner_text('.kurzmeldung'),'und es sagt, was es war')
    await t.click('.zeilenkarte:has-text("Kampf an der Mole")'); await t.click('.kampfauf'); await t.wait_for_selector('.kampfbrett'); ok(await t.locator('.gzeile').count()==2 and await t.locator('.kampftafel .gegner').count()==1 and await t.evaluate("(r=>r.scrollHeight<=r.clientHeight+2)(document.querySelector('#bogen .rolle'))"),'Übersicht: alle Gegner links, einer ganz rechts, nichts rollt'); await t.click('.gzeile .gname:has-text("Krabbe 2")'); ok(await bis(t,"document.querySelector('.kampftafel .gname').textContent==='Krabbe 2'&&document.querySelector('.gzeile.gewaehlt .gname').textContent==='Krabbe 2'"),'antippen wechselt die Tafel'); await t.locator('.gzeile >> nth=0').locator('[aria-label="Treffer 1"]').click(); await t.wait_for_timeout(300); await t.locator('.gzeile >> nth=0').locator('[aria-label="Treffer 1"]').click(); ok(await bis(t,"document.querySelectorAll('.kampfbrett .voll').length===0"),'gezählt wird auch in der Zeile'); await t.screenshot(path=B+'uebersicht.png'); await t.click('[data-k="ansicht:1"]'); ok('Mirabell Dorn' in await t.inner_text('.kampfgruppenwerte') and 'Ausweichen 12' in await t.inner_text('.kampfgruppenwerte'),'die Werte der Gruppe stehen im Kampf')
    V="[...document.querySelectorAll('.kampfbrett .gegner')].map(g=>g.querySelectorAll('.spur.tp .voll').length).join()"
    T=lambda g,i: t.locator(f'.kampfbrett .gegner >> nth={g}').locator(f'[aria-label="Treffer {i}"]')
    await T(0,2).click(); await T(1,1).click(); await T(0,3).click(); await t.wait_for_timeout(400); ok(await t.evaluate(V)=='3,1','drei Tipps auf zwei Gegner')
    await t.click('#rueck'); ok(await bis(t,V+"==='2,1'"),'nimmt nur den letzten Treffer zurück'); ok('Treffer bei Krabbe 1' in await t.inner_text('.kurzmeldung'),'Meldung nennt den Gegner'); await t.click('#rueck'); await t.click('#rueck'); ok(await bis(t,V+"==='0,0'") and await t.is_visible('.kampfbrett'),'alle zurück, der Kampf bleibt offen')
    async with c.expect_page() as neu: await t.click('[data-k=fenster]')
    f=await neu.value; await f.wait_for_selector('.kampfbrett'); ok(await bis(t,"!document.querySelector('.bogen')") and await f.is_visible('.kampfbrett'),'Kampf im eigenen Fenster, hier liegt wieder der Tisch'); await f.locator('.kampfbrett [aria-label="Treffer 1"] >> nth=0').click(); ok(await bis(t,"document.querySelector('.egruppen')&&import('./js/speicher.js').then(m=>m.angabe('kampf')).then(k=>Object.keys(k).length===1)"),'beide zählen denselben Kampf'); await f.close()
    await t.click('#legende'); ok(await t.locator('.legende .artband').count()==18,'Legende zeigt alle Kartenarten'); ok(await t.evaluate("(()=>{const f=[...document.querySelectorAll('.legende .artband:not(.regel)')].map(x=>getComputedStyle(x).getPropertyValue('--kopf'));return new Set(f).size===f.length})()"),'jede Akte und Spielkarte hat ihre eigene Farbe'); await t.click('[data-k=fensterzu]')
    # ---- Neue Karte mit Art und Namen
    await t.click('#neuekarte'); await t.wait_for_selector('.namenswahl'); ok(await t.locator('.namenswahl').count()==6,'sechs Namen zur Wahl'); name=await t.inner_text('.namenswahl >> nth=0'); await t.click('.namenswahl >> nth=0'); ok(await repo_bis(lambda r:any(k.startswith(P) and f'art: person\nname: {name}\n' in v for k,v in r.items())),'Person mit Namen angelegt'); ok(await bis(t,f"[...document.querySelectorAll('#matte .karte[data-art=person] h2')].some(h=>h.textContent==={json.dumps(name)})"),'und sie liegt auf dem Tisch'); ok(await t.frame_locator('#seitenkasten iframe').locator('.fehltliste button:has-text("Stimme")').count()==1,'mit den Feldern einer Person'); await t.click('#seitenzu')
    # ---- Spielerfenster
    s=await c.new_page(); await s.goto(U+'spieler.html'); await s.wait_for_timeout(300); ok((await s.inner_text('#schirm')).strip()=='','Spielerfenster beginnt leer')
    await t.click('#matte .karte:has-text("Olga Brenn") [data-k=zeigen]'); ok(await bis(s,"document.querySelector('#schirm').innerText.includes('Eine Lotsin mit rauer Stimme')"),'zeigt den Text für Spieler'); x=await s.evaluate("document.documentElement.outerHTML"); ok('schwimmen' not in x and 'Ruhe' not in x and 'hafenwelt' not in x,'und nichts sonst, auch nicht im Quelltext'); await s.screenshot(path=B+'schirm.png')
    ok('Olga' in await t.inner_text('#schirmknopf'),'am Tisch steht, was die Spieler sehen'); ok(await t.locator('#matte .karte[data-art=szene] [data-k=zeigen]').count()==0,'ohne Freigabe kein Knopf'); await t.click('#schirmknopf'); ok(await bis(s,"document.querySelector('#schirm').innerText.trim()===''"),'ein Tipp, und sie sehen nichts mehr'); await s.close()
    # ---- Großer Kasten: Hinlegen aus der Trefferliste, Gruppe beim Vorbereiten
    k=await c.new_page(); await k.set_viewport_size({'width':1422,'height':950}); await k.goto(U+'kasten.html'); await k.fill('#suche','Till'); await k.click('.mitknopf:has-text("Till Harms") .hin'); ok(await bis(t,"[...document.querySelectorAll('#matte h2')].some(h=>h.textContent==='Till Harms')"),'Hinlegen geht auch aus dem großen Kasten')
    await k.click('[data-modus=session]'); await k.wait_for_selector('.gruppenblick button'); x=await k.locator('.gruppenblick button').all_inner_texts(); ok(any('Mirabell' in y and '1 Karte' in y for y in x) and any('Korvin' in y and 'ohne Bezug' in y for y in x),'Vorbereitung zeigt, wer an dem Abend nicht vorkommt: '+str(x)); await k.screenshot(path=B+'vorbereiten.png'); await k.click('[data-modus=welt]')
    # ---- Tablet
    c2,i=await geraet(744,1133,has_touch=True); ok(await bis(i,"document.querySelectorAll('#matte .karte').length>=4",25),'Tablet sieht den Tisch'); ok(await bis(i,"document.querySelector('#leiste').classList.contains('zu')"),'die Leiste ist zu, weil Karten liegen'); ok(await i.evaluate("document.querySelector('header.leiste').offsetHeight")<=64,'eine Reihe Knöpfe'); ok(await i.evaluate(ROLLT)==0,'auch hier rollt keine Karte')
    await i.tap('#mehrknopf'); await i.tap('#raeumen'); ok(await bis(i,"!document.querySelector('#leiste').classList.contains('zu')"),'leerer Tisch: Leiste geht auf'); await i.tap('.oeffne:has-text("Steg")'); ok(await bis(i,"document.querySelector('#leiste').classList.contains('zu')&&document.querySelectorAll('#matte .karte').length===2"),'Hand gelegt: Leiste geht zu'); await i.screenshot(path=B+'tablet.png')
    await i.tap('#kastenknopf'); q=i.frame_locator('#seitenkasten iframe'); await q.locator('#suche').fill('Till'); await i.screenshot(path=B+'tabletkasten.png'); ok(await i.evaluate("document.querySelector('#matte .karte').getBoundingClientRect().top<innerHeight-200"),'neben dem Kasten bleibt der Tisch sichtbar'); await q.locator('.mitknopf:has-text("Till Harms") .hin').tap(); ok(await bis(i,"document.querySelector('#seitenkasten').hidden&&document.querySelectorAll('#matte .karte').length===3"),'Hinlegen schließt den Kasten')
    ok(await i.evaluate("[...document.querySelectorAll('button,a')].filter(b=>b.offsetParent&&b.offsetHeight<43).map(b=>b.textContent)")==[],'Tippflächen ab 44 px'); ok(await i.evaluate("document.documentElement.scrollWidth<=innerWidth"),'kein Querscroll')
    # ---- Zwei Geräte, zwei Felder
    setze=lambda g,p,feld,w: g.evaluate("([p,k,w])=>Promise.all([import('./js/akte.js'),import('./js/speicher.js'),import('./js/abgleich.js')]).then(async([a,s,g])=>g.speichere(p,a.setzeFeld((await s.hole(p)).text,k,w)))",[p,feld,w])
    await jetzt(i); await jetzt(t); await c2.set_offline(True); await setze(i,P+'olga.md','zeile:Geste','kratzt sich am Hals'); await setze(i,P+'olga.md','teil:Ausführlich/Aussehen','Groß und hager.'); await setze(t,P+'olga.md','seite:Chronik','- War dabei.'); await setze(t,P+'olga.md','kopf:rolle','Lotsin'); await jetzt(t); await repo_bis(lambda r:'War dabei' in r[P+'olga.md']); await c2.set_offline(False); await jetzt(i)
    soll=lambda x: all(y in x for y in ('Geste: kratzt sich am Hals','Groß und hager.','- War dabei.','rolle: Lotsin','- Kann nicht schwimmen.','Stimme: rau')); ok(await repo_bis(lambda r:soll(r[P+'olga.md'])),'verschiedene Felder: beide Änderungen gelten'); ok('zwei Fassungen' not in await i.inner_text('#stand'),'ohne Rückfrage'); await jetzt(t); ok(await bis(t,"import('./js/speicher.js').then(m=>m.hole('hafenwelt/person/olga.md')).then(e=>e.text.includes('kratzt sich')&&!e.wartet)"),'auch am PC')
    await c2.set_offline(True); await setze(i,P+'olga.md','zeile:Stimme','leise'); await setze(t,P+'olga.md','zeile:Stimme','schrill'); await jetzt(t); await repo_bis(lambda r:'schrill' in r[P+'olga.md']); await c2.set_offline(False); await jetzt(i); ok(await bis(i,"document.querySelector('#stand').textContent.includes('zwei Fassungen')",20),'dasselbe Feld: es fragt weiter nach'); ok('schrill' in repo()[P+'olga.md'],'nichts überschrieben')
    await i.evaluate("import('./js/abgleich.js').then(m=>m.entscheide('hafenwelt/person/olga.md','hier'))"); ok(await repo_bis(lambda r:'Stimme: leise' in r[P+'olga.md']),'Entscheidung gilt')
    # ---- Bündeln und Bremse, mit echten Wartezeiten
    zahl=[]; bremse=[False]
    async def vor(x):
      async def cfg(r): a=await r.fetch(); await r.fulfill(response=a,body=(await a.text()).replace('RUHE = 0','RUHE = 3000').replace('SPAETESTENS = 60_000','SPAETESTENS = 9000'))
      async def api(r):
        if r.request.method=='PUT': zahl.append(time.time())
        if bremse[0] and r.request.method!='OPTIONS': return await r.fulfill(status=403,headers={'retry-after':'3','access-control-allow-origin':'*','access-control-expose-headers':'retry-after'},body='{}')
        await r.continue_()
      await x.route('**/js/config.js',cfg); await x.route('http://127.0.0.1:8902/**',api)
    c3,g=await geraet(1422,900,vor=vor,service_workers='block'); await g.wait_for_timeout(1500); zahl.clear()
    for j in range(6): await setze(g,P+'till.md','seite:Auf einen Blick','Satz '+' '.join(str(y) for y in range(j+1))); await g.wait_for_timeout(700)
    ok(len(zahl)==0,'solange geschrieben wird, geht nichts hoch'); ok(await repo_bis(lambda r:'Satz 0 1 2 3 4 5' in r[P+'till.md'],15) and len(zahl)==1,f'danach einmal: {len(zahl)}')
    await setze(g,P+'till.md','zeile:Will','Fische'); zahl.clear(); await jetzt(g); ok('Will: Fische' in repo()[P+'till.md'],'ein Tipp auf den Stand lädt sofort hoch')
    bremse[0]=True; await setze(g,P+'till.md','zeile:Will','Krebse'); await jetzt(g); ok(await bis(g,"document.querySelector('#stand').textContent.includes('GitHub bremst')"),'Bremse wird erklärt'); zahl.clear(); await jetzt(g); await jetzt(g); ok(len(zahl)==0,'und nicht weiter angeklopft'); bremse[0]=False; ok(await repo_bis(lambda r:'Krebse' in r[P+'till.md'],40),'danach geht es von selbst weiter'); await c3.close()
    # ---- Die Antwort auf ein Hochladen geht verloren, gleich danach wird es zurückgenommen
    verloren=[False]
    async def schluckt(x):
      async def api(r):
        if verloren[0] and r.request.method=='PUT' and 'till.md' in r.request.url: verloren[0]=False; await r.fetch(); return await r.abort()
        await r.continue_()
      await x.route('http://127.0.0.1:8902/**',api)
    c4,g=await geraet(1422,900,vor=schluckt,service_workers='block'); await g.wait_for_timeout(1500); vorher=repo()[P+'till.md']; verloren[0]=True
    await g.evaluate("([p,a])=>Promise.all([import('./js/speicher.js'),import('./js/abgleich.js')]).then(async([s,m])=>{await m.speichere(p,a.replace('Krebse','Muscheln'));await m.abgleichen({sofort:true});await m.speichere(p,a);await m.abgleichen({sofort:true});})",[P+'till.md',vorher])
    ok(not verloren[0] and await repo_bis(lambda r:r[P+'till.md']==vorher,15),'Antwort verloren: die jüngere eigene Fassung gilt'); ok(await g.evaluate("p=>import('./js/speicher.js').then(s=>s.hole(p)).then(e=>e.text)",P+'till.md')==vorher,'und bleibt auch hier stehen'); await c4.close()
    # ---- Nachtrag
    await t.evaluate("scrollTo(0,0)"); await t.click('#nachtragknopf'); await t.wait_for_selector('[data-k=nrest]'); ok(await t.locator('.nachinhalt > textarea').count()==3 and await t.locator('.nachkarte[open]').count()==0,'Nachtrag: drei Felder, Karten zugeklappt'); await t.fill('[data-k=nfaeden]','- Der Leuchtturm ruft.'); await t.screenshot(path=B+'nachtrag.png'); await t.click('.nachfuss .haupt'); await t.click('.nachfuss .haupt'); ok(await repo_bis(lambda r:any(x.startswith(W+'protokoll/') and '## Offene Fäden\n\n- Der Leuchtturm ruft.' in v for x,v in r.items())),'offener Faden liegt im Protokoll')
    await k.click('[data-modus=session]'); ok(await bis(k,"document.querySelector('.stehtan')?.textContent.includes('Leuchtturm')"),'und beim nächsten Vorbereiten oben')
    # ---- Druck der ganzen Playmat
    await k.click('[data-modus=welt]'); await k.evaluate("location.hash='#sammlung/druck'"); await k.click('[data-k="vorlage:kartei"]'); await k.select_option('[data-k=druckplaymat]',label='Erste Nacht (3)'); ok(await bis(k,"document.querySelectorAll('.druckliste li').length===3"),'ganze Playmat auf Papier')
    # ---- Fassungen
    t2=await c.new_page(); await t2.goto(U); ok(await bis(t2,"document.querySelector('#fassung').textContent.startsWith('Fassung vom')"),'Startseite nennt die Fassung'); d=APP+'/js/namen.js'; open(d,'a').write('\nexport const NEUESTES = 1;\n')
    await t2.evaluate("navigator.serviceWorker.ready.then(r=>r.update())"); await t2.wait_for_timeout(700); ok(await t2.evaluate("fetch('js/namen.js').then(r=>r.text()).then(x=>!x.includes('NEUESTES'))"),'halb Hochgeladenes erreicht niemanden')
    subprocess.run([sys.executable,HIER+'/fassung.py',APP],check=True,capture_output=True); await t2.evaluate("navigator.serviceWorker.ready.then(r=>r.update())"); ok(await bis(t2,"!!document.querySelector('.neuefassung')",12),'neue Fassung meldet sich'); ok(await t2.evaluate("fetch('js/namen.js').then(r=>r.text()).then(x=>!x.includes('NEUESTES'))"),'gewechselt wird nicht von selbst')
    await t2.click('.neuefassung .haupt'); await t2.wait_for_timeout(1500); ok(await t2.evaluate("fetch('js/namen.js').then(r=>r.text()).then(x=>x.includes('NEUESTES'))") and await t2.is_visible('#drin'),'auf Knopfdruck ganz gewechselt'); await c.set_offline(True); await t2.reload(); ok(await t2.is_visible('#drin'),'und ohne Netz da'); await c.set_offline(False)
    ok(not err,'keine Programmfehler '+str(err)); await b.close()
asyncio.run(main()); print('Fehler Etappe 7:',n); raise SystemExit(n>0)
