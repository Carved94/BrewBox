# Drucken, Handouts, Claude-Aufträge und „Kampf starten“. Alle Inhalte sind erfunden.
import asyncio,json,urllib.request,time,re,base64
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/d_'; n=0; W='hafenwelt/'; R='regelwerk/'
def put(w,d): urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8902'+w,json.dumps(d).encode(),method='PUT'))
def repo(): return json.load(urllib.request.urlopen('http://127.0.0.1:8902/_r'))
def ok(b,t):
  global n; print('OK ' if b else 'FEHLER',t,flush=True); n+=not b
async def bis(pg,js,t=10):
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
O=W+'person/olga.md'; H=W+'handout/brief.md'
OLGA='---\nart: person\nname: Olga Brenn (Spionin)\nspielername: Olga Brenn\nrolle: Lotsin\nwerte: regelwerk/statblock/lotse.md\n---\n\nStimme: rau\nWill: Ruhe vor Till\n\n## Auf einen Blick\n\nRiecht nach Teer und lügt gern.\n\n## Geheimnisse\n\n- Sie hat das Feuer gelegt.\n\n## Akte\n\nKam vor zwei Jahren. Niemand fragte, woher.\n\n## Für Spieler\n\nDie Lotsin des Hafens. Sie kennt jede Sandbank.\n'
D={O:OLGA,W+'person/till.md':'---\nart: person\nname: Till Harms\n---\n\nStimme: leise\n',
H:'---\nart: handout\nname: Brief vom Leuchtturm\nunterart: Brief\n---\n\n## Auf einen Blick\n\nLiegt unter der Diele.\n\n## Für Spieler\n\n'+'\n\n'.join(f'Liebe Olga, dies ist Absatz {i}. Das Licht ist seit drei Nächten aus, und ich höre etwas auf der Treppe, das nicht atmet. Komm nicht allein und komm nicht bei Nebel.' for i in range(14))+'\n\n*Dein Vater*\n',
W+'handout/plakat.md':'---\nart: handout\nname: Gesucht!\nunterart: Plakat\n---\n\n## Für Spieler\n\nWer den Leuchtturmwärter gesehen hat, melde sich im Hafenamt.\n\n**100 Taler**\n',
W+'szene/sturm.md':'---\nart: szene\nname: Der Sturm\n---\n\nAnker: Es pfeift durch jede Ritze.\nPegel: 1\n\n## Spielen\n\n### Bild\n\n- Gischt\n- Möwen\n\n## Ausgang\n\n- **Sie bleiben:** Das Boot kentert\n',
R+'gegenstand/oel.md':'---\nart: gegenstand\nname: Lampenöl\nkategorie: Verbrauchsgut\n---\n\n## Beschreibung\n\nBrennt zwei Stunden lang, auch im Regen.\n\n## Notiz\n\nGESTRECKT mit Wasser.\n',
R+'gegenstand/haken.md':'---\nart: gegenstand\nname: Der sehr lange Enterhaken von Käpt’n Grausbart\nkategorie: Primärwaffe\nrang: 1\nattribut: Stärke\ndistanz: kurz\nschaden: W8+1 phy\nfuehrung: einhändig\nmerkmal: Zug\n---\n\n## Merkmal\n\n'+'Bei einem Erfolg ziehst du das Ziel bis in unmittelbare Distanz heran. '*4+'\n\n## Beschreibung\n\n'+'Rostig, schwer, und er riecht nach altem Fisch. '*5+'\n',
R+'gegenstand/roman.md':'---\nart: gegenstand\nname: Endloses Logbuch\nkategorie: Gegenstand\n---\n\n## Beschreibung\n\n'+'Noch ein Tag auf See, noch ein Eintrag, noch ein Strich. '*60+'\n',
R+'statblock/lotse.md':'---\nart: statblock\nname: Nebellotse\nrang: 1\ntyp: Standard\nwaffe: Haken\nreichweite: kurz\nschaden: 1W8 phy\n---\n\nSG: 12\nSchwellen: 5 / 9\nTreffer: 4\nStress: 2\nAngriff: +1\n\n## Fähigkeiten\n\n'+'\n\n'.join(f'### Kniff {i} | Aktion\n\nMarkiere 1 Stress und zieh das Ziel heran. Es ist Festgesetzt, bis ihm ein Wurf auf Stärke (12) gelingt oder jemand das Seil kappt.' for i in range(16))+'\n',
W+'hand/abend.md':f'---\nart: hand\nname: Abend\n---\n\n## Spalte 1\n- {O}\n- {W}szene/sturm.md\n- {H}\n',W+'playmat/erste.md':f'---\nart: playmat\nname: Erste Nacht\n---\n\n- {W}hand/abend.md\n'}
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
    async def dazu(name): await k.fill('[data-k=drucksuche]',name); await k.click('.druckwahl .chips button[data-art]:has-text("'+name+'")')
    async def pdf(datei):
      await k.wait_for_timeout(250)
      async with k.expect_download() as d: await k.click('[data-k=pdf]')
      f=await d.value; await f.save_as(B+datei); r=open(B+datei,'rb').read(); await bis(k,"!document.querySelector('[data-k=pdf]').disabled")
      m=[tuple(round(float(x)*25.4/72) for x in z) for z in re.findall(rb'/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]',r)]; px=[tuple(map(int,z)) for z in re.findall(rb'/Width (\d+) /Height (\d+)',r)]
      x=int(re.search(rb'startxref\n(\d+)',r)[1]); heil=r[x:x+4]==b'xref' and all(r[int(z):].startswith(b'%d 0 obj'%(i+1)) for i,z in enumerate(re.findall(rb'\n(\d{10}) 00000 n',r[x:])))
      return f.suggested_filename,m,px,heil
    # ---- Spielkarten ----
    await zu('#sammlung/druck'); await k.wait_for_selector('.druckansicht'); await dazu('Lampenöl'); await dazu('Olga'); await dazu('Enterhaken')
    await k.click(f'[data-k="d+:{R}gegenstand/oel.md"]'); 
    for _ in range(7): await k.click(f'[data-k="d+:{R}gegenstand/oel.md"]')
    ok(await bis(k,"document.querySelector('[data-k=pdf]')?.textContent.includes('(2 Seiten)')"),'elf Karten sind zwei Bögen'); await k.screenshot(path=B+'bogen.png')
    name,m,px,heil=await pdf('bogen.pdf'); ok(m==[(210,297)]*2 and px[0]==(2480,3508) and heil,f'PDF in A4 mit 300 Punkten je Zoll {m} {px} {heil}')
    ok(await repo_bis(lambda r:'gedruckt: ' in r[O]) and repo()[R+'gegenstand/oel.md']==D[R+'gegenstand/oel.md'],'Druck in der Akte vermerkt, das Regelwerk bleibt unberührt')
    ok(await k.evaluate("""import('./js/druck.js').then(m=>{const x={art:'person',name:'Olga Brenn (Spionin)',roh:%s,felder:{spielername:'Olga Brenn'}},t=JSON.stringify(m.spielertext(x));return t.includes('Sandbank')&&!/Feuer|Spionin|lügt|zwei Jahren/.test(t)})"""%json.dumps(OLGA)),'auf der Spielkarte steht nur Freigegebenes')
    ok(await k.evaluate("import('./js/druck.js').then(m=>!JSON.stringify(m.spielertext({art:'gegenstand',roh:%s,felder:{}})).includes('GESTRECKT'))"%json.dumps(D[R+'gegenstand/oel.md'])),'und keine Notiz zum Gegenstand')
    await k.click('[data-k="druck:rueckseite"]'); ok(await bis(k,"document.querySelector('[data-k=pdf]').textContent.includes('(4 Seiten)')"),'mit Rückseiten'); await k.click('[data-k="druck:rueckseite"]')
    await dazu('Logbuch'); ok(await bis(k,"document.querySelector('.druckseiten .hinweis')?.textContent.includes('Endloses Logbuch')"),'zu lang für eine Karte wird gesagt, nicht still gekürzt')
    # ---- Karteikarten ----
    await k.click('[data-k=druckleer]'); await k.click('[data-k="vorlage:kartei"]'); await k.select_option('[data-k=druckstapel]',label='Abend (3)'); await dazu('Nebellotse'); ok(await bis(k,"document.querySelectorAll('.druckliste li').length===4"),'ganzer Stapel mit einem Griff'); await k.wait_for_timeout(500); await k.screenshot(path=B+'kartei.png'); name,m,px,heil=await pdf('kartei.pdf'); ok(len(m)>=2 and heil,f'Langes läuft auf die nächste Karte weiter: {len(m)} Bögen')
    # ---- Handout ----
    await zu('#akte/'+H); await k.click('[data-k=drucken]'); ok(await bis(k,"document.querySelector('[data-k=\"vorlage:handout\"]')?.getAttribute('aria-pressed')==='true'&&document.querySelectorAll('.druckseiten figure').length>=2"),'Handout aus der Akte, mehrere Seiten'); name,m,px,heil=await pdf('brief.pdf'); ok(name=='Brief vom Leuchtturm.pdf' and set(m)=={(148,210)} and heil,f'A5: {name} {m}')
    await k.click('[data-k="druck:format:A5 doppelt"]'); await k.wait_for_timeout(400); name,m,px,heil=await pdf('doppelt.pdf'); ok(set(m)=={(297,210)},'zwei A5 auf einem A4'); await k.screenshot(path=B+'handout.png')
    ok(await repo_bis(lambda r:'gedruckt: ' in r[H]),'vermerkt'); t=repo()[H]; put('/_set',{'p':H,'t':t.replace('Liebe Olga, dies ist Absatz 0','Liebste Olga, dies ist Absatz 0')}); await k.evaluate("import('./js/abgleich.js').then(m=>m.abgleichen())"); await zu('#akte/'+H); ok(await bis(k,"document.querySelector('#zusammen')?.innerText.includes('Seit dem Druck geändert')"),'„Seit dem Druck geändert“')
    await k.click('#zusammen [data-k=austeilen]'); ok(await repo_bis(lambda r:'ausgeteilt: 20' in r[H]),'ausgeteilt'); await k.screenshot(path=B+'akte.png')
    # ---- Landkarte: ein Bild, quer ----
    await k.evaluate("""async()=>{const c=document.createElement('canvas');c.width=2400;c.height=1600;const g=c.getContext('2d');g.fillStyle='#8db7ce';g.fillRect(0,0,2400,1600);g.fillStyle='#24506e';g.fillRect(300,300,900,700);const d=await new Promise(r=>c.toBlob(r,'image/jpeg'));const b=await import('./js/bilder.js');await b.legeBild({pfad:'hafenwelt/bild/karte.jpg',daten:d,wartet:true});const a=await import('./js/abgleich.js');await a.speichere('hafenwelt/landkarte/hafen.md','---\\nart: landkarte\\nname: Die Bucht\\nbild: hafenwelt/bild/karte.jpg\\n---\\n');await a.speichere('hafenwelt/person/till.md','---\\nart: person\\nname: Till Harms\\nbild: hafenwelt/bild/karte.jpg\\n---\\n\\n## Für Spieler\\n\\nEin stiller Mann mit großen Händen.\\n')}""")
    await zu('#akte/'+W+'landkarte/hafen.md'); await k.click('[data-k=drucken]'); await bis(k,"document.querySelectorAll('.druckseiten figure').length===1"); name,m,px,heil=await pdf('karte.pdf'); ok(m==[(420,297)] and px[0][0]*px[0][1]<=16.01e6 and heil,f'Landkarte in A3 quer {m} {px}')
    await zu('#akte/'+W+'person/till.md'); await k.click('[data-k=drucken]'); await bis(k,"document.querySelectorAll('.druckseiten figure').length===1"); await pdf('bild.pdf')
    # ---- Claude ----
    await zu('#akte/'+O); await k.click('[data-k=fuerclaude]'); ok(await bis(k,"document.activeElement.matches('.wunschform input')"),'Wunsch gleich tippbar'); await k.keyboard.type('Kürzen, aber Teer behalten'); await k.keyboard.press('Enter'); ok(await repo_bis(lambda r:'auftrag: Kürzen, aber Teer behalten' in r[O]),'Auftrag vorgemerkt')
    await zu('#sammlung/claude'); await k.wait_for_selector('.auftraege'); ok('Kürzen, aber Teer behalten' in await k.inner_text('.auftraege'),'steht in der Liste'); await k.fill('[aria-label="Freier Auftrag an Claude"]','Drei Gerüchte für den Markt'); await k.keyboard.press('Enter'); ok(await repo_bis(lambda r:any(x.startswith('---\nart: auftrag\nname: Drei Gerüchte') for x in r.values())),'freier Auftrag')
    alt=repo()[O]; neu=alt.replace('Riecht nach Teer und lügt gern.','Riecht nach Teer.').replace('Kam vor zwei Jahren. Niemand fragte, woher.','Kam vor zwei Jahren.').replace('Stimme: rau','Stimme: rau, kurze Sätze')
    put('/_set',{'p':W+'vorschlag/olga.md','t':f'---\nart: vorschlag\nname: Olga\nziel: {O}\nauftrag: Kürzen, aber Teer behalten\nbegruendung: Zwei Sätze gestrafft.\n---\n\n{alt}\n=== NEU ===\n{neu}'})
    put('/_set',{'p':W+'vorschlag/geruecht.md','t':f'---\nart: vorschlag\nname: Gerücht\nziel: {W}lore/geruecht.md\nauftrag: Drei Gerüchte\n---\n\n=== NEU ===\n---\nart: lore\nname: Das Licht im Nebel\nunterart: Legende\n---\n\n## Auf einen Blick\n\nEs ruft Namen.\n'})
    # inzwischen ändert Daniel selbst die Akte
    put('/_set',{'p':O,'t':alt.replace('Niemand fragte, woher.','Alle wissen, woher.')}); await k.evaluate("import('./js/abgleich.js').then(m=>m.abgleichen())"); ok(await bis(k,"document.querySelectorAll('.vorschlag').length===2"),'zwei Vorschläge'); V=k.locator('.vorschlag',has_text='Olga'); t=await V.inner_text(); ok('Das hast du inzwischen selbst geändert' in t and '2 von 3 übernehmen' in t,'eigene Änderung erkannt, nicht vorausgewählt'); ok(await V.locator('del').all_inner_texts()!=[] and 'kurze Sätze' in ' '.join(await V.locator('ins').all_inner_texts()),'alt und neu Wort für Wort'); await k.screenshot(path=B+'claude.png')
    await V.locator('[data-k$="zeile:Stimme"]').click(); ok(await bis(k,"document.querySelector('.auftraege').innerText.includes('1 von 3 übernehmen')"),'einzeln abwählbar'); await V.locator('.haupt').last.click(); ok(await repo_bis(lambda r:'Riecht nach Teer.\n' in r[O] and 'Stimme: rau\n' in r[O] and 'Alle wissen, woher.' in r[O] and 'auftrag:' not in r[O] and 'papierkorb' in r[W+'vorschlag/olga.md']),'nur das Gewählte übernommen, Auftrag erledigt')
    await k.click('#rueck'); ok(await repo_bis(lambda r:'und lügt gern' in r[O] and 'auftrag: Kürzen' in r[O]),'und mit Rückgängig zurück')
    await k.locator('.vorschlag',has_text='Das Licht im Nebel').locator('.haupt').click(); ok(await repo_bis(lambda r:'Es ruft Namen.' in r.get(W+'lore/geruecht.md','')),'neuer Eintrag angelegt')
    # ---- Kampf aus dem Jetzt ----
    await k.goto(U+'spieltisch.html'); await k.wait_for_selector('.stapel'); await k.click('.stapel',position={'x':30,'y':12}); await k.wait_for_selector('[data-k=austeilen]'); ok('ausgeteilt' in await k.inner_text('#matte .karte[data-art=handout] header'),'Handout auf dem Tisch zeigt, ob es ausgeteilt ist'); await k.click('#kastenknopf'); f=k.frame_locator('#seitenkasten iframe'); await f.locator('[data-k=kampfausjetzt]').click(); ok(await bis(k,"document.querySelector('#matte .karte[data-art=encounter]')?.innerText.includes('Olga')"),'Kampf aus den Personen auf dem Tisch')
    # ---- iPad ----
    c2,i=await geraet(744,1133,has_touch=True)
    for h in ('druck','claude'):
      await zu('#sammlung/'+h,i); await i.wait_for_timeout(500); ok(await i.evaluate("document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#mitte').scrollWidth<=document.querySelector('#mitte').clientWidth"),f'{h} hochkant ohne Querscroll'); await i.screenshot(path=B+f'ipad_{h}.png')
    ok(not err,f'keine Programmfehler {err[:3]}'); await b.close()
  print(f'{n} Fehler'); raise SystemExit(n>0)
asyncio.run(main())
