# Eingang, Zweck, Tabellen, Kasten neben der Matte. Alle Inhalte sind erfunden.
import asyncio,json,urllib.request,time
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/e_'; n=0; W='hafenwelt/'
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
  print({k:v for k,v in repo().items() if k.startswith(W)}); return False
NOTIZ='---\nart: notiz\nname: Alles drin\n---\n\nSiehe [Hafenamt](https://example.org/amt) und https://example.org/x.\n\n| Wer | Was |\n| --- | --- |\n| Olga | **lotst** |\n| Till | trinkt \\| singt |\n\n> Erste Zeile\n> zweite Zeile\n\n1. eins\n2. zwei\n\n- [ ] offen\n- [x] erledigt\n\n[böse](javascript:alert(1))\n'
D={'ort/hafen.md':'---\nart: ort\nname: Der Hafen\nalias: Hafen\n---\n','person/olga.md':'---\nart: person\nname: Olga Brenn\nort: hafenwelt/ort/hafen.md\n---\n\n## Geheimnisse\n\nAlt.\n','person/till.md':'---\nart: person\nname: Till Harms\n---\n','notiz/alles.md':NOTIZ,
 'szene/sturm.md':'---\nart: szene\nname: Sturm\n---\n\nAnker: Es pfeift.\n\n## Spielen\n\n### Bild\n\n- Gischt\n\nZweck: Alle frieren.\n','hand/abend.md':'---\nart: hand\nname: Abend\n---\n\n## Spalte 1\n- hafenwelt/szene/sturm.md\n- hafenwelt/person/olga.md\n','playmat/erste.md':'---\nart: playmat\nname: Erste Nacht\n---\n\n- hafenwelt/hand/abend.md\n'}
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':W+p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); await t.goto(U+'kasten.html'); await t.wait_for_selector('#stand[data-art=gut]'); await t.wait_for_timeout(300); return c,t
    c,k=await geraet(1422,900)
    zahl=lambda: k.inner_text('#eingang')
    await k.click('#eingang'); ok(await zahl()=='Eingang (1)','Eingang zählt')
    await k.fill('#schnell','Olga kann nicht schwimmen.\n\nAlter Jonas\nEin Fischer mit Holzbein.\n\nTill klaut.\n\nNebelhorn\n\nUnfug'); ok('5 Notizen' in await k.inner_text('.schnell button'),'erkennt fünf Notizen'); await k.click('.schnell button'); ok(await bis(k,"document.querySelector('#eingang').textContent==='Eingang (6)'"),'fünf auf einmal abgelegt')
    await k.fill('#schnell','Noch eine'); await k.press('#schnell','Enter'); ok(await bis(k,"document.querySelector('#eingang').textContent==='Eingang (7)'") and await k.input_value('#schnell')=='','Enter legt ab')
    N=lambda x: k.locator(f'.einnotiz:has-text("{x}")')
    await N('Olga kann').locator('button:has-text("Geheimnis von")').click(); await k.wait_for_selector('.einsuche input:focus'); ok(await k.locator('.einsuche .chips button').all_inner_texts()==['Olga Brenn'],'schlägt vor, wer im Text steht'); await k.click('.einsuche .chips button')
    ok(await repo_bis(lambda r:'- Alt.\n- Olga kann nicht schwimmen.' in r[W+'person/olga.md']),'als Geheimnis angehängt'); 
    await N('Alter Jonas').locator('button:has-text("Person")').click(); ok(await repo_bis(lambda r:any('art: person' in v and 'name: Alter Jonas' in v and '## Auf einen Blick\n\nAlter Jonas' in v for v in r.values())),'Notiz wird Person')
    await N('Till klaut').locator('button:has-text("Gehört in")').click(); await k.fill('.einsuche input','hafen'); await k.keyboard.press('Enter'); ok(await repo_bis(lambda r:'## Akte\n\nTill klaut.' in r[W+'ort/hafen.md']),'Text in Akte gelegt')
    await N('Nebelhorn').locator('button:has-text("Später")').click(); await k.wait_for_selector('h3:has-text("Später (1)")'); await N('Unfug').locator('button:has-text("Weg")').click(); await N('Noch eine').locator('button:has-text("Bleibt Notiz")').click(); ok(await bis(k,"document.querySelector('#eingang').textContent==='Eingang (1)'"),'später, weg, bleibt Notiz'); await k.click('#rueck'); ok(await bis(k,"document.querySelector('#eingang').textContent==='Eingang (2)'"),'Rückgängig')
    m=await k.inner_text('#mitte'); ok(not any(z in m for z in ('**','| ---','[ ]')),'keine Zeichen sichtbar')
    # Notiz mit allem
    await N('Alles drin').locator('.einname').click(); await k.wait_for_selector('.wert table'); w=await k.evaluate("({th:document.querySelectorAll('.wert th').length,td:document.querySelectorAll('.wert td').length,a:[...document.querySelectorAll('.wert .weblink')].map(x=>x.href),q:document.querySelector('.wert blockquote').innerText,ol:document.querySelectorAll('.wert ol li').length,h:[...document.querySelectorAll('.wert [data-haken]')].map(x=>x.dataset.haken)})")
    ok(w=={'th':2,'td':4,'a':['https://example.org/amt','https://example.org/x'],'q':'Erste Zeile\nzweite Zeile','ol':2,'h':['0','1']},'Tabelle, Links, Zitat, Nummern, Kästchen '+str(w))
    await k.click('.stift'); await k.keyboard.type(' Ende'); await k.click('.fertig'); ok(await repo_bis(lambda r:r[W+'notiz/alles.md']==NOTIZ.replace('alert(1))','alert(1)) Ende')),'hin und zurück unverändert')
    await k.click('.stift'); await k.keyboard.press('Enter'); await k.click('.werkzeug button:has-text("Tabelle")')
    for x in ('A','B','1','2'): await k.keyboard.type(x); await k.keyboard.press('Tab')
    await k.keyboard.type('3'); await k.click('button:has-text("+ Spalte")'); await k.keyboard.type('neu'); await k.click('.fertig'); ok(await repo_bis(lambda r:'| A |  | B |\n| --- | --- | --- |\n| 1 |  | 2 |\n| 3 | neu |  |' in r[W+'notiz/alles.md']),'Tabelle gebaut, Tab springt, Spalte eingefügt')
    await k.click('.stift'); await k.keyboard.press('Control+Home'); await k.click('.werkzeug button:has-text("Link")'); await k.keyboard.type('example.com/karte'); await k.keyboard.press('Enter'); await k.click('.fertig'); ok(await repo_bis(lambda r:'\n\nhttps://example.com/karte Siehe' in r[W+'notiz/alles.md']),'Link eingefügt')
    # Zweck
    await k.evaluate("location.hash='#akte/hafenwelt/szene/sturm.md'"); await k.click('.auswahl button:has-text("Verlust")'); ok(await repo_bis(lambda r:'\nzweck: Verlust\n' in r[W+'szene/sturm.md'] and 'Zweck: Alle frieren.' in r[W+'szene/sturm.md']),'Zweck als Auswahl, der Satz bleibt'); await k.click('[data-modus=session]'); ok(await bis(k,"document.querySelector('.zwecke')?.textContent==='Szenen: 1 × Verlust'"),'Zählung beim Vorbereiten')
    # Kasten neben der Matte
    t=await c.new_page(); await t.set_viewport_size({'width':2000,'height':1100}); await t.goto(U+'spieltisch.html'); await t.click('.oeffne:has-text("Abend")'); await t.click('#kastenknopf'); f=t.frame_locator('#seitenkasten iframe'); await f.locator('.treffer:has-text("Der Hafen")').wait_for(); ok(True,'zeigt, was mit dem Jetzt verbunden ist'); await t.screenshot(path=B+'kasten.png')
    await f.locator('.mitknopf:has-text("Der Hafen") .hin').click(); await t.wait_for_selector('#matte .karte:has-text("Der Hafen")'); ok(True,'von dort auf den Tisch')
    await t.click('.karte:has-text("Olga Brenn") .kartenstift'); await f.locator('.fehltliste').wait_for(state='attached'); await f.locator('[data-gruppe="Auf einen Blick"] .wert').first.click(); await t.keyboard.type('Lotsin mit Pfeife'); await f.locator('.fertig').click(); await t.wait_for_selector('.karte:has-text("Lotsin mit Pfeife")',timeout=5000); ok(True,'am Tisch bearbeitet, Karte zieht sofort nach')
    await t.click('.gruppe:has(.name) button:has-text("+ Karte") >> nth=0'); await t.click('.neukarte [data-neu=notiz]'); await f.locator('#name:focus').wait_for(); await t.keyboard.type('Möwe'); ok(await repo_bis(lambda r:any('name: Möwe' in v for v in r.values()) and 'neue-karte' in r[W+'hand/abend.md']),'neue Karte in der Hand, Name getippt')
    await f.locator('#suche').fill('Seeungeheuer'); await f.locator('.sofort').click(); await t.wait_for_selector('#matte .karte:has-text("Seeungeheuer")'); ok(True,'nichts gefunden: Eingabe wird sofort zur Karte'); await t.click('#seitenzu'); ok(not await t.is_visible('#seitenkasten'),'Kasten schließt')
    c2,i=await geraet(744,1133,has_touch=True); await i.goto(U+'kasten.html#sammlung/eingang'); await i.wait_for_selector('.einnotiz'); await i.screenshot(path=B+'ipad.png'); ok(await i.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.offsetHeight<43&&!b.matches('.einname')).map(b=>b.textContent)")==[],'Tippflächen ab 44 px')
    for g in (k,t,i): ok(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"),'kein Querscroll')
    ok(not err,'keine Programmfehler '+str(err)); await b.close()
asyncio.run(main()); print('Fehler Eingang:',n); raise SystemExit(n>0)
