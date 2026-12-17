# Regelwerk, Encounter und ein ganzer Kampf auf zwei Geräten. Alle Gegner, Gegenstände und Namen sind erfunden.
import asyncio,json,urllib.request,time
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/k_'; n=0; W='hafenwelt/'; R='regelwerk/'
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
async def repo_bis(f,t=20):
  e=time.time()+t
  while time.time()<e:
    if f(repo()): return True
    await asyncio.sleep(.1)
  return False
def sb(name,typ,rang=1,tp=4,st=2,mehr='',kopf=''): return f'---\nart: statblock\nname: {name}\nrang: {rang}\ntyp: {typ}\nwaffe: Haken\nreichweite: kurz\nschaden: 1W8+2 phy\n{kopf}quelle: Testbuch S. 1\n---\n\nSG: 12\nSchwellen: 5 / 9\nTreffer: {tp}\nStress: {st}\nAngriff: +1\n\n## Beschreibung\n\nRiecht nach Tang.\n\n## Fähigkeiten\n\n{mehr or "### Nasser Griff | Aktion"+chr(10)*2+"Markiere 1 Stress und zieh das Ziel heran."}\n'
D={R+'statblock/krabbe.md':sb('Strandkrabbe','Lakai',tp=1,st=1),R+'statblock/lotse.md':sb('Nebellotse','Standard',mehr='### Läuten | Reaktion | Countdown 3 ↻ Glocke\n\nBei 0 läutet die Glocke.\n\n> Wer hört sie?',kopf='bild: hafenwelt/bild/x.jpg\n'),
R+'statblock/kapitaen.md':sb('Kapitän Grau','Solo',2,3,2,kopf=f'phase2: {R}statblock/kapitaen-2.md\n'),R+'statblock/kapitaen-2.md':sb('Kapitän Grau, ertrunken','Solo',2,2,3),
R+'statblock/leviathan.md':'---\nart: statblock\nname: Der Kranwal\nrang: 2\ntyp: Koloss\n---\n\nSchwellen: 10 / 20\nStress: 4\n\n## Fähigkeiten\n\n### Woge | Aktion\n\nAlles schwankt.\n\n## Segment: Arm\n\n- Anzahl: 2\n- SG: 13\n- Treffer: 2\n- Angriff: +1\n\n### Greifen | Aktion\n\nHält fest.\n\n## Segment: Panzer\n\n- Anzahl: 1\n- SG: 15\n- Hinweis: immun\n\n## Segment: Herz\n\n- SG: 15\n- Treffer: 1\n\n### Tödlich | Passiv\n\nOhne Herz kein Wal.\n',
R+'schauplatz/mole.md':'---\nart: schauplatz\nname: Rutschige Mole\nrang: 1\ntyp: Gelände\n---\n\nSG: 11\n\n## Merkmale\n\n### Glitschig | Passiv\n\nWer rennt, fällt.\n',
R+'gegenstand/oel.md':'---\nart: gegenstand\nname: Lampenöl\nkategorie: Verbrauchsgut\nnr: 1\n---\n\n## Beschreibung\n\nBrennt lange.\n',R+'gegenstand/haken.md':'---\nart: gegenstand\nname: Enterhaken\nkategorie: Primärwaffe\nrang: 1\nattribut: Stärke\ndistanz: kurz\nschaden: W8+1 phy\nfuehrung: einhändig\nmerkmal: Zug\nnr: 2\n---\n\n## Merkmal\n\nZieht.\n',
R+'loot/strandgut.md':f'---\nart: loot\nname: Strandgut\nwuerfel: Klein = 1W4 | Groß = 2W4\n---\n\n## Einträge\n\n- 1–3: {R}gegenstand/oel.md\n- 5: {R}gegenstand/haken.md\n- 5–8: {R}gegenstand/oel.md\n',
W+'person/olga.md':f'---\nart: person\nname: Olga Brenn\nwerte: {R}statblock/lotse.md\n---\n\nStimme: rau\n\n## Auf einen Blick\n\nRiecht nach Teer.\n',W+'ort/hafen.md':'---\nart: ort\nname: Der Hafen\n---\n',
W+'encounter/mole.md':f'---\nart: encounter\nname: Kampf an der Mole\nordner: Hafen\nsc: 3\nstufe: 2\nschauplatz: {R}schauplatz/mole.md\n---\n\n## Plan\n\nSie kommen bei Flut.\n\n## Gruppen\n\n### Vorhut\n- {R}statblock/krabbe.md | Krabbe 1 |  | a1\n- {R}statblock/krabbe.md | Krabbe 2 | herbeigerufen | a2\n- {W}person/olga.md |  |  | a3\n\n### Nachhut\n- {R}statblock/kapitaen.md |  | versteckt | a4\n- {R}statblock/leviathan.md |  |  | a5\n\n## Countdowns\n\n- Flut | 2 | f1\n',
W+'hand/abend.md':f'---\nart: hand\nname: Abend\n---\n\n## Spalte 1\n- {W}encounter/mole.md\n\n## Spalte 2\n- {W}person/olga.md\n',W+'playmat/erste.md':f'---\nart: playmat\nname: Erste Nacht\n---\n\n- {W}hand/abend.md\n'}
E=W+'encounter/mole.md'
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); await t.goto(U+'kasten.html'); await t.wait_for_selector('#stand[data-art=gut]'); await t.wait_for_timeout(300); return c,t
    c,k=await geraet(1500,1000)
    zu=lambda h,g=k: g.evaluate(f"location.hash='{h}'")
    K=lambda x: f'[data-k="r:{x}"]'
    # ---- Listen ----
    ok(await k.evaluate("[...document.querySelectorAll('#weltwahl option')].map(o=>o.value).join()")=='hafenwelt,+','das Regelwerk ist keine Welt')
    await zu('#sammlung/gegner'); await k.wait_for_selector('.treffer[data-art=statblock]'); ok(await k.locator('#mitte .treffer').count()==5,'alle Gegner in der Liste')
    await k.click(K('l:typ:Solo')); ok(await bis(k,"document.querySelectorAll('#mitte .treffer').length===2"),'Filter nach Typ'); await k.click(K('l:typ:Solo'))
    await k.fill('#suche','Lampen'); ok(await bis(k,"document.querySelector('#mitte .treffer')?.innerText.includes('Lampenöl')"),'die Suche findet Gegenstände'); await k.fill('#suche','')
    # ---- Gegner lesen, bearbeiten, Fähigkeit übernehmen ----
    await zu('#akte/'+R+'statblock/lotse.md'); await k.wait_for_selector('#mitte .gegner'); t=await k.inner_text('#mitte'); ok('Läuten' in t and 'Wer hört sie?' in t and '5 / 9' in t,'Gegner zum Lesen'); ok(await k.input_value('#weltwahl')=='hafenwelt','die Welt bleibt, wie sie ist')
    await k.click(K('bearbeiten')); await k.fill(K('tp'),'6'); await k.fill(K('f:0n'),'Glocke läuten'); await k.keyboard.press('Enter')
    ok(await repo_bis(lambda r:'Treffer: 6' in r[R+'statblock/lotse.md'] and '### Glocke läuten | Reaktion | Countdown 3 ↻ Glocke' in r[R+'statblock/lotse.md']),'Werte und Fähigkeit gespeichert'); ok('bild: hafenwelt/bild/x.jpg' in repo()[R+'statblock/lotse.md'],'fremde Angaben bleiben stehen')
    await k.click(K('fbib')); await k.fill('.auswahlfenster input[type=search]','greifen'); ok(await bis(k,"document.querySelectorAll('.auswahlzeile').length===1"),'Bibliothek kennt auch Segmente'); await k.click('.auswahlzeile button'); await k.click('[data-k=fensterzu]')
    ok(await repo_bis(lambda r:'### Greifen | Aktion | aus Der Kranwal, Arm' in r[R+'statblock/lotse.md']),'Fähigkeit übernommen, mit Herkunft')
    await k.focus(K('ziele')); await k.keyboard.type('Läutet und wartet'); put('/_set',{'p':W+'notiz/neu.md','t':'---\nart: notiz\nname: Von drüben\n---\n\nHallo.\n'}); await k.evaluate("import('./js/abgleich.js').then(m=>m.abgleichen())"); await k.wait_for_timeout(900); await k.keyboard.type(' ab.'); ok(await k.input_value(K('ziele'))=='Läutet und wartet ab.','ein Abgleich reißt das Schreibfeld nicht weg')
    await k.click(K('bearbeiten')); ok(await repo_bis(lambda r:'Läutet und wartet ab.' in r[R+'statblock/lotse.md']),'und alles Getippte kommt an')
    await k.click(K('kopie')); ok(await bis(k,"document.querySelector('#name')?.value==='Nebellotse (eigen)'"),'eigene Kopie')
    # ---- Encounter bauen ----
    await zu('#akte/'+E); await k.wait_for_selector('.kpkasten'); t=await k.inner_text('.kpkasten'); ok('8 von 12' in t and '1 ohne Wert' in t and '1 herbeigerufen' in t,f'Kampfpunkte: {t.splitlines()[0]}')
    await k.click(K('sc+')); ok(await bis(k,"document.querySelector('.kpkasten').innerText.includes('8 von 15')"),'mehr SC, mehr Punkte'); await k.click(K('schaden')); ok(await bis(k,"document.querySelector('.kpkasten').innerText.includes('8 von 13')"),'+1W4 Schaden kostet zwei')
    await k.click(K('g0add')); await k.fill('.auswahlfenster input[type=search]','Strand'); await k.click('.auswahlzeile button:has-text("+4")'); await k.click('[data-k=fensterzu]'); ok(await bis(k,"document.querySelector('.kpkasten').innerText.includes('5 Lakaien (2 Gruppen à 4) 2')"),'eine Gruppe Lakaien mit einem Tipp'); ok(await repo_bis(lambda r:'Strandkrabbe 4' in r[E] and '## Plan\n\nSie kommen bei Flut.' in r[E]),'durchnummeriert, der Plan bleibt')
    await k.click('#rueck'); ok(await bis(k,"document.querySelector('.kpkasten').innerText.includes('8 von 13')"),'Rückgängig nimmt sie wieder heraus')
    await k.click(K('ma4')); await k.click(K('ma4p')); ok(await bis(k,"document.querySelector('#name')?.value==='Kapitän Grau'&&document.querySelector('[data-gruppe=Werte] .gegner')"),'aus dem Gegner wird eine Person mit Werten'); kap=next(x for x in [await k.evaluate("decodeURIComponent(location.hash.slice(6))")]); ok(await repo_bis(lambda r:f'- {kap} |' in r[E] and f'werte: {R}statblock/kapitaen.md' in r.get(kap,'')),'und kämpft weiter mit')
    ok('Riecht nach Tang' not in await k.inner_text('[data-gruppe=Werte]'),'bei der Person steht nur das Spielwerte-Gerüst'); await k.screenshot(path=B+'person.png'); await zu('#akte/'+E); await k.wait_for_selector('.kpkasten'); await k.screenshot(path=B+'encounter.png')
    put('/_set',{'p':W+'person/till.md','t':'---\nart: person\nname: Till Harms\n---\n\nWill: nach Hause\n'}); await k.evaluate("import('./js/abgleich.js').then(m=>m.abgleichen())"); await k.wait_for_timeout(900); await k.click(K('ma2')); await k.click(K('ma2i')); await k.fill('.auswahlfenster input[type=search]','Till'); await k.click('.auswahlzeile button'); ok(await repo_bis(lambda r:f'- {W}person/till.md |' in r[E] and f'werte: {R}statblock/krabbe.md' in r[W+'person/till.md']),'Gegner mit vorhandener Person verknüpft, sie bekommt die Werte')
    # ---- Kampf auf zwei Geräten ----
    await k.goto(U+'spieltisch.html'); await k.wait_for_selector('.stapel'); await k.click('.stapel',position={'x':30,'y':12}); await k.wait_for_selector('.kampfauf'); await k.screenshot(path=B+'tisch.png'); await k.click('.kampfauf'); await k.click('[data-k="ansicht:1"]'); await k.wait_for_selector('#bogen .kampfbrett')
    ok('3 von 3' in await k.inner_text('#bogen .kampfgruppe >> nth=0'),'alle stehen'); G=lambda key,g=k: g.locator(f'#bogen .gegner[data-key="{key}"]'); ka=E+'#a1'
    await G(ka).locator('[aria-label="Treffer 1"]').click(); ok(await bis(k,f"document.querySelector('#bogen .gegner[data-key=\"{ka}\"]')?.classList.contains('besiegt')"),'Krabbe besiegt'); ok('2 von 3' in await k.inner_text('#bogen .kampfgruppe h3 >> nth=0'),'die Gruppe zählt mit')
    o=W+'person/olga.md#'; await G(o).locator('[aria-label="Treffer 3"]').click(); await G(o).locator('[aria-label="Glocke herunter"]').click(); ok(await bis(k,f"document.querySelector('#bogen .gegner[data-key=\"{o}\"] .kuhr b')?.textContent==='2'"),'Countdown läuft')
    for _ in range(2): await G(o).locator('[aria-label="Glocke herunter"]').click(); await k.wait_for_timeout(150)
    ok(await G(o).locator('.ausgeloest').count()==1,'bei 0 meldet er sich'); await G(o).locator('.ausgeloest').click(); ok(await bis(k,f"document.querySelector('#bogen .gegner[data-key=\"{o}\"] .kuhr b')?.textContent==='3'"),'und beginnt als Schleife von vorn')
    q=kap+'#'; await G(q).locator('[aria-label="Treffer 3"]').click(); ok(await bis(k,"!!document.querySelector('.phasenknopf')"),'nächste Phase bietet sich an'); ok(not await G(q).evaluate("e=>e.classList.contains('besiegt')"),'besiegt ist er noch nicht'); await k.click('.phasenknopf'); ok(await bis(k,f"document.querySelector('#bogen .gegner[data-key=\"{q}\"]')?.innerText.includes('Phase 2 von 2')"),'Phase 2, Treffer wieder leer'); ok(await G(q).locator('.spur.tp .voll').count()==0 and await G(q).locator('.spur.tp button').count()==2,'mit den Werten der zweiten Phase')
    w=E+'#a5'
    await G(w).locator('.segment >> nth=0').locator('[aria-label="Treffer 2"]').click(); await k.wait_for_timeout(200); await G(w).locator('.segment >> nth=1').locator('.segkopf .gzustand').click(); ok(await bis(k,"document.querySelectorAll('#bogen .segment.zerstoert').length===1&&document.querySelectorAll('#bogen .segment.beschaedigt').length===1"),'Koloss: Arm 1 zerstört, Arm 2 beschädigt')
    H_=G(w).locator('.segment >> nth=3').locator('[aria-label="Treffer 1"]'); tot=lambda b: bis(k,f"document.querySelector('#bogen .gegner[data-key=\"{w}\"]').classList.contains('besiegt')==={b}"); await H_.click(); ok(await tot('true'),'Tödliches Segment zerstört: der Koloss fällt sofort'); await H_.click(); ok(await tot('false'),'und steht wieder, wenn man es zurücknimmt'); await H_.click(); await tot('true')
    await G(w).locator('.segment >> nth=1').locator('[aria-label="Treffer 2"]').click(); ok(await bis(k,f"document.querySelector('#bogen .gegner[data-key=\"{w}\"]')?.classList.contains('besiegt')"),'alle verwundbaren Segmente zerstört heißt besiegt')
    for i_ in (1,2,3,4,5): await G(o).locator(f'[aria-label="Treffer {i_}"]').click(no_wait_after=True)
    await k.wait_for_timeout(500); ok(await G(o).locator('.spur.tp .voll').count()==5,'fünf schnelle Tipps, keiner geht verloren'); await G(o).locator('[aria-label="Treffer 3"]').click(); await k.wait_for_timeout(300)
    tk=W+'person/till.md#'; await G(tk).locator('.gname').click(); ok(await bis(k,f"(t=>t?.includes('nach Hause')&&t.includes('Nasser Griff')&&!t.includes('Riecht nach Tang'))(document.querySelector('#bogen .gegner[data-key=\"{tk}\"]')?.innerText)"),'im Kampf: Regeln aus dem Statblock, Wesen aus der Akte'); await G(tk).locator('.gname').click()
    await k.click('[data-k=kort]'); ok(await bis(k,"document.querySelector('.kampfort')?.innerText.includes('Glitschig')"),'Schauplatz daneben'); await k.screenshot(path=B+'kampf.png')
    c2,i=await geraet(1133,744,has_touch=True); await i.goto(U+'spieltisch.html'); ok(await bis(i,"document.querySelector('.matte,#matte').innerText.includes('Kampf an der Mole')",25),'zweites Gerät sieht den Tisch')
    await i.wait_for_selector('.kampfauf'); await i.tap('.kampfauf'); ok(await bis(i,"document.querySelectorAll('#bogen .gzeile').length===5"),'auf dem Tablet beginnt der Kampf zugeklappt'); await i.tap('[data-k="ansicht:1"]'); ok(await bis(i,"document.querySelectorAll('#bogen .segment.zerstoert').length===3&&[...document.querySelectorAll('#bogen .gmarke')].some(x=>x.textContent==='Phase 2 von 2')",30),'und den ganzen Kampfstand'); await i.screenshot(path=B+'ipad.png')
    await i.tap('[data-k="ansicht:0"]'); ok(await bis(i,"document.querySelectorAll('#bogen .gzeile').length===5"),'zugeklappt: eine Zeile je Gegner'); await i.screenshot(path=B+'zu.png')
    await k.click('[data-k=kneu]'); ok(await k.locator('#bogen .voll').count()>0,'Neu beginnen fragt erst nach'); await k.click('[data-k=kneu]'); ok(await bis(k,"document.querySelectorAll('#bogen .voll,#bogen .besiegt,#bogen .zerstoert,#bogen .beschaedigt').length===0&&document.querySelector('#bogen').innerText.includes('Phase 1 von 2')"),'alles auf Anfang'); ok(await bis(i,"[...document.querySelectorAll('#bogen .gzeile')].every(x=>!x.classList.contains('besiegt'))",40),'auch auf dem zweiten Gerät')
    await k.click('#rueck') if await k.is_visible('#rueck') else await k.evaluate("document.querySelector('#rueck').click()"); ok(await bis(k,"document.querySelectorAll('#bogen .zerstoert').length===3"),'und es lässt sich zurücknehmen')
    await k.click('[data-k=zurueck]'); await k.screenshot(path=B+'x.png'); await k.click('#seiten') if await k.is_visible('#seiten') else await k.evaluate("document.querySelector('#seiten').click()"); await k.click('#matte .karte[data-art=person] [data-k="seite:Werte"]',timeout=4000); ok(await bis(k,"document.querySelectorAll('#matte .karte[data-art=person] .spur.tp .voll').length===3"),'die Personenkarte zeigt denselben Stand'); await k.screenshot(path=B+'tisch2.png')
    ok(not any(x in repo()[E] for x in ('tp=','zerst')) and repo()[R+'statblock/leviathan.md']==D[R+'statblock/leviathan.md'],'der Kampf ändert keine Akte')
    # ---- Loot und Beute ----
    await k.goto(U+'kasten.html'); await k.wait_for_selector('#welt .sammlung'); await zu('#akte/'+R+'loot/strandgut.md'); await k.wait_for_selector('.lootwarnung'); t=await k.inner_text('.lootwarnung'); ok('Ohne Eintrag: 4' in t and 'Doppelt belegt: 5' in t,'Tabelle meldet Lücke und doppelten Wurf')
    await k.click('[aria-label=Mehr]'); await k.click('[aria-label=Mehr]'); await k.click(K('w1')); ok(await bis(k,"document.querySelectorAll('.gezogen li').length===3"),'drei auf einmal gezogen')
    while not await k.locator(K('g0a')).count(): await k.click(K('g0n')); await k.wait_for_timeout(120)
    await k.click(K('g0a')); await k.fill('[aria-label="Anderer Name"]','Mira'); await k.fill('[aria-label=Woher]','Angespült'); await k.screenshot(path=B+'aus.png'); await k.click('.zeitfenster .haupt'); ok(await repo_bis(lambda r:'| Mira | 1 |' in r.get(W+'beute/verteilt.md','') and 'Angespült' in r[W+'beute/verteilt.md']),'ausgegeben: wer, wie viel, wann, woher')
    await k.click(K('stapel')); ok(await repo_bis(lambda r:any(p.startswith(W+'hand/beute-') and R+'gegenstand/' in x and p in r[W+'playmat/erste.md'] for p,x in r.items())),'Gezogenes liegt als Stapel auf der Playmat')
    await zu('#sammlung/beute'); ok(await bis(k,"document.querySelector('#mitte').innerText.includes('Mira')"),'Beute je Person'); await k.screenshot(path=B+'beute.png')
    await zu('#akte/'+R+'gegenstand/oel.md'); await k.wait_for_selector(K('aus')); await k.click(K('aus'))
    for _ in range(7): await k.click('.zeitfenster [aria-label=Mehr]')
    ok(await k.inner_text('.zeitfenster .zaehler b')=='5','Verbrauchsgüter höchstens fünf'); await k.click('[data-k=fensterzu]')
    async with k.expect_download() as d: await k.click(K('bild'))
    ok((await d.value).suggested_filename=='Lampenöl.png','Gegenstand als Bild')
    # ---- Neu und leer ----
    await k.click('#neu'); await k.click('#neuliste [data-art=encounter]'); await k.wait_for_selector(K('erste')); await k.click('.kpkasten'); await k.click(K('erste')); await k.wait_for_selector('.auswahlfenster'); await k.click('.auswahlzeile button'); await k.click('[data-k=fensterzu]'); ok(await bis(k,"document.querySelectorAll('.gegnerzeile').length===1"),'leerer Encounter, erster Gegner')
    # ---- iPad hochkant: nichts ragt hinaus, alles groß genug ----
    await i.goto(U+'kasten.html'); await i.set_viewport_size({'width':744,'height':1133}); await i.wait_for_selector('#mitte')
    for h in (E,R+'statblock/leviathan.md',R+'loot/strandgut.md',R+'gegenstand/haken.md'):
      await zu('#akte/'+h,i); await i.wait_for_selector('.regeltun'); await i.wait_for_timeout(250)
      if await i.locator(K('bearbeiten')).count(): await i.tap(K('bearbeiten')); await i.wait_for_selector('.regelform')
      zuklein=await i.evaluate("[...document.querySelectorAll('#mitte .regelform button,#mitte .regeltun button')].filter(x=>x.offsetHeight<43).map(x=>x.textContent+x.offsetHeight)"); breit=await i.evaluate("document.documentElement.scrollWidth-innerWidth+(document.querySelector('#mitte').scrollWidth-document.querySelector('#mitte').clientWidth)")
      ok(not zuklein and breit<=0,f'{h.split("/")[-1]} hochkant passt {zuklein[:4]} {breit}'); await i.screenshot(path=B+'hoch_'+h.split('/')[-1][:-3]+'.png')
    ok(not err,f'keine Programmfehler {err[:3]}'); await b.close()
  print(f'{n} Fehler'); raise SystemExit(n>0)
asyncio.run(main())
