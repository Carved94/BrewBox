# Playmat: geschlossene Hände, öffnen, einzelne Karte, ordnen, Karte auf Stapel, anlegen, zwei Fenster, zwei Geräte, Finger
import asyncio,json,urllib.request,glob,os,time
from playwright.async_api import async_playwright
root=os.path.dirname(os.path.abspath(__file__))+'/daten2/'; U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/p_'; n=0
H='beispielwelt/hand/'; P='beispielwelt/playmat/abend.md'
def put(w,d): urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8902'+w,json.dumps(d).encode(),method='PUT'))
def repo(): return json.load(urllib.request.urlopen('http://127.0.0.1:8902/_r'))
def ok(b,t):
  global n; print('OK ' if b else 'FEHLER',t); n+=not b
L="[...document.querySelectorAll('#leiste .abschnitt')].map(a=>[a.dataset.name,[...a.querySelectorAll('.stapel:not([hidden])')].map(s=>s.querySelector('.stapelkopf b')?.textContent??s.querySelector('input').value)])"
T="[...document.querySelectorAll('#matte .gruppe')].map(g=>[g.querySelector('.name').value,[...g.querySelectorAll('.karte h2')].map(x=>x.textContent)])"
async def bis(pg,js,t=6):
  e=time.time()+t
  while time.time()<e:
    if await pg.evaluate(js): return True
    await asyncio.sleep(.04)
  return False
async def gleich(pg,js,w,t=5):
  e=time.time()+t
  while time.time()<e:
    r=await pg.evaluate(js)
    if r==w: return True
    await asyncio.sleep(.04)
  print('   ist:',r); return False
async def ziehe(pg,von,nach,dx=.5,dy=.5,los=True):
  q=await pg.locator(von).first.bounding_box(); z=await pg.locator(nach).first.bounding_box()
  await pg.mouse.move(q['x']+q['width']/2,q['y']+12); await pg.mouse.down(); await pg.mouse.move(q['x']+q['width']/2+12,q['y']+20,steps=3)
  await pg.mouse.move(z['x']+z['width']*dx,z['y']+z['height']*dy,steps=12)
  if los: await pg.mouse.up(); await pg.wait_for_timeout(300)
S=lambda t: f'.stapel:has(.stapelkopf b:text-is("{t}"))'
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for f in glob.glob(root+'**/*.md',recursive=True): put('/_set',{'p':f[len(root):],'t':open(f).read()})
  put('/_set',{'p':H+'markt.md','t':'---\nart: hand\nname: Markt\n---\n\n## Spalte 1\n- beispielwelt/person/mila.md\n'})
  put('/_set',{'p':P,'t':f'---\nart: playmat\nname: Abend\n---\n\n## Tag 1\n- {H}licht-im-keller.md\n- {H}die-neue-tuer.md\n\n## Später\n- {H}fehlt.md\n- {H}markt.md'})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); return c,t
    c,t=await geraet(2259,1171); k=await c.new_page(); await k.set_viewport_size({'width':1422,'height':800}); await k.goto(U+'kasten.html'); ok(await k.locator('.stapel:visible').count()==0,'Kasten zeigt beim Weltenbau keine Hände'); await k.click('#haendeknopf'); await k.click('#leiste button:has-text("Fertig")'); await t.goto(U+'spieltisch.html')
    A=[['Tag 1',['Licht im Keller','Die neue Tür']],['Später',['Markt']]]
    ok(await gleich(t,L,A) and await gleich(k,L,A),'Playmat liegt in beiden Fenstern geschlossen bereit, gelöschte Hand stört nicht')
    x=await t.inner_text(S('Licht im Keller')); ok('5' in x and 'Mila, die Magd' in x and 'Person' in x,'Name, Anzahl, Kartenliste')
    await t.click(S('Licht im Keller')+' .oeffne'); ok(await bis(t,"document.querySelectorAll('#matte .karte:not([hidden])').length===5"),'ein Tipp öffnet die ganze Hand')
    ok(await gleich(k,L,A) and await bis(k,"document.querySelectorAll('.stapel.offen').length===1"),'Platz bleibt als Umriss, Reihenfolge gleich, auch im anderen Fenster')
    await k.click(S('Licht im Keller')+' .oeffne'); ok(await gleich(t,T,[]),'Einpacken über den Umriss')
    await t.click(S('Die neue Tür')+' .zeilenkarte:has-text("Jorun")'); ok(await gleich(t,T,[['',['Jorun Brandt']]]),'ein Tipp auf die Zeile legt nur diese Karte')
    ok('im Jetzt' in await t.inner_text(S('Die neue Tür')),'Zeile zeigt: im Jetzt')
    await t.click(S('Die neue Tür')+' .oeffne'); ok(await bis(t,"document.querySelectorAll('#matte .gruppe').length===1 && [...document.querySelectorAll('#matte h2')].filter(x=>x.textContent==='Jorun Brandt').length===1"),'Hand öffnen: Karte liegt nicht doppelt')
    await t.click('#raeumen'); ok(await gleich(t,T,[]),'Tisch abräumen'); await t.click('#rueck'); ok(await bis(t,"document.querySelectorAll('#matte .gruppe').length===1"),'Abräumen rückgängig')
    await ziehe(t,'.karte:has(h2:text-is("Jorun Brandt")) .griff',S('Markt')); ok('Jorun Brandt' in await t.inner_text(S('Markt')) and 'Jorun' not in str(await t.evaluate(T)),'Karte vom Tisch auf geschlossenen Stapel gezogen')
    await k.click('#rueck'); await t.wait_for_timeout(300); ok('Jorun' not in await t.inner_text(S('Markt')) and 'Jorun' in str(await t.evaluate(T)),'Rückgängig auch aus dem Kasten'); await t.click('#raeumen'); await t.wait_for_timeout(400)
    # ordnen
    await ziehe(t,S('Markt')+' .oeffne',S('Licht im Keller'),.2); A=[['Tag 1',['Markt','Licht im Keller','Die neue Tür']]]
    ok(await gleich(t,L,A) and await gleich(k,L,A),'Stapel gezogen, kein versehentliches Öffnen: '+str(await t.evaluate(T)=='' or await t.evaluate(T)==[])); ok(await t.evaluate(T)==[],'Ziehen öffnet nicht')
    ok('## Später\n- '+H+'fehlt.md' in (await k.evaluate("import('./js/speicher.js').then(m=>m.hole('"+P+"')).then(e=>e.text)")),'Platz der gelöschten Hand bleibt in der Datei')
    await t.click('#leiste button:has-text("Bearbeiten")'); await t.focus('.stapel:has(input) >> nth=0 >> .versetzen'); await t.keyboard.press('ArrowRight'); await t.wait_for_timeout(300)
    ok(await gleich(k,L,[['Tag 1',['Licht im Keller','Markt','Die neue Tür']]]) and await t.evaluate("document.activeElement.className")=='versetzen','mit Pfeiltaste versetzt, Fokus bleibt')
    await t.click('button:has-text("+ Überschrift")'); await t.wait_for_timeout(300); await t.keyboard.type('Optional'); await t.keyboard.press('Enter'); await t.keyboard.press('Tab'); await t.wait_for_timeout(400)
    ok('## Optional' in (await k.evaluate("import('./js/speicher.js').then(m=>m.hole('"+P+"')).then(e=>e.text)")),'neue Überschrift'); await t.screenshot(path=B+'bearbeiten.png')
    await t.click('.stapel:has(input) >> nth=1 >> button:has-text("✕")'); await t.wait_for_timeout(300); await t.click('#leiste button:has-text("Fertig")')
    ok(await gleich(t,L,[['Tag 1',['Licht im Keller','Die neue Tür']]]),'Hand aus der Playmat genommen')
    await t.click('#leiste button:has-text("+ Hand")'); await t.click('.vorhandene button:has-text("Markt")'); ok(await gleich(t,L,[['Tag 1',['Licht im Keller','Die neue Tür']],['Optional',['Markt']]]),'vorhandene Hand wieder dazu')
    await t.click('#leiste button:has-text("+ Hand")'); await t.keyboard.type('Überfall am Brunnen'); await t.keyboard.press('Enter'); ok(await bis(t,"document.querySelector('#leiste').textContent.includes('Überfall am Brunnen')"),'neue Hand in der Leiste')
    # Kasten: Suche auf Stapel
    await k.fill('#suche','Hauptmann'); await k.wait_for_timeout(200); await ziehe(k,'.treffer:has-text("Reuß")',S('Überfall am Brunnen'),los=False); await k.screenshot(path=B+'kasten_zieht.png'); await k.mouse.up(); await k.wait_for_timeout(300)
    ok('Hauptmann' in await t.inner_text(S('Überfall am Brunnen')) and await t.evaluate(T)==[],'Treffer auf geschlossenen Stapel gezogen'); ok(await k.evaluate("document.querySelector('#akte').hidden"),'Ziehen öffnet die Akte nicht')
    await k.fill('#suche','Gerüchte'); await k.click('.treffer:has-text("Gerüchte")'); await k.select_option('#inhand',label='Überfall am Brunnen'); await k.wait_for_timeout(300); ok('Gerüchte' in await t.inner_text(S('Überfall am Brunnen')),'In Hand legen ohne Ziehen')
    await t.click(S('Überfall am Brunnen')+' .oeffne'); await t.wait_for_timeout(300); ok([x[0] for x in await t.evaluate(T)]==['Überfall am Brunnen'],'neue Hand öffnet'); await t.click('#raeumen')
    # lose Karten als Hand: landet in der Playmat
    await t.click(S('Markt')+' .zeilenkarte'); await t.click('.gruppe[data-ton=lose] .name'); await t.evaluate("import('./js/speicher.js').then(m=>m.melden({art:'tisch'}))"); await t.wait_for_timeout(400); await t.keyboard.type('Magd allein'); await t.keyboard.press('Enter'); ok(await bis(t,"document.querySelector('#leiste').textContent.includes('Magd allein')"),'gemerkte Hand bleibt in der Playmat'); await t.click('#raeumen')
    # einklappen, zweite Playmat
    await t.click('.klappe'); ok(await bis(t,"document.querySelector('#leiste').offsetHeight<60") and await k.locator('.stapel:visible').count()>3,'einklappen gilt nur für dieses Fenster'); await t.reload(); await t.wait_for_selector('.klappe'); ok(await t.locator('.stapel:visible').count()==0,'eingeklappt übersteht Neuladen'); await t.click('.klappe')
    await k.select_option('#leiste select',label='Alle Hände'); ok(await bis(t,"document.querySelectorAll('.stapel').length===5"),'Alle Hände'); await k.select_option('#leiste select',label='Neue Playmat …'); await k.wait_for_timeout(500); await k.keyboard.type('Morgen'); await k.keyboard.press('Enter'); await k.keyboard.press('Tab'); await k.wait_for_timeout(400)
    ok('Morgen' in await t.inner_text('#leiste select') and 'noch leer' in await t.inner_text('#leiste'),'neue leere Playmat'); await k.select_option('#leiste select',label='Abend')
    ok(await bis(k,"document.querySelector('#stand').dataset.art==='gut'",25),'abgeglichen'); d=repo(); ok('## Optional' in d[P] and any('/hand/ueberfall' in x for x in d),'Playmat und Hände liegen im Repo')
    # Rückgängig überschreibt keine fremde Änderung
    await k.fill('#suche','Der Keller'); await k.click('.treffer:has-text("Ort")'); await k.select_option('#inhand',label='Markt'); await k.wait_for_timeout(3500); await bis(k,"document.querySelector('#stand').dataset.art==='gut'",25); await k.wait_for_timeout(300)
    put('/_set',{'p':H+'markt.md','t':'---\nart: hand\nname: Markt vom iPad\n---\n\n## Spalte 1\n- beispielwelt/person/mila.md\n'}); await k.click('#stand'); ok(await bis(k,"document.querySelector('#leiste').textContent.includes('Markt vom iPad')",8) ,'Änderung vom anderen Gerät'); await k.click('#rueck'); await k.wait_for_timeout(400); ok('Markt vom iPad' in await k.inner_text('#leiste'),'Rückgängig überschreibt sie nicht')
    await t.screenshot(path=B+'tisch.png'); await k.screenshot(path=B+'kasten.png')
    # iPad: wischen rollt, halten zieht
    c2,i=await geraet(744,1060,has_touch=True); await i.goto(U+'spieltisch.html'); await bis(i,"document.querySelectorAll('.stapel').length>=5",10); await i.wait_for_timeout(2500)
    cd=await c2.new_cdp_session(i); Z=lambda a,x=0,y=0: cd.send('Input.dispatchTouchEvent',{'type':a,'touchPoints':[] if a=='touchEnd' else [{'x':x,'y':y}]})
    v=await i.evaluate(L); q=await i.locator(S('Licht im Keller')+' .oeffne').bounding_box(); m=await i.locator(S('Die neue Tür')).bounding_box(); x0,y0=q['x']+60,q['y']+15
    await Z('touchStart',x0,y0)
    for s in range(1,9): await Z('touchMove',x0+14*s,y0)
    await Z('touchEnd'); await i.wait_for_timeout(300); ok(await i.evaluate(L)==v and await i.evaluate(T)==[],'Finger wischt: nichts verschoben, nichts geöffnet')
    await Z('touchStart',x0,y0); await i.wait_for_timeout(450); zx,zy=m['x']+m['width']-15,m['y']+40
    for s in range(1,13): await Z('touchMove',x0+(zx-x0)*s/12,y0+(zy-y0)*s/12)
    await i.screenshot(path=B+'ipad_zieht.png'); await Z('touchEnd'); await i.wait_for_timeout(500); r=await i.evaluate(L); ok(r[0][1][:2]==['Die neue Tür','Licht im Keller'],'Finger hält und zieht: '+str(r[0]))
    await i.tap(S('Licht im Keller')+' .oeffne'); ok(await bis(i,"document.querySelectorAll('#matte .karte:not([hidden])').length===5"),'Finger tippt: Hand offen'); await i.screenshot(path=B+'ipad.png')
    for g in (t,k,i): ok(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"),'kein Querscroll '+g.url[-16:])
    ok(await i.evaluate("[...document.querySelectorAll('#leiste button')].filter(b=>b.offsetParent&&b.offsetHeight<43).map(b=>b.textContent)")==[],'Tippflächen ab 44 px')
    ok(not err,'keine Programmfehler '+str(err)); await b.close()
asyncio.run(main()); print('Fehler Playmat:',n); raise SystemExit(n>0)
