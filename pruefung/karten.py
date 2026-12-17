# Entwürfe für Karten und Handouts, Baukasten. Alle Inhalte sind erfunden.
import asyncio,json,urllib.request,time,re
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/k_'; n=0; W='hafenwelt/'; R='regelwerk/gegenstand/'
def put(w,d): urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8902'+w,json.dumps(d).encode(),method='PUT'))
def repo(): return json.load(urllib.request.urlopen('http://127.0.0.1:8902/_r'))
def ok(b,t):
  global n; print('OK ' if b else 'FEHLER',t,flush=True); n+=not b
async def bis(pg,js,t=15):
  e=time.time()+t
  while time.time()<e:
    if await pg.evaluate(js): return True
    await asyncio.sleep(.05)
  return False
async def repo_bis(f,t=20):
  e=time.time()+t
  while time.time()<e:
    if f(repo()): return True
    await asyncio.sleep(.1)
  return False
SATZ='Bei einem Erfolg ziehst du das Ziel bis in unmittelbare Distanz heran. '
D={W+'person/olga.md':'---\nart: person\nname: Olga Brenn (Spionin)\nspielername: Olga Brenn\n---\n\n## Geheimnisse\n\n- Sie hat das Feuer gelegt.\n\n## Für Spieler\n\nDie Lotsin des Hafens. Sie kennt jede Sandbank.\n',
W+'ort/krug.md':'---\nart: ort\nname: Zum schiefen Krug\n---\n\n## Für Spieler\n\nWarmes Licht, nasser Hund, kalter Rauch.\n',
W+'handout/brief.md':'---\nart: handout\nname: Brief vom Leuchtturm\nunterart: Brief\n---\n\n## Für Spieler\n\n'+'\n\n'.join(f'Liebe Olga, dies ist Absatz {i}. Das Licht ist seit drei Nächten aus, und ich höre etwas auf der Treppe, das nicht atmet.' for i in range(14))+'\n',
W+'handout/plakat.md':'---\nart: handout\nname: Gesucht!\nunterart: Plakat\n---\n\n## Für Spieler\n\nWer den Wärter gesehen hat, melde sich im Hafenamt.\n\n**100 Taler**\n',
R+'haken.md':'---\nart: gegenstand\nname: Enterhaken\nkategorie: Primärwaffe\nrang: 1\nattribut: Stärke\ndistanz: kurz\nschaden: W8+1 phy\nfuehrung: einhändig\nmerkmal: Zug\n---\n\n## Merkmal\n\n'+SATZ+'\n\n## Beschreibung\n\nRostig, schwer, und er riecht nach altem Fisch.\n\n## Notiz\n\nVERFLUCHT\n',
R+'oel.md':'---\nart: gegenstand\nname: Lampenöl\nkategorie: Verbrauchsgut\n---\n\n## Beschreibung\n\nBrennt zwei Stunden lang.\n',
R+'roman.md':'---\nart: gegenstand\nname: Endloses Logbuch\nkategorie: Gegenstand\n---\n\n## Beschreibung\n\n'+'Noch ein Tag auf See, noch ein Eintrag, noch ein Strich. '*60+'\n',
W+'playmat/erste.md':'---\nart: playmat\nname: Erste Nacht\n---\n',
'bergwelt/ort/tal.md':'---\nart: ort\nname: Das Tal\n---\n'}
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); t.on('requestfailed',lambda r:err.append(r.url) if 'schrift' in r.url else None); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); await t.goto(U+'kasten.html'); await t.wait_for_selector('#stand[data-art=gut]'); await t.wait_for_timeout(300); return c,t
    c,k=await geraet(1500,1000)
    dazu=lambda name: k.fill('[data-k=drucksuche]',name)
    async def nimm(name): await dazu(name); await k.click('.druckwahl .chips button[data-art]:has-text("'+name+'")')
    seiten=lambda z: bis(k,f"document.querySelector('[data-k=pdf]')?.textContent.includes('({z} Seite')")
    hinweis=lambda: k.evaluate("[...document.querySelectorAll('.druckseiten .hinweis')].map(x=>x.textContent).join(' | ')")
    await k.evaluate("location.hash='#sammlung/druck'"); await k.wait_for_selector('.druckansicht')
    for x in ('Enterhaken','Lampenöl','Olga','Zum schiefen Krug'): await nimm(x)
    ok(await seiten(1),'vier Karten auf einem Bogen')
    ok(await k.evaluate("document.querySelector('[data-k=\"druck:stil:nachtpapier\"]').getAttribute('aria-pressed')")=='true','Nachtpapier Plus ist der Anfang')
    ok(await k.evaluate("[...document.querySelectorAll('.druckliste li')].every(l=>{const a=l.querySelector('.bezug span').getBoundingClientRect(),b=l.querySelector('.stueckstil').getBoundingClientRect();return a.bottom<=b.top||a.right<=b.left})"),'Namen in der Liste sind ganz zu lesen')
    bild=lambda: k.evaluate("document.querySelector('.druckseiten canvas').toDataURL().length")
    gesehen={await bild()}
    for s in ('buehne','nachtbild','schlicht'):
      await k.click(f'[data-k="druck:stil:{s}"]'); await k.wait_for_timeout(700); gesehen.add(await bild()); await k.screenshot(path=B+s+'.png')
    ok(len(gesehen)==4,'jeder Entwurf sieht anders aus')
    await k.click('[data-k="druck:stil:arkana"]'); ok(await seiten(2),'Arkana bringt die Textseite von selbst mit'); ok('Rückseite immer mit' in await hinweis(),'und sagt warum'); await k.screenshot(path=B+'arkana.png')
    await k.select_option(f'[data-k="ds:{R}oel.md"]','buehne'); await k.wait_for_timeout(500); ok(await seiten(2),'ein Stück darf abweichen')
    async with k.expect_download() as d: await k.click('[data-k=pdf]')
    f=await d.value; await f.save_as(B+'karten.pdf'); r=open(B+'karten.pdf','rb').read(); ok([tuple(map(int,z)) for z in re.findall(rb'/Width (\d+) /Height (\d+)',r)]==[(2480,3508)]*2,'PDF in 300 Punkten je Zoll')
    await nimm('Logbuch'); ok(await bis(k,"document.querySelector('.druckseiten')?.innerText.includes('Endloses Logbuch“ ist zu lang')"),'zu lang wird gesagt')
    ok(await k.evaluate("import('./js/kartenstil.js').then(m=>{const x=r=>({art:r.match(/art: (\\w+)/)[1],name:'?',roh:r,felder:{spielername:'Olga Brenn'}});const a=JSON.stringify([%s,%s].map(r=>m.stoffAus(x(r))));return a.includes('Sandbank')&&a.includes('Zug')&&!/Feuer|Spionin|VERFLUCHT/.test(a)})"%(json.dumps(D[W+'person/olga.md']),json.dumps(D[R+'haken.md']))),'nur Freigegebenes kommt auf die Karte')
    # ---- Farbe oder Schwarzweiß ----
    LICHT='''(()=>{const c=document.querySelector('.druckseiten canvas'),p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let bunt=0,hell=0;for(let i=0;i<p.length;i+=4){if(Math.max(p[i],p[i+1],p[i+2])-Math.min(p[i],p[i+1],p[i+2])>12)bunt++;hell+=p[i+1]}return [bunt,hell/(p.length/4)]})()'''
    async def stimmt(f):
      e=time.time()+15
      while time.time()<e:
        w=await k.evaluate("document.querySelector('.druckseiten canvas')?"+LICHT+":null")
        if w and f(w): return True
        await asyncio.sleep(.1)
      return False
    await k.click('[data-k="druck:stil:nachtbild"]'); await k.select_option(f'[data-k="ds:{R}oel.md"]',''); ok(await stimmt(lambda w:w[0]>5000),'Nachtbild in Farbe'); dunkel=(await k.evaluate(LICHT))[1]
    await k.click('[data-k="druck:farbe:aus"]'); ok(await stimmt(lambda w:w[0]==0 and w[1]>dunkel+20),'Schwarzweiß: keine Farbe, weißes Papier'); await k.screenshot(path=B+'sw.png')
    await k.click('[data-k="vorlage:kartei"]'); ok(await k.get_attribute('[data-k="druck:farbe:aus"]','aria-pressed')=='true' and await stimmt(lambda w:w[0]==0),'Karteikarten beginnen schwarzweiß')
    await k.click('[data-k="druck:farbe:an"]'); ok(await stimmt(lambda w:w[0]>2000),'und gehen auch farbig'); await k.screenshot(path=B+'kartei.png')
    await k.click('[data-k="vorlage:bogen"]'); ok(await k.get_attribute('[data-k="druck:farbe:aus"]','aria-pressed')=='true','jede Vorlage merkt sich ihre Wahl'); await k.click('[data-k="druck:farbe:an"]')
    # ---- Handout ----
    await k.evaluate(f"location.hash='#akte/{W}handout/brief.md'"); await k.click('[data-k=drucken]'); ok(await bis(k,"document.querySelectorAll('.druckseiten figure').length>=2"),'langer Brief läuft auf die nächste Seite'); await k.screenshot(path=B+'brief.png')
    # ---- Baukasten ----
    await k.click('[data-k=gestalten]'); fertig=lambda: bis(k,"!!document.querySelector('.ksschau')?.dataset.fertig&&document.querySelector('.ksurteil').innerText.includes('Kontrast')")
    ok(await fertig(),'Baukasten offen, Vorschau steht'); ok(await k.locator('[data-k="ks:blatt:'+W+'handout/brief.md"]').count()==1,'der eigene Brief ist als Vorschau wählbar')
    for q in ('ks:start:buehne','ks:aufbau:werte','ks:rahmen:ecken','ks:ruecken:schild','ks:extra:stempel'): await k.click(f'[data-k="{q}"]')
    await k.select_option('[data-k="ks:schrift:titel"]','grenze'); await k.evaluate("()=>{const f=document.querySelector('[data-k=\"ks:farbe:akzent\"]');f.focus();f.value='#7a1f3d';f.dispatchEvent(new Event('input',{bubbles:true}));f.dispatchEvent(new Event('change',{bubbles:true}))}")
    await k.click('[data-k="ks:rueck"]'); ok(await k.input_value('[data-k="ks:farbe:akzent"]')=='#0c6468' and await k.input_value('[data-k="ks:schrift:titel"]')=='grenze','ein Schritt zurück nimmt nur die Farbe'); await k.wait_for_timeout(400); await k.screenshot(path=B+'baukasten.png')
    await k.click('[data-k="ks:speichern"]'); ok('Gib dem Entwurf einen Namen' in await k.inner_text('.ksregler'),'ohne Namen wird nachgefragt')
    await k.fill('#ksname','Hafenkarte'); await k.click('[data-k="ks:speichern"]'); P=lambda r: next((x for x in r if x.startswith(W+'kartenstil/hafenkarte-')),None)
    ok(await repo_bis(lambda r:P(r) and 'aufbau: werte' in r[P(r)] and 'basis: buehne' in r[P(r)] and 'titel: grenze' in r[P(r)]),'gespeichert, als Datei im Repo'); S=P(repo())
    await k.click('[data-k="ks:aufbau:notiz"]'); await k.click('[data-k="ks:speichern"]'); ok(await repo_bis(lambda r:'aufbau: notiz' in r[S] and sum('/kartenstil/' in x for x in r)==1),'nochmal speichern ändert denselben')
    await k.click('[data-k="ks:zurueck"]'); ok(await bis(k,f"document.querySelector('[data-k=\"druck:stil:{S}\"]')?.getAttribute('aria-pressed')==='true'"),'danach ist er beim Drucken gewählt')
    ok(await k.evaluate("!document.querySelector('#links, #welt').innerText.includes('Hafenkarte')"),'steht in keiner Sammlung')
    # alles darf kombiniert werden
    await k.click('[data-k=gestalten]'); await fertig(); schlecht=[]
    for i in range(40):
      vor=await k.evaluate("document.querySelector('.ksschau').dataset.fertig"); await k.click('[data-k="ks:mischen"]')
      if not await bis(k,f"document.querySelector('.ksschau').dataset.fertig!=='{vor}'"): schlecht.append('steht')
      t=await k.inner_text('.ksurteil')
      if 'passt nicht ganz' in t or 'nicht geklappt' in t: schlecht.append(t)
    ok(not schlecht,f'40 zufällige Entwürfe, alle setzbar {schlecht[:2]}')
    # andere Welt, dann löschen und zurückholen
    await k.select_option('#weltwahl','bergwelt'); await k.evaluate("location.hash='#sammlung/druck'"); await k.wait_for_timeout(500)
    if await k.locator('[data-k="ks:zurueck"]').count(): await k.click('[data-k="ks:zurueck"]')
    ok(await bis(k,f"!!document.querySelector('[data-k=\"druck:stil:{S}\"]')"),'gilt auch in der anderen Welt')
    await k.click(f'[data-k="druck:stil:{S}"]'); await k.click('[data-k=gestalten]'); await k.click(f'[data-k="ks:start:{S}"]'); await k.click('[data-k="ks:weg"]'); ok(await repo_bis(lambda r:'papierkorb:' in r[S]),'gelöscht heißt Papierkorb'); await k.click('#rueck'); ok(await repo_bis(lambda r:'papierkorb:' not in r[S]),'Rückgängig holt ihn zurück')
    # ---- iPad, hochkant ----
    c2,i=await geraet(744,1133,has_touch=True); await i.evaluate("location.hash='#sammlung/druck'"); await i.wait_for_selector('[data-k=gestalten]'); await i.tap('[data-k=gestalten]'); ok(await bis(i,"!!document.querySelector('.ksschau')?.dataset.fertig"),'Baukasten am iPad'); ok(await i.evaluate("document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#mitte').scrollWidth<=document.querySelector('#mitte').clientWidth"),'ohne Querscroll'); await i.screenshot(path=B+'ipad.png')
    # ---- offline ----
    await c.set_offline(True); ok(await k.evaluate("caches.open('brewbox-programm').then(async l=>(await Promise.all(['schrift/federo.woff2','js/kartenstil.js','js/kartenwerkstatt.js'].map(x=>l.match(x)))).every(Boolean))"),'Schriften und Baukasten liegen auch ohne Netz bereit')
    ok(not err,f'keine Programmfehler {err[:3]}'); await b.close()
  print(f'{n} Fehler'); raise SystemExit(n>0)
asyncio.run(main())
