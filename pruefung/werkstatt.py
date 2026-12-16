# Werkstatt: Baum, Akte mit Feldern, Zusammenhänge. Alle Inhalte sind erfunden.
import asyncio,json,urllib.request,time
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/w_'; n=0; W='hafenwelt/'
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
async def im_repo(pfad,f,t=15):
  e=time.time()+t
  while time.time()<e:
    if f(repo().get(W+pfad,'')): return True
    await asyncio.sleep(.1)
  print(repo().get(W+pfad)); return False
OLGA='---\nart: person\nname: Olga Brenn\nalias: Olga\nstatus: entwurf\nort: hafenwelt/ort/speicher.md\nrolle: Lotsin\nverbindung1: dienst | hafenwelt/person/till.md | bringt ihm Briefe\n---\n\nWill: *(Vorschlag)* Ruhe vor Till.\n\n## Auf einen Blick\n\nRiecht nach Teer.\n\nRedet wenig.\n\n## Geheimnisse\n\nSie kann nicht schwimmen.\n\n## Akte\n\n### Glaubt\n\nDer Nebel hört zu.\n\n### Eigene Überschrift\n\n- eins\n- zwei mit **fett**\n\n## Fremde Seite\n\nBleibt stehen.\n'
D={'ort/hafen.md':'---\nart: ort\nname: Der Hafen\nalias: Hafen\n---\n\n## Auf einen Blick\n\nNebel und Möwen.\n',
 'ort/speicher.md':'---\nart: ort\nname: Alter Speicher\nnummer: H2\nalias: Speicher\nort: hafenwelt/ort/hafen.md\nfraktion: hafenwelt/fraktion/gilde.md\n---\n\nWer: Olga\n',
 'fraktion/gilde.md':'---\nart: fraktion\nname: Gilde der Lotsen\n---\n','person/olga.md':OLGA,
 'person/till.md':'---\nart: person\nname: Till Harms\nfraktion: hafenwelt/fraktion/gilde.md\n---\n\n## Auf einen Blick\n\nKennt Olga gut.\n',
 'plot/flut.md':'---\nart: plot\nname: Die Flut\nort: hafenwelt/ort/hafen.md\nab: wartet\n---\n\n## Auslöser\n\nVollmond.\n',
 'notiz/lose.md':'---\nart: notiz\nname: Lose Idee\n---\n\nEin Leuchtfeuer.\n','hand/abend.md':'---\nart: hand\nname: Abend\n---\n\n## Spalte 1\n- hafenwelt/person/olga.md\n',
 'playmat/erste.md':'---\nart: playmat\nname: Erste Nacht\n---\n\n- hafenwelt/hand/abend.md\n'}
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':W+p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); await t.goto(U+'kasten.html'); await t.wait_for_selector('#stand[data-art=gut]'); await t.wait_for_timeout(300); await t.wait_for_selector('.uhrleiste'); await t.evaluate("location.hash='#akte/hafenwelt/ort/hafen.md'"); await t.wait_for_selector('#name'); return c,t
    c,k=await geraet(1422,900)
    name=lambda: k.input_value('#name')
    feld=lambda f: k.locator(f'[data-feld="{f}"]')
    ok(await name()=='Der Hafen','oberster Ort'); ok(await k.evaluate("[...document.querySelectorAll('.ortname')].map(x=>x.textContent)")==['Hafen','Speicher'],'Baum aus Orten')
    d=await k.inner_text('[data-gruppe=Darin]'); ok(all(x in d for x in ('Olga Brenn','Die Flut','Speicher')),'Ortsakte zeigt alles darunter')
    await k.click('.ortname:has-text("Speicher")'); await bis(k,"document.querySelector('#name').value==='Alter Speicher'"); r=await k.inner_text('#zusammen'); ok('Olga Brenn' in r and 'Gilde' in r and 'Vorlesetext' in r,'rechts: wer hier ist und was fehlt'); ok('Ort in Hafen · Gilde der Lotsen · H2' in await k.inner_text('.unterzeile'),'Unterzeile')
    await k.click('[data-feld="zeile:Wer"] .verweis'); await bis(k,"document.querySelector('#name').value==='Olga Brenn'"); ok('Erste Nacht, Abend' in await k.inner_text('#zusammen'),'Name im Text springt, „Liegt bereit für“ stimmt')
    m=await k.inner_text('#mitte'); ok(not any(z in m for z in ('**','##','- eins','*(')),'keine Zeichen sichtbar'); ok('Eigene Überschrift' in m and 'Bleibt stehen.' in m,'Unbekanntes aus der Datei bleibt sichtbar'); await k.screenshot(path=B+'akte.png')
    await k.click('.zurueck'); ok(await bis(k,"document.querySelector('#name').value==='Alter Speicher'"),'Zurück'); await k.go_forward(); await bis(k,"document.querySelector('#name').value==='Olga Brenn'")
    # ein Feld ändern, der Rest der Datei bleibt gleich
    await feld('seite:Auf einen Blick').locator('p').last.click(); await k.wait_for_selector('.schreiben:focus'); await k.keyboard.press('End'); await k.keyboard.type(' Lacht nie.'); await k.click('.fertig'); ok(await im_repo('person/olga.md',lambda t:t==OLGA.replace('Redet wenig.','Redet wenig. Lacht nie.')),'nur das eine Feld geändert')
    # Liste über den Knopf
    await feld('seite:Chronik').locator('.wert').click(); await k.keyboard.type('Erster Abend'); await k.click('.werkzeug button:has-text("Liste")'); await k.keyboard.press('Enter'); await k.keyboard.type('Zweiter Abend'); await k.click('.fertig'); ok(await im_repo('person/olga.md',lambda t:'## Chronik\n\n- Erster Abend\n- Zweiter Abend\n' in t),'Liste ohne Zeichen geschrieben'); ok(await k.locator('[data-feld="seite:Chronik"] li').count()==2,'und als Liste gezeigt')
    # Fehlt noch
    await k.click('.fehltliste button:has-text("Stimme")'); await k.wait_for_selector('.schreiben:focus'); await k.keyboard.type('rau'); await k.keyboard.press('Enter'); ok(await im_repo('person/olga.md',lambda t:'Stimme: rau\nWill:' in t),'„Fehlt noch“ öffnet das Feld'); ok('Stimme' not in await k.inner_text('.fehltliste'),'danach fehlt es nicht mehr')
    # Tippen, dann direkt auf einen Verweis
    await k.click('.fehltliste button:has-text("Geste")'); await k.wait_for_selector('.schreiben:focus'); await k.keyboard.type('nickt'); await k.click('[data-feld="zeile:Will"] .verweis'); ok(await bis(k,"document.querySelector('#name').value==='Till Harms'"),'Verweis wirkt beim ersten Klick'); ok(await im_repo('person/olga.md',lambda t:'Geste: nickt' in t),'und nichts ging verloren')
    ok('Dienst ← bringt ihm Briefe' in await k.inner_text('#zusammen'),'Verbindung steht auch in der anderen Akte')
    # Verbinden: neuer Ort, entsteht mit Till als Bewohner
    await k.click('.plus:has-text("Verbinden")'); await k.keyboard.type('Leuchtturm'); await k.click('#verbinden .chips button:has-text("Ort")'); await k.click('.festbezug:has-text("ist dort")'); ok(await bis(k,"document.querySelector('.baum').textContent.includes('Leuchtturm')"),'Ort aus der Personenakte angelegt'); await k.click('.ortname:has-text("Leuchtturm")'); await bis(k,"document.querySelector('#name').value==='Leuchtturm'"); ok('Till Harms' in await k.inner_text('#zusammen'),'mit Bewohner')
    await k.click('.plus:has-text("Verbinden")'); await k.keyboard.type('Flut'); await k.click('.vorschlaege .bezug:has-text("Die Flut")'); await k.fill('#verbinden input','wird überspült'); await k.click('#verbinden .chips button:has-text("Geheim")'); ok(await bis(k,"document.querySelector('#zusammen').textContent.includes('Geheim → wird überspült')"),'Verbindung mit Art und Worten')
    await k.click('#rueck'); ok(await bis(k,"!document.querySelector('#zusammen').textContent.includes('wird überspült')"),'Rückgängig'); 
    await k.fill('#suche','olga'); await k.wait_for_selector('.treffer'); ok(await k.locator('.treffer b').first.inner_text()=='Olga Brenn' and 'Im Text erwähnt' in await k.inner_text('#mitte'),'Suche: Namen zuerst'); await k.keyboard.press('Enter'); await bis(k,"document.querySelector('#name')?.value==='Olga Brenn'")
    await k.click('#zusammen button:has-text("Ändern")'); await k.click('[aria-label="Verbindung zu Till Harms lösen"]'); ok(await im_repo('person/olga.md',lambda t:'verbindung' not in t),'Verbindung gelöst'); 
    await k.click('.zustand'); ok(await im_repo('person/olga.md',lambda t:'- **Enthüllt:** Sie kann nicht schwimmen.' in t) and await k.inner_text('.zustand')=='enthüllt','Geheimnis enthüllt')
    # Einfügen: nur Text
    await k.click('.plus:has-text("Im Plan")'); await k.wait_for_selector('.schreiben:focus'); await k.evaluate("(()=>{const d=new DataTransfer();d.setData('text/html','<img src=x onerror=alert(1)><b>x</b>');d.setData('text/plain','## Kein Feld');document.activeElement.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))})()"); await k.click('.fertig'); ok(await im_repo('person/olga.md',lambda t:'### Im Plan\n\n**Kein Feld**' in t) and await k.locator('img').count()==0,'Einfügen bringt nur Text, eine Überschrift sprengt die Akte nicht')
    # dieselbe Stelle anderswo geändert, während das Feld offen ist
    await bis(k,"document.querySelector('#stand').dataset.art==='gut'",20); await k.wait_for_timeout(300)
    await feld('zeile:Stimme').locator('.stift').click(); await k.wait_for_selector('.schreiben:focus'); put('/_set',{'p':W+'person/olga.md','t':repo()[W+'person/olga.md'].replace('Stimme: rau','Stimme: hell')}); await k.evaluate("import('./js/abgleich.js').then(m=>m.abgleichen())"); await k.wait_for_timeout(600); await k.keyboard.type(' und heiser'); await k.wait_for_selector('#konflikt:visible',timeout=5000)
    ok('rau und heiser' in await k.inner_text('#hier') and 'hell' in await k.inner_text('#dort') and 'Stimme: hell' in repo()[W+'person/olga.md'],'zwei Fassungen, nichts still überschrieben'); await k.click('#nimm-dort'); ok(await bis(k,"document.querySelector('[data-feld=\"zeile:Stimme\"] .wert')?.textContent==='hell'"),'andere Fassung gewählt')
    # Stapel, Eingang, Sammlungen
    await k.select_option('#inhand',label='Neuer Stapel …'); await k.wait_for_selector('.stapelname input:focus'); await k.keyboard.type('Zweite Nacht'); await k.keyboard.press('Enter'); ok(await bis(k,"document.querySelector('#zusammen').textContent.includes('Erste Nacht, Zweite Nacht')"),'neuer Stapel mit dieser Karte')
    ok(await k.inner_text('#eingang')=='Eingang (1)','Eingang zählt lose Notizen'); await k.click('#eingang'); await k.click('.einname:has-text("Lose Idee")'); await k.click('.plus:has-text("Verbinden")'); await k.keyboard.type('Hafen'); await k.click('.vorschlaege .bezug:has-text("Der Hafen")'); await k.click('.festbezug >> nth=0'); ok(await bis(k,"document.querySelector('#eingang').textContent==='Eingang (0)'"),'zugeordnet: Eingang leer')
    await k.click('.sammlung:has-text("Personen")'); await k.click('.chips button:has-text("Gilde")'); ok(await bis(k,"document.querySelectorAll('.treffer').length===1"),'Sammlung gefiltert'); await k.reload(); await k.wait_for_selector('.treffer'); ok('Personen' in await k.inner_text('.listentitel'),'Neuladen bleibt am Ort')
    await k.click('#neu'); await k.click('#neuliste button:has-text("Fraktion")'); await k.wait_for_selector('#name:focus'); await k.keyboard.type('Schmuggler'); await k.keyboard.press('Enter'); ok(await bis(k,"document.activeElement===document.body") and await im_repo_name('Schmuggler'),'neue Fraktion')
    ok(await bis(k,"document.querySelector('#stand').dataset.art==='gut'",20),'abgeglichen')
    # Bilder
    import base64
    async def bild(w,h): return {'name':'foto.png','mimeType':'image/png','buffer':base64.b64decode(await k.evaluate("([w,h])=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#386';x.fillRect(0,0,w,h);x.fillStyle='#eda';x.beginPath();x.arc(w/2,h/2,h/3,0,7);x.fill();return c.toDataURL('image/png').split(',')[1]}",[w,h]))}
    bilder=lambda: [x for x in repo() if x.startswith(W+'bild/')]
    async def waehle(knopf,datei):
      async with k.expect_file_chooser() as f: await k.click(knopf)
      await (await f.value).set_files(datei)
    await k.click('.ortname:has-text("Speicher")'); await bis(k,"document.querySelector('#name')?.value==='Alter Speicher'")
    await waehle('.bildplatz',{'name':'kaputt.heic','mimeType':'image/heic','buffer':b'nix'}); ok(await bis(k,"document.querySelector('.bildmeldung')?.textContent.includes('nicht lesen')") and 'bild:' not in repo()[W+'ort/speicher.md'],'unlesbare Datei wird gemeldet')
    await waehle('.fehltliste button:has-text("Bild")',await bild(3000,1500)); ok(await bis(k,"document.querySelector('.bildknopf img')?.naturalWidth===2000"),'Bild verkleinert und gezeigt'); ok(await im_repo('ort/speicher.md',lambda t:'\nbild: hafenwelt/bild/alter-speicher-' in t) and len(bilder())==1,'Bild und Eintrag auf GitHub'); ok('Bild' not in await k.inner_text('.fehltliste'),'Bild fehlt nicht mehr'); await k.screenshot(path=B+'bild.png')
    await k.click('.bildknopf'); ok(await k.is_visible('dialog.grossbild'),'groß zeigen'); await k.keyboard.press('Escape'); ok(await bis(k,"!document.querySelector('dialog')"),'Escape schließt')
    await k.click('button:has-text("Entfernen")'); ok(await bis(k,"!!document.querySelector('.bildplatz')"),'Bild entfernt'); await k.click('#rueck'); ok(await bis(k,"document.querySelector('.bildknopf img')?.naturalWidth===2000"),'Rückgängig holt es zurück')
    await k.wait_for_timeout(300); await bis(k,"document.querySelector('#stand').dataset.art==='gut'",20); await c.set_offline(True); await k.click('.ortname:has-text("Hafen")'); await bis(k,"document.querySelector('#name')?.value==='Der Hafen'"); await k.evaluate("new Promise(ok=>{const c=document.createElement('canvas');c.width=c.height=40;c.toBlob(b=>{const d=new DataTransfer();d.items.add(new File([b],'x.png',{type:'image/png'}));document.querySelector('#mitte').dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true}));ok()})})"); ok(await bis(k,"document.querySelector('.bildknopf img')?.naturalWidth===40"),'ohne Netz hineingezogen'); ok('2 Änderungen warten' in await k.inner_text('#stand') or await bis(k,"document.querySelector('#stand').textContent.includes('2 Änderungen warten')"),'Bild zählt als wartende Änderung: '+await k.inner_text('#stand')); await c.set_offline(False); ok(await im_repo('ort/hafen.md',lambda t:'bild: ' in t) and len(bilder())==2,'später hochgeladen')
    ok(await bis(k,"document.querySelector('#stand').dataset.art==='gut'",20),'alles abgeglichen')
    c2,i=await geraet(744,1133,has_touch=True); ok(await bis(i,"document.querySelector('.bildknopf img')?.naturalWidth===40"),'Bild kommt auf dem iPad an'); await c2.set_offline(True); await i.reload(); ok(await bis(i,"document.querySelector('.bildknopf img')?.naturalWidth===40",10),'auch ohne Netz'); await c2.set_offline(False); await i.screenshot(path=B+'ipad.png'); ok(not await i.is_visible('#welt') and not await i.is_visible('#zusammen'),'iPad: die Seiten sind eingeklappt'); await i.tap('#linksknopf'); await i.tap('.ortname:has-text("Speicher")'); ok(await bis(i,"document.querySelector('#name').value==='Alter Speicher'") and not await i.is_visible('#welt'),'iPad: Schublade schließt nach der Wahl'); await i.tap('#rechtsknopf')
    ok(await i.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.offsetHeight<43).map(b=>b.textContent||b.className)")==[],'Tippflächen ab 44 px '+str(await i.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.offsetHeight<43).map(b=>b.textContent||b.className)")))
    for g in (k,i): ok(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"),'kein Querscroll')
    ok(not err,'keine Programmfehler '+str(err)); await b.close()
async def im_repo_name(x,t=15):
  e=time.time()+t
  while time.time()<e:
    if any(f'name: {x}\n' in v for v in repo().values()): return True
    await asyncio.sleep(.1)
  return False
asyncio.run(main()); print('Fehler Werkstatt:',n); raise SystemExit(n>0)
