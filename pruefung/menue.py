# Leisten, Menü, Stimmung je Welt und Review. Alle Inhalte sind erfunden.
import asyncio,json,time,urllib.request,struct,zlib
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; W='hafenwelt/'; B='/tmp/brewbox-pruefung/menue_'; n=0
def put(w,d): urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8902'+w,json.dumps(d).encode(),method='PUT'))
def repo(): return json.load(urllib.request.urlopen('http://127.0.0.1:8902/_r'))
def ok(b,t):
  global n; print('OK ' if b else 'FEHLER',t,flush=True); n+=not b
def png(b,h):
  z=zlib.compress(b''.join(b'\0'+bytes(v for x in range(b) for v in (x*255//b,90,y*255//h)) for y in range(h))); s=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
  return b'\x89PNG\r\n\x1a\n'+s(b'IHDR',struct.pack('>IIBBBBB',b,h,8,2,0,0,0))+s(b'IDAT',z)+s(b'IEND',b'')
D={'ort/hafen.md':'---\nart: ort\nname: Der Hafen\n---\n','person/olga.md':'---\nart: person\nname: Olga Brenn\nstatus: entwurf\nort: hafenwelt/ort/hafen.md\n---\n\n## Auf einen Blick\n\nRiecht nach Teer.\n','person/till.md':'---\nart: person\nname: Till Harms\n---\n\n'+'\n\n'.join(['Ein langer Satz über den Hafen und das Meer.']*70)+'\n','notiz/lose.md':'---\nart: notiz\nname: Olga kann nicht schwimmen\n---\n'}
async def bis(k,f,t=10):
  e=time.time()+t
  while time.time()<e:
    if await k.evaluate(f): return True
    await asyncio.sleep(.06)
  return False
async def repo_bis(f,t=12):
  e=time.time()+t
  while time.time()<e:
    if f(repo()): return True
    await asyncio.sleep(.15)
  return False
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':W+p,'t':t})
  put('/_set',{'p':'bergwelt/ort/tal.md','t':'---\nart: ort\nname: Das Tal\n---\n'})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**x):
      c=await b.new_context(viewport={'width':w,'height':h},**x); c.on('weberror',lambda e:err.append(str(e.error)))
      k=await c.new_page(); await k.goto(U); await k.fill('#schluessel','gut'); await k.click('#anmeldung button'); await k.wait_for_selector('#drin:not([hidden])',timeout=20000); await k.goto(U+'kasten.html'); await k.wait_for_selector('#welt .sammlung',state='attached'); await k.select_option('#weltwahl','hafenwelt'); await bis(k,"document.querySelector('.baum')?.textContent.includes('Hafen')"); return c,k
    c,k=await geraet(2259,1140); br=lambda s:k.evaluate(f"Math.round(document.querySelector('{s}').getBoundingClientRect().width)")
    reihe=lambda g:k.evaluate(f"[...document.querySelectorAll('[data-gruppe={g}] .sammlung > span')].map(x=>x.textContent)")
    # ---- Breite und Einklappen ----
    await k.click('.ortname'); await k.wait_for_selector('#name'); v=await br('#welt'); m=await k.locator('#ziehlinks').bounding_box(); await k.mouse.move(m['x']+6,m['y']+300); await k.mouse.down(); await k.mouse.move(m['x']+96,m['y']+320,steps=5); await k.mouse.up(); ok(await br('#welt')==v+90,'linke Leiste breiter gezogen')
    await k.reload(); await k.wait_for_selector('#name'); ok(await br('#welt')==v+90,'Breite gemerkt'); await k.focus('#ziehrechts'); r=await br('#zusammen'); await k.keyboard.press('ArrowLeft'); ok(await br('#zusammen')==r+20,'rechte Leiste mit Pfeiltaste breiter'); await k.dblclick('#ziehlinks'); ok(await br('#welt')==290,'Doppelklick stellt zurück')
    await k.click('#linksknopf'); ok(not await k.is_visible('#welt') and await k.is_visible('#zusammen') and await k.get_attribute('#linksknopf','aria-expanded')=='false','links eingeklappt'); await k.click('#linksknopf'); await k.keyboard.press('Control+.'); ok(not await k.is_visible('#welt') and not await k.is_visible('#zusammen') and await br('#mitte')>2200,'Strg+Punkt klappt beide zu'); await k.keyboard.press('Control+.'); ok(await k.is_visible('#welt') and await k.is_visible('#zusammen'),'und wieder auf')
    # ---- Menü ordnen ----
    ok('Lore' not in await reihe('sammlungen') and await k.is_visible('[data-k="leere:sammlungen"]'),'Leere Sammlungen stehen nicht im Weg'); await k.click('[data-k="leere:sammlungen"]'); ok('Lore' in await reihe('sammlungen'),'und lassen sich zeigen'); await k.click('.sammlung:has-text("Lore")'); await k.wait_for_selector('.leitfaden'); await k.click('[data-k="leere:sammlungen"]'); ok('Lore' in await reihe('sammlungen'),'wo man ist, bleibt sichtbar')
    await k.click('[data-k="gruppe:orte"]'); ok(not await k.locator('.baum').count(),'Gruppe zugeklappt'); await k.click('[data-k="gruppe:orte"]')
    await k.click('[data-k=menueanpassen]'); await k.click('[data-k="z:notiz:hoch"]'); ok(await k.evaluate("document.activeElement.dataset.k")=='z:notiz:hoch','Fokus bleibt am Pfeil')
    for _ in range(8):
      if await k.is_enabled('[data-k="z:notiz:hoch"]'): await k.click('[data-k="z:notiz:hoch"]')
    await k.click('[data-k="g:sammlungen:hoch"]'); await k.click('[data-k="weg:druck"]'); await k.click('[data-k=seitentausch]'); await k.click('[data-k=menueanpassen]'); await k.reload(); await k.wait_for_selector('#welt .sammlung')
    ok((await reihe('sammlungen'))[0]=='Notizen' and await k.evaluate("document.querySelector('.menuegruppe').dataset.gruppe")=='sammlungen' and 'Drucken' not in await reihe('ausgabe'),'Reihenfolge und Ausgeblendetes gemerkt'); ok(await k.evaluate("document.querySelector('#welt').getBoundingClientRect().x>document.querySelector('#mitte').getBoundingClientRect().x"),'Leiste steht rechts'); v=await br('#welt'); m=await k.locator('#ziehlinks').bounding_box(); await k.mouse.move(m['x']+6,400); await k.mouse.down(); await k.mouse.move(m['x']-44,400,steps=4); await k.mouse.up(); ok(await br('#welt')==v+50,'auch dort lässt sie sich ziehen')
    await k.click('[data-k=menueanpassen]'); await k.click('[data-k=seitentausch]'); await k.click('[data-k=menuezurueck]'); await k.click('[data-k=menueanpassen]'); ok((await reihe('sammlungen'))[0]=='Personen','wie am Anfang')
    # ---- Stimmung ----
    await k.click('[data-k=uhr]'); await k.click('[data-k=stimmung]'); await k.click('[data-k="st:farbe:wein"]'); ok(await bis(k,"document.documentElement.dataset.stimmung==='wein'") and await repo_bis(lambda r:'farbe: wein' in r.get(W+'stimmung/stimmung.md','')),'Farbe der Welt im Repo')
    h=await k.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--haupt').trim()"); ok(h=='#9cc9e6','Farbe für Bedienung bleibt')
    await k.set_input_files('.stimmungsfenster input[type=file]',{'name':'a.png','mimeType':'image/png','buffer':png(320,180)}); ok(await bis(k,"document.querySelector('#hintergrund:not([hidden]) img')?.naturalWidth===320"),'Hintergrund liegt hinter der Arbeit'); await k.click('[data-k="st:kraft:kraeftig"]'); ok(await bis(k,"document.body.dataset.hintergrund==='kraeftig'"),'Kraft wählbar'); await k.click('[data-k=fensterzu]'); ok(await bis(k,"document.querySelector('.weltkopf.mitbild img')?.naturalWidth===320"),'Bild oben auf der Weltenuhr'); ok(await repo_bis(lambda r:any(x.startswith(W+'bild/hintergrund') for x in r)),'Bild im Repo'); await k.screenshot(path=B+'uhr.png')
    await k.click('.sammlung:has-text("Personen")'); await k.click('.treffer:has-text("Till")'); await k.wait_for_selector('#mitte #name'); await k.evaluate("document.querySelector('#mitte').scrollTop=900"); ok(await bis(k,"/translate3d\\(0(px)?, -\\d/.test(document.querySelector('#hintergrund img').style.transform)"),'Bild rollt langsamer mit'); await k.screenshot(path=B+'akte.png')
    await k.select_option('#weltwahl','bergwelt'); ok(await bis(k,"!document.documentElement.dataset.stimmung&&document.querySelector('#hintergrund').hidden"),'andere Welt, andere Stimmung'); await k.select_option('#weltwahl','hafenwelt'); ok(await bis(k,"document.documentElement.dataset.stimmung==='wein'"),'und zurück'); ok('Stimmung' not in await k.inner_text('#welt'),'steht in keiner Liste')
    await k.click('[data-k=uhr]'); await k.click('[data-k=stimmung]'); await k.click('[data-k="st:kraft:kopf"]'); ok(await bis(k,"document.querySelector('#hintergrund').hidden&&!!document.querySelector('.weltkopf.mitbild')"),'nur oben'); await k.click('[data-k="st:bildweg"]'); ok(await bis(k,"!document.querySelector('.weltkopf.mitbild')"),'Bild entfernt'); await k.click('[data-k=fensterzu]'); await k.click('#rueck'); ok(await bis(k,"!!document.querySelector('.weltkopf.mitbild')"),'Rückgängig holt es wieder')
    # ---- Review ----
    await k.click('[data-k="sammlung:review"]'); await k.wait_for_selector('.auftraege'); t=await k.inner_text('#mitte'); ok('1 Notiz wartet im Eingang' in t and 'Unfertig (1)' in t,'Review sammelt Eingang und Entwürfe'); await k.click('[data-k="unfertig:person"]'); ok('fehlt:' in await k.inner_text('.unfertig'),'sagt, was fehlt'); await k.click('#stand'); await k.wait_for_timeout(500); ok(await k.is_visible('.unfertig li'),'bleibt beim Abgleich aufgeklappt'); await k.screenshot(path=B+'review.png')
    await k.click(f'[data-k="fertig:{W}person/olga.md"]'); ok(await repo_bis(lambda r:'status' not in r[W+'person/olga.md'] and 'Riecht nach Teer.' in r[W+'person/olga.md']) and await bis(k,"document.querySelector('#mitte').innerText.includes('Unfertig (0)')"),'als fertig gemerkt')
    await k.goto(U+'kasten.html#akte/'+W+'person/olga.md'); await k.click('[data-k=fertig]'); ok(await repo_bis(lambda r:'status: entwurf' in r[W+'person/olga.md']),'in der Akte wieder offen'); await k.click('[data-k=zumreview]'); await k.click('.wunschform button:has-text("Kürzen")'); ok(await repo_bis(lambda r:'auftrag: Kürzen' in r[W+'person/olga.md']),'vorgemerkt'); await k.goto(U+'kasten.html#sammlung/claude'); await k.wait_for_selector('.auftraege'); ok('Review' in await k.inner_text('.listentitel'),'die alte Adresse führt hierher'); await k.click(f'[data-k="erledigt:{W}person/olga.md"]'); ok(await repo_bis(lambda r:'auftrag' not in r[W+'person/olga.md']),'erledigt')
    ok(await k.evaluate("!/claude|\\bKI\\b/i.test(document.body.innerText)"),'Oberfläche kommt ohne Claude aus')
    # ---- halber 4K, iPad quer und hochkant ----
    await k.dblclick('#ziehlinks'); await k.set_viewport_size({'width':1130,'height':1140}); await k.goto(U+'kasten.html#akte/'+W+'person/olga.md'); await k.wait_for_selector('#name'); ok(await br('#mitte')>760 and not await k.is_visible('#zusammen') and await k.evaluate("document.querySelector('.leiste').offsetHeight")<75,'halber 4K: die Akte hat Platz'); await k.click('#rechtsknopf'); ok(await k.is_visible('#zusammen'),'Zusammenhänge als Schublade'); await k.click('#mitte .unterzeile',position={'x':5,'y':5}); ok(not await k.is_visible('#zusammen'),'Tipp daneben schließt sie')
    c2,i=await geraet(744,1133,has_touch=True); await i.tap('#linksknopf'); ok(await i.is_visible('#welt') and not await i.is_visible('#ziehlinks'),'hochkant als Schublade'); klein="[...document.querySelectorAll('#welt button, #mitte button')].filter(b=>b.offsetParent&&b.offsetHeight<43).map(b=>b.textContent+b.offsetHeight)"; ok(await i.evaluate(klein)==[],f'Tippflächen groß genug {await i.evaluate(klein)}'); await i.tap('[data-k=menueanpassen]'); ok(await i.evaluate(klein)==[],f'auch beim Anpassen {await i.evaluate(klein)}'); await i.screenshot(path=B+'ipad.png'); await i.tap('[data-k=menueanpassen]'); await i.tap('[data-k="sammlung:review"]'); await i.wait_for_selector('.auftraege'); ok(not await i.is_visible('#welt') and await i.evaluate('document.documentElement.scrollWidth<=innerWidth'),'Sprung schließt die Schublade'); await i.screenshot(path=B+'ipad2.png')
    ok(not err,f'keine Programmfehler {err[:3]}'); await b.close()
  print(f'{n} Fehler'); raise SystemExit(n>0)
asyncio.run(main())
