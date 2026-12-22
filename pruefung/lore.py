# Lange Texte, eigene Abschnitte, Leitfragen, Lore und die Zeitleiste der Vergangenheit. Alle Inhalte sind erfunden.
import asyncio,json,urllib.request,time
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/l_'; n=0; W='hafenwelt/'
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
H=W+'ort/hafen.md'
def g(n,von,bis='',gr='',z='',mehr='',t=''): return f'---\nart: geschichte\nname: {n}\nvon: {von}\n'+(f'bis: {bis}\n' if bis else '')+(f'gruppe: {gr}\n' if gr else '')+(f'zeichen: {z}\n' if z else '')+mehr+f'---\n\n## Auf einen Blick\n\n{t or "Es geschah so."}\n'
D={'ort/hafen.md':'---\nart: ort\nname: Der Hafen\nalias: Hafen\n---\n\n## Auf einen Blick\n\nNebel und Möwen.\n\n## Ausführlich\n\n### Beschreibung\n\nDer Hafen liegt in einer Bucht, die nach Norden offen ist. Wer ankommt, riecht zuerst den Teer, dann den Fisch, dann gar nichts mehr.\n\nAbends stellen die Leute Lampen in die Fenster, weil seit der Großen Flut niemand mehr dem Leuchtturm traut.\n\n### Der Brunnen\n\nEr führt Salzwasser, obwohl er auf dem Hügel steht.\n',
'person/olga.md':f'---\nart: person\nname: Olga Brenn\nalias: Olga\nort: {H}\nrolle: Lotsin\n---\n\nStimme: rau\n\n## Auf einen Blick\n\nRiecht nach Teer.\n',
'lore/nebel.md':f'---\nart: lore\nname: Der Nebel hört zu\nunterart: Glaube und Mythos\nverbindung1: betrifft | {H}\n---\n\n## Auf einen Blick\n\nDie Lotsen glauben, dass der Nebel jedes Versprechen merkt.\n\n## Was man erzählt\n\nWer im Nebel lügt, kommt nicht heim.\n\n## Was stimmt\n\nEs ist eine alte Frau.\n\n## Geheimnisse\n\n- Der Nebel kommt nur, wenn jemand etwas geschworen hat.\n- **Enthüllt:** Olga spricht nie bei Nebel.\n',
'geschichte/a.md':g('Zeit der Könige',-400,-120,mehr='zeitalter: ja\n'),'geschichte/b.md':g('Die stillen Jahre',-120,mehr='zeitalter: ja\n'),
'geschichte/c.md':g('Gründung des Hafens',-388,'','','Gründung',f'verbindung1: betrifft | {H}\n'),'geschichte/d.md':g('Krieg der zwei Küsten',-210,-190,'Kriege','Krieg','',' '),'geschichte/e.md':g('Die Große Flut',-120,'','','Untergang',f'ungefaehr: ja\nverbindung1: betrifft | {H} | nahm die halbe Stadt\n','Das Wasser kam in einer Nacht und blieb drei Wochen.'),
'geschichte/f.md':g('Salzkrieg',-60,-55,'Kriege','Krieg'),'geschichte/h.md':g('Olgas Geburt','-38/2/3','','Familie Brenn','Herrschaft',f'verbindung1: betrifft | {W}person/olga.md\n'),'geschichte/i.md':g('Vater ertrinkt','-20/1','','Familie Brenn','Tod'),'geschichte/j.md':'---\nart: geschichte\nname: Das Licht im Meer\n---\n',
'zeit/kalender.md':'---\nart: zeit\nname: Kalender\ntag: 3\nstufe: 1\ntageszeiten: Früh | Tag | Spät\nwoche: Raben | Wolf | Markt\nmonate: Nebel = 30 | Frost = 25\nerster: 8 | 1 | 735\n---\n',
'hand/abend.md':f'---\nart: hand\nname: Abend\n---\n\n## Spalte 1\n- {H}\n- {W}lore/nebel.md\n','playmat/erste.md':f'---\nart: playmat\nname: Erste Nacht\n---\n\n- {W}hand/abend.md\n'}
for i in range(1,6): D[f'ereignis/e{i}.md']=f'---\nart: ereignis\nname: Vorfall {i}\ntag: {i}\nstufe: 1\n'+('stand: passiert\n' if i<3 else '')+'---\n'
G=lambda x: W+'geschichte/'+x+'.md'
neu=lambda r,name: next((v for p,v in r.items() if p.startswith(W+'geschichte/') and f'name: {name}\n' in v),'')
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':W+p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); await t.goto(U+'kasten.html'); await t.wait_for_selector('#stand[data-art=gut]'); await t.wait_for_timeout(300); return c,t
    c,k=await geraet(1500,1000)
    zu=lambda h,g=k: g.evaluate(f"location.hash='{h}'")
    # ---- Lange Texte ----
    await zu('#akte/'+H); await k.wait_for_selector('.lang'); t=await k.inner_text('.lang'); ok('Beschreibung' in t and 'Der Brunnen' in t and '+ Geschichte' in t and 'nur einen' not in t,'Ortsakte mit langen Texten')
    await k.click('[data-k="plus:teil:Ausführlich/Geschichte"]'); await k.wait_for_selector('.schreiben:focus'); ok(await k.locator('.leithilfe li').count()>=3,'Leitfragen stehen beim Schreiben daneben')
    await k.keyboard.type('Gebaut aus Wrackholz.'); await k.click('.leithilfe summary'); ok(await bis(k,"!document.querySelector('.leithilfe').open") and await k.evaluate("document.activeElement.className.includes('schreiben')"),'zuklappen schließt das Feld nicht'); await k.keyboard.press('Enter'); await k.keyboard.type('Wer: steht hier mitten im Satz.'); await k.click('.leithilfe summary'); await k.click('.fertig')
    x=D['ort/hafen.md'].replace('### Der Brunnen','### Geschichte\n\nGebaut aus Wrackholz.\n\nWer: steht hier mitten im Satz.\n\n### Der Brunnen'); ok(await repo_bis(lambda r:r[H]==x),'nur dieses Feld ist neu, an seinem Platz, „Wer:“ im Text bleibt Text')
    await k.click('[data-k=abschnittneu]'); await k.wait_for_selector('.titelfeld input:focus'); await k.keyboard.type('Die # Glocke'); await k.keyboard.press('Enter'); await k.wait_for_selector('.schreiben:focus'); await k.keyboard.type('Läutet von allein.'); await k.click('.fertig'); ok(await repo_bis(lambda r:r[H].rstrip().endswith('### Die Glocke\n\nLäutet von allein.')),'eigener Abschnitt, gleich zum Schreiben offen')
    await k.click('.abschnittname:has-text("Die Glocke")'); await k.wait_for_selector('.titelfeld input:focus'); await k.keyboard.type('Die stumme Glocke'); await k.keyboard.press('Enter'); ok(await repo_bis(lambda r:'### Die stumme Glocke\n\nLäutet' in r[H] and '### Die Glocke' not in r[H]),'Titel geändert'); await k.click('#rueck'); ok(await repo_bis(lambda r:'### Die Glocke\n' in r[H]),'und zurückgenommen')
    await k.click('[data-k=abschnittneu]'); await k.keyboard.press('Escape'); ok(await bis(k,"!document.querySelector('.titelfeld')"),'abgebrochen legt nichts an')
    await k.click('[data-k=leitfragen]'); await k.wait_for_selector('.leitfenster'); await k.screenshot(path=B+'leitfragen.png'); await k.click('[data-k="lf:teil:Ausführlich/Gerüchte"]'); ok(await bis(k,"document.activeElement.getAttribute('aria-label')==='Gerüchte'"),'Leitfragen führen ins Feld'); await k.keyboard.press('Escape'); ok(await repo_bis(lambda r:'### Gerüchte' not in r[H],1),'leer bleibt leer'); await k.screenshot(path=B+'ort.png')
    await zu('#akte/'+W+'person/olga.md'); await bis(k,"document.querySelector('#name')?.value==='Olga Brenn'"); t=await k.inner_text('.lang'); ok(all(x in t for x in ('+ Aussehen','+ Wesen','+ Vorgeschichte')),'Person: Aussehen, Wesen, Vorgeschichte'); ok('Olgas Geburt' in await k.inner_text('[data-gruppe=Vergangenes]') and '3. Frost 697' in await k.inner_text('[data-gruppe=Vergangenes]'),'was die Vergangenheit mit ihr zu tun hat')
    # ---- Lore ----
    await k.click('.sammlung:has-text("Lore")'); await k.wait_for_selector('.leitfaden'); await k.click('.leitfaden summary'); ok(await bis(k,"document.querySelectorAll('.leitteile section').length===7"),'Leitfaden'); await k.screenshot(path=B+'leitfaden.png'); await k.click('[data-k="lorenneu:Brauch und Fest"]'); await k.wait_for_selector('#name:focus'); await k.keyboard.type('Lampenfest'); await k.keyboard.press('Enter'); ok(await repo_bis(lambda r:any('art: lore' in v and 'name: Lampenfest' in v and 'unterart: Brauch und Fest' in v for v in r.values())),'Lore angelegt, Sorte steht schon')
    await k.click('[data-k="plus:teil:Ausführlich/Text"]'); await k.wait_for_selector('.schreiben:focus'); ok('wann und von wem' in await k.inner_text('.leithilfe'),'Fragen passen zur Sorte'); await k.keyboard.type('Jedes Haus eine Lampe.'); await k.click('.fertig')
    await k.click('.plus:has-text("Verbinden")'); await k.keyboard.type('Olga'); await k.click('.vorschlaege .bezug:has-text("Olga Brenn")'); ok(await k.locator('.festbezug').count()==0,'Lore wird nur verknüpft'); await k.click('#verbinden .haupt'); ok(await repo_bis(lambda r:any('name: Lampenfest' in v and 'verbindung1: betrifft | hafenwelt/person/olga.md' in v for v in r.values())),'mit einer Person verknüpft')
    await zu('#akte/'+W+'person/olga.md'); await bis(k,"document.querySelector('#name')?.value==='Olga Brenn'"); ok(await bis(k,"document.querySelector('#zusammen').textContent.includes('Lampenfest')"),'steht auch in ihrer Akte'); await k.click('.plus:has-text("Verbinden")'); await k.keyboard.type('Das Lotsengebet'); await k.click('#verbinden .chips button:has-text("Lore")'); await k.click('#verbinden .haupt'); ok(await repo_bis(lambda r:any('name: Das Lotsengebet' in v and 'betrifft | hafenwelt/person/olga.md' in v for v in r.values()) and 'verbindung' not in r[W+'person/olga.md']),'Lore aus der Personenakte angelegt, die Verbindung steht bei der Lore')
    # ---- Zeitleiste ----
    await k.click('[data-k=geschichte]'); await k.wait_for_selector('.zlding'); await k.wait_for_timeout(200); ok(await k.locator('.zlalter').count()==2 and await k.evaluate("new Set([...document.querySelectorAll('.zlalter')].map(x=>x.style.top)).size===1"),'Zeitalter grenzen aneinander'); ok('5 Ereignisse' in await k.inner_text('.zeitleiste'),'eure Geschichte, eng Liegendes gebündelt'); ok('Das Licht im Meer' in await k.inner_text('.geschichte'),'ohne Zeitpunkt geht nichts verloren')
    eng="(()=>{const r=[...document.querySelectorAll('.zlding')].map(x=>x.getBoundingClientRect());return r.every((a,i)=>r.every((b,j)=>i>=j||a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1))})()"; ok(await k.evaluate(eng),'nichts überdeckt sich'); await k.screenshot(path=B+'zeit.png')
    r0=await k.locator('.zeitleiste').bounding_box(); await k.mouse.move(r0['x']+500,r0['y']+300)
    a0=await k.inner_text('.zlachse')
    for _ in range(24): await k.mouse.wheel(0,-400)
    ok(await bis(k,"/Nebel|Frost/.test(document.querySelector('.zlachse').textContent)"),'Mausrad zoomt bis zu Monaten und Tagen'); await k.click('[data-k=zlheute]'); 
    for _ in range(8): await k.click('[data-k=zlnah]')
    ok(await bis(k,"[...document.querySelectorAll('.zlname')].some(x=>x.textContent==='Vorfall 3')") and await k.evaluate("/\\d\\./.test(document.querySelector('.zlachse').textContent)"),'ganz nah stehen die Tage einzeln'); ok(await k.evaluate(eng),'auch dort überdeckt sich nichts'); await k.screenshot(path=B+'tage.png'); await k.click('[data-k=zlalles]'); ok(await bis(k,"document.querySelectorAll('.zlalter span').length===2"),'Alles')
    await k.click('[data-k=zlnah]'); await k.click('[data-k=zlnah]'); a0=await k.inner_text('.zlachse'); await k.mouse.move(r0['x']+500,r0['y']+500); await k.mouse.down(); await k.mouse.move(r0['x']+300,r0['y']+500,steps=5); await k.mouse.up(); ok(await k.inner_text('.zlachse')!=a0,'Ziehen verschiebt'); await k.click('[data-k=zlalles]')
    # Fester Anfang und festes Ende: weder Schieben noch Zoomen führt darüber hinaus
    rand="document.querySelector('.zlrand')"; lage="(()=>{const r=document.querySelector('.zeitleiste').getBoundingClientRect();return [...document.querySelectorAll('.zlalter')].map(x=>Math.round(x.getBoundingClientRect().left-r.left))[0]})()"
    vor=await k.evaluate(lage); mitte=lambda: k.mouse.move(r0['x']+600,r0['y']+420); await mitte()
    for _ in range(12): await k.mouse.wheel(0,600)
    await k.wait_for_timeout(100); ok(await k.evaluate(lage)==vor and abs(await k.evaluate(rand+'.offsetWidth')-vor)<3,f'weiter weg als „Alles“ geht nicht {vor}')
    for _ in range(3): await k.click('[data-k=zlnah]')
    await mitte()
    for _ in range(40): await k.mouse.wheel(-900,0)
    await k.wait_for_timeout(100); ok(abs(await k.evaluate(lage)-vor)<3,'links ist am Beginn Schluss')
    for _ in range(60): await k.mouse.wheel(900,0)
    await k.wait_for_timeout(100); ok(await k.evaluate("(()=>{const j=document.querySelector('.zljetzt');return !j.hidden&&j.offsetLeft>400})()"),'rechts ist bei heute Schluss')
    await k.fill('[data-k=zlanfang]','100'); await k.keyboard.press('Enter'); ok(await repo_bis(lambda r:'anfang: -635' in r[W+'zeit/kalender.md']) and await bis(k,"document.querySelector('.zlalter').offsetLeft>150"),'früherer Beginn festgelegt')
    await k.fill('[data-k=zlanfang]',''); await k.keyboard.press('Enter'); ok(await repo_bis(lambda r:'anfang' not in r[W+'zeit/kalender.md']) and await bis(k,lage+'==='+str(vor)),'leer: wieder beim frühesten Eintrag')
    # Auswählen und verschieben
    await k.click('[data-pfad$="/e.md"]'); t=await k.inner_text('.zlseite'); ok('um Jahr 615' in t and 'vor 120 Jahren' in t and 'drei Wochen' in t and 'Hafen' in t,'Einzelheiten daneben'); await k.screenshot(path=B+'auswahl.png')
    q=await k.locator('.zlding.gewaehlt').bounding_box(); await k.mouse.move(q['x']+14,q['y']+14); await k.mouse.down(); await k.mouse.move(q['x']-30,q['y']+14,steps=6); await k.mouse.up(); ok(await repo_bis(lambda r:'von: -120' not in r[G('e')] and 'nahm die halbe Stadt' in r[G('e')]) and int(repo()[G('e')].split('von: ')[1].split()[0])<-125,'Ausgewähltes lässt sich verschieben'); await k.click('#rueck'); ok(await repo_bis(lambda r:r[G('e')]==D['geschichte/e.md']),'Rückgängig'); ok('um Jahr 615' in await k.inner_text('.zlseite') or await bis(k,"document.querySelector('.zlseite').textContent.includes('um Jahr 615')"),'Anzeige folgt'); await k.click('[data-k=zlzu]'); ok(await bis(k,"document.querySelector('.zlseite').hidden"),'Seite zu')
    # Auf die Leiste zeichnen: Dauer
    await k.click('[data-k=zlalles]'); await k.click('[data-k=zlsetzen]'); await k.mouse.move(r0['x']+300,r0['y']+450); await k.mouse.down(); await k.mouse.move(r0['x']+420,r0['y']+450,steps=6); ok('bis' in await k.inner_text('.zlgeist'),'Zeichnen zeigt die Jahre'); await k.mouse.up(); await k.wait_for_selector('[data-k="zf:name"]:focus'); w=await k.input_value('[data-k="zf:wann"]'); e=await k.input_value('[data-k="zf:bis"]'); ok(w.isdigit() and e.isdigit() and int(e)>int(w),f'Dauer übernommen: {w} bis {e}'); await k.keyboard.type('Die Pestjahre'); await k.click('.zlseite .chips button:has-text("Kriege")'); await k.click('[data-k="zw:Tod"]'); await k.screenshot(path=B+'formular.png'); await k.click('[data-k=zfertig]')
    ok(await repo_bis(lambda r:all(x in neu(r,'Die Pestjahre') for x in (f'von: {int(w)-735}\n',f'bis: {int(e)-735}\n','gruppe: Kriege','zeichen: Tod'))),'eingetragen, gespeichert als Abstand'); ok(await bis(k,"document.querySelector('.zlding.gewaehlt .zlname')?.textContent==='Die Pestjahre'"),'und gleich ausgewählt')
    # Eintippen in allen Schreibweisen
    async def trage(name,wann,bis_=''):
      await k.click('[data-k=zlneu]'); await k.fill('[data-k="zf:name"]',name); await k.fill('[data-k="zf:wann"]',wann); await k.fill('[data-k="zf:bis"]',bis_); await k.click('[data-k=zfertig]')
    for name,wann,soll in (('T1','vor 400 Jahren','von: -400\n'),('T2','um -1000','von: -1735\nungefaehr: ja'),('T3','frost 700','von: -35/2\n'),('T4','3. Frost 700','von: -35/2/3\n'),('T5','3.2.700','von: -35/2/3\n'),('T6','300 bis 320','von: -435\nbis: -415\n'),('T7','vor 3 Jahrhunderten','von: -300\n')):
      await trage(name,wann); ok(await repo_bis(lambda r:soll in neu(r,name)),f'„{wann}“ verstanden'+('' if soll in neu(repo(),name) else repr(neu(repo(),name))))
    await trage('T8','irgendwann'); ok('verstehe ich nicht' in await k.inner_text('.zlseite .bildmeldung') and not neu(repo(),'T8'),'Unklares wird gesagt, nicht geraten'); await k.fill('[data-k="zf:wann"]','500'); await k.fill('[data-k="zf:bis"]','400'); await k.click('[data-k=zfertig]'); ok('vor dem Anfang' in await k.inner_text('.zlseite .bildmeldung'),'Ende vor Anfang'); await k.fill('[data-k="zf:wann"]','40. Frost 700'); await k.click('[data-k=zfertig]'); ok('verstehe ich nicht' in await k.inner_text('.zlseite .bildmeldung'),'den 40. gibt es nicht')
    # Ein Abgleich reißt das Formular nicht weg
    await k.click('[data-k=zlalles]'); await k.fill('[data-k="zf:name"]','Halb getippt'); put('/_set',{'p':G('f'),'t':D['geschichte/f.md'].replace('Salzkrieg','Der Salzkrieg')}); await k.evaluate("import('./js/abgleich.js').then(m=>m.abgleichen())"); ok(await bis(k,"document.querySelector('.zeitleiste').textContent.includes('Der Salzkrieg')",15) and await k.input_value('[data-k="zf:name"]')=='Halb getippt','Abgleich lässt halb Getipptes stehen'); await k.click('[data-k=zfab]')
    # Jahr eurer Geschichte ändern: Abstände bleiben
    await k.fill('[data-k=zljahr]','1000'); await k.keyboard.press('Tab'); ok(await repo_bis(lambda r:'erster: 8 | 1 | 1000' in r[W+'zeit/kalender.md']) and repo()[G('c')]==D['geschichte/c.md'],'Anfangsjahr geändert, die Einträge bleiben gleich'); await k.click('[data-k=zlalles]')
    ok(await k.evaluate("(()=>{const z=document.querySelector('.zeitleiste');return z.querySelector('.haufen')&&z.scrollHeight<=z.clientHeight+2})()"),'viele Einträge: eng Liegendes ist gebündelt, nichts muss scrollen')
    for i in range(6):
      if await k.locator('.zlseite [data-k$="/c.md"]').count(): break
      await k.locator('.haufen').nth(i).click(); await k.wait_for_timeout(150)
    ok(await k.locator('.zlseite [data-k$="/c.md"]').count()==1,'ein Tipp auf das Bündel zeigt, was darin liegt')
    await k.click('.zlseite [data-k$="/c.md"]'); ok(await k.locator('[data-k=zlbuendel]').count()==1,'zurück zum Bündel'); ok(await bis(k,"/Jahr 612[^]*vor 388 Jahren/.test(document.querySelector('.zlseite').textContent)"),'Abstand stimmt weiter'); await k.click('#rueck'); await repo_bis(lambda r:'| 735' in r[W+'zeit/kalender.md'])
    # Gruppen, Liste, Akte, Kalender
    await k.click('[data-k="zg:Kriege"]'); ok(await bis(k,"!document.querySelector('.zeitleiste').textContent.includes('Pestjahre')"),'Gruppe ausgeblendet'); await k.click('[data-k="zg:Kriege"]'); await k.click('[data-k="zla:liste"]'); await k.wait_for_selector('.zlliste li'); t=await k.inner_text('.zlliste'); ok(t.index('Zeit der Könige')<t.index('Gründung des Hafens')<t.index('Die stillen Jahre')<t.index('Olgas Geburt')<t.index('heute')<t.index('Vorfall 5'),'Liste von früher nach heute'); await k.screenshot(path=B+'liste.png'); await k.reload(); await k.wait_for_selector('.zlliste li'); ok(True,'Neuladen bleibt in der Liste'); await k.click('[data-k="zla:balken"]')
    await zu('#akte/'+G('h')); await k.wait_for_selector('.zeitblock'); ok('3. Frost 697' in await k.inner_text('.zeitblock') and 'vor 38 Jahren' in await k.inner_text('.zeitblock'),'Akte zeigt, wann'); await k.click('[data-k=zbzeigen]'); ok(await bis(k,"document.querySelector('.zlding.gewaehlt .zlname')?.textContent==='Olgas Geburt'"),'von der Akte auf die Leiste'); await k.click('[data-k=zlkalender]'); ok(await bis(k,"document.querySelector('.monatskopf h2')?.textContent==='Frost, Jahr 697'") and 'Olgas Geburt' in await k.inner_text('.kalender'),'derselbe Tag im Kalender')
    await zu('#akte/'+H); await k.wait_for_selector('[data-k=gzneu]'); await k.click('[data-k=gzneu]'); await k.wait_for_selector('[data-k="zf:name"]'); ok('verknüpft mit Der Hafen' in await k.inner_text('.zlseite'),'Vergangenes aus der Ortsakte'); await k.fill('[data-k="zf:name"]','Der Brand'); await k.fill('[data-k="zf:wann"]','vor 12 Jahren'); await k.click('[data-k=zfertig]'); ok(await repo_bis(lambda r:'betrifft | '+H in neu(r,'Der Brand') and 'von: -12\n' in neu(r,'Der Brand')),'gleich verknüpft'); await k.click('#rueck'); ok(await repo_bis(lambda r:'papierkorb' in neu(r,'Der Brand')),'Rückgängig')
    # ---- Am Tisch ----
    s=await c.new_page(); await s.goto(U+'spieltisch.html'); await s.click('.oeffne:has-text("Abend")'); await s.wait_for_selector('#matte .karte[data-art=lore]'); t=await s.inner_text('#matte'); ok('Nebel und Möwen' in t and 'Bucht' not in t and 'Ausführlich' not in t,'Karte am Tisch bleibt kurz'); ok('Häppchen' in await s.inner_text('#matte .karte[data-art=lore]'),'Lore-Karte mit Häppchen'); await s.screenshot(path=B+'tisch.png')
    await s.click('#kastenknopf'); f=s.frame_locator('#seitenkasten iframe'); await f.locator('.lorejetzt').wait_for(); t=await f.locator('.lorejetzt').inner_text(); ok('geschworen' in t and 'spricht nie' not in t,'Kasten zeigt offene Häppchen zum Ort'); await f.locator('.lorejetzt .zustand').first.click(); ok(await repo_bis(lambda r:'- **Enthüllt:** Der Nebel kommt nur' in r[W+'lore/nebel.md']),'am Tisch enthüllt')
    # ---- Leere Welt und iPad ----
    put('/_set',{'p':'leerwelt/ort/moor.md','t':'---\nart: ort\nname: Moor\n---\n'}); c2,i=await geraet(744,1133,has_touch=True); await zu('#geschichte/',i); await i.wait_for_selector('.zlding'); await i.wait_for_timeout(300); await i.screenshot(path=B+'ipad.png'); await i.tap('[data-k=zlsetzen]'); q=await i.locator('.zeitleiste').bounding_box(); await i.touchscreen.tap(q['x']+200,q['y']+300); ok(await bis(i,"document.querySelector('[data-k=\"zf:wann\"]')?.value.length>0"),'iPad: antippen setzt einen Zeitpunkt'); await i.screenshot(path=B+'ipadform.png'); await i.tap('[data-k=zfab]')
    cd=await c2.new_cdp_session(i); A=lambda: i.evaluate("document.querySelector('.zlachse').textContent"); v=await A(); pt=lambda a,b_: [{'x':q['x']+a,'y':q['y']+300,'id':1},{'x':q['x']+b_,'y':q['y']+300,'id':2}]
    await cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':pt(250,350)})
    for d in range(1,9): await cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':pt(250-d*25,350+d*25)})
    await cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); ok(await A()!=v,'iPad: zwei Finger zoomen')
    for h in ('#geschichte/','#sammlung/lore','#akte/'+H):
      for g in (k,i): await zu(h,g); await g.wait_for_timeout(350); ok(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"),f'kein Querscroll {h}')
      ok((k_:=await i.evaluate("[...document.querySelectorAll('#mitte button')].filter(b=>b.offsetParent&&!b.closest('.zeitleiste')&&b.offsetHeight<36).map(b=>b.textContent+b.offsetHeight)"))==[],f'Finger {h} {k_}')
    await i.screenshot(path=B+'ipadort.png'); await i.select_option('#weltwahl','leerwelt'); await i.wait_for_timeout(300); await zu('#geschichte/',i); await i.wait_for_selector('.zlleer li'); await i.screenshot(path=B+'leer.png'); await i.tap('[data-k="zlstart:2"]'); ok(await i.input_value('[data-k="zf:bis"]')=='vor 60 Jahren','leere Welt: Leitfrage füllt das Formular vor'); await i.fill('[data-k="zf:name"]','Goldene Zeit'); await i.tap('[data-k=zfertig]'); ok(await repo_bis(lambda r:any('name: Goldene Zeit' in v and 'zeitalter: ja' in v and 'von: -300\nbis: -60' in v for v in r.values())) and await bis(i,"!!document.querySelector('.zlalter')"),'erstes Zeitalter')
    ok(not err,'keine Programmfehler '+str(err)); await b.close()
asyncio.run(main()); print('Fehler Lore:',n); raise SystemExit(n>0)
