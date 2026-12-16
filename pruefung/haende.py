# Hände: öffnen, ziehen, ordnen, ganze Hand verschieben, einpacken, rückgängig
import asyncio,json,urllib.request,glob,os,time
from playwright.async_api import async_playwright
root=os.path.dirname(os.path.abspath(__file__))+'/daten2/'; U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/h_'; n=0
def put(w,d): urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8902'+w,json.dumps(d).encode(),method='PUT'))
def repo(): return json.load(urllib.request.urlopen('http://127.0.0.1:8902/_r'))
def ok(b,t):
  global n; print('OK ' if b else 'FEHLER',t); n+=not b
R="[...document.querySelectorAll('#matte .gruppe')].map(g=>[g.querySelector('.name').value,[...g.querySelectorAll('.spalte')].map(s=>[...s.querySelectorAll('.karte h2')].map(x=>x.textContent)).filter(s=>s.length)])"
async def bis(pg,js,t=6):
  e=time.time()+t
  while time.time()<e:
    if await pg.evaluate(js): return True
    await asyncio.sleep(.04)
  return False
async def ziehe(pg,von,x,y,halt=False):
  q=await pg.locator(von).first.bounding_box(); await pg.mouse.move(q['x']+15,q['y']+q['height']/2); await pg.mouse.down(); await pg.mouse.move(q['x']+45,q['y']+30,steps=4); await pg.mouse.move(x,y,steps=12)
  if halt: return
  await pg.mouse.up(); await pg.wait_for_timeout(350)
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for f in glob.glob(root+'**/*.md',recursive=True): put('/_set',{'p':f[len(root):],'t':open(f).read()})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); return c,t
    c,t=await geraet(2259,1225); k=await c.new_page(); await k.set_viewport_size({'width':1422,'height':800}); await k.goto(U+'kasten.html#sammlung/alle'); await t.goto(U+'spieltisch.html')
    await k.click('#haendeknopf'); await k.click('#leiste button:has-text("Fertig")'); await k.wait_for_selector('.oeffne')
    for h in ('Die neue','Licht'): await k.click(f'.oeffne:has-text("{h}")'); await k.wait_for_timeout(150)
    ok(await bis(t,"document.querySelectorAll('.gruppe').length===2"),'zwei Hände geöffnet')
    ok((await t.evaluate(R))[0]==['Die neue Tür',[['Die neue Tür'],['Jorun Brandt','Zum schiefen Krug']]],'gespeichertes Raster'); await t.screenshot(path=B+'zwei.png'); await k.screenshot(path=B+'kasten.png')
    z=await t.locator('.karte:has(h2:text-is("Zum schiefen Krug"))').bounding_box()
    await ziehe(t,'.karte:has(h2:text-is("Gerüchte")) .griff',z['x']+90,z['y']+z['height']+30,True); await t.screenshot(path=B+'zieht.png'); await t.mouse.up(); await t.wait_for_timeout(400)
    r=await t.evaluate(R); ok(r[0][1][1]==['Jorun Brandt','Zum schiefen Krug','Gerüchte'] and 'Gerüchte' not in str(r[1]),'Karte in andere Hand gezogen')
    await t.click('#rueck'); await t.wait_for_timeout(400); r=await t.evaluate(R); ok('Gerüchte' in str(r[1]) and 'Gerüchte' not in str(r[0]),'Rückgängig')
    g=await t.locator('.gruppe').nth(0).bounding_box(); await ziehe(t,'.karte:has(h2:text-is("Zum schiefen Krug")) .griff',g['x']+g['width']+8,g['y']+120)
    ok(len((await t.evaluate(R))[0][1])==3,'neue Spalte durch Ziehen nach rechts')
    await t.click('.gruppe >> nth=0 >> button[aria-label="Schmaler"]'); await t.wait_for_timeout(400); ok((await t.evaluate(R))[0][1]==[['Die neue Tür'],['Jorun Brandt','Zum schiefen Krug']],'Schmaler: füllt die Lücke von selbst')
    q=await t.locator('.gruppe').nth(1).bounding_box(); await ziehe(t,'.gruppe >> nth=0 >> .ganz',q['x']+q['width']-40,q['y']+60); ok([x[0] for x in await t.evaluate(R)]==['Licht im Keller','Die neue Tür'],'ganze Hand verschoben')
    await t.focus('.gruppe >> nth=1 >> .ganz'); await t.keyboard.press('ArrowLeft'); await t.wait_for_timeout(300); ok([x[0] for x in await t.evaluate(R)][0]=='Die neue Tür','ganze Hand mit Tastatur')
    await t.focus('.karte:has(h2:text-is("Jorun Brandt")) .griff'); await t.keyboard.press('ArrowDown'); await t.wait_for_timeout(300); ok((await t.evaluate(R))[0][1][1]==['Zum schiefen Krug','Jorun Brandt'] and await t.evaluate("document.activeElement.closest('.karte')?.querySelector('h2').textContent")=='Jorun Brandt','Karte mit Tastatur, Fokus bleibt')
    v=json.dumps(await t.evaluate(R)); await ziehe(t,'.karte:has(h2:text-is("Mila, die Magd")) .griff',300,500,True); await t.keyboard.press('Escape'); await t.mouse.up(); await t.wait_for_timeout(300); ok(json.dumps(await t.evaluate(R))==v,'Escape bricht ab')
    await t.click('.gruppe >> nth=0 >> button:has-text("Einpacken")'); await t.wait_for_timeout(300); ok(len(await t.evaluate(R))==1,'einpacken'); await k.click('.oeffne:has-text("Die neue")'); await t.wait_for_timeout(300)
    ok((await t.evaluate(R))[1][1][1]==['Zum schiefen Krug','Jorun Brandt'],'öffnet im zuletzt gelegten Raster')
    await t.click('.karte:has(h2:text-is("Gerüchte")) button:has-text("Aus der Hand")'); await t.wait_for_timeout(400); await t.fill('.gruppe[data-ton=lose] .name','Am Brunnen'); await t.keyboard.press('Enter'); await t.wait_for_timeout(500)
    ok(['Am Brunnen',[['Gerüchte']]] in await t.evaluate(R),'lose Karten als neue Hand gemerkt')
    await k.click('#fensterzu'); await k.fill('#suche','Jorun Brandt'); await k.click('.treffer:has-text("Person")'); await k.wait_for_timeout(200); ok('Liegt in' in await k.inner_text('#tisch'),'Kasten kennt den Ort: '+await k.inner_text('#tisch'))
    ok(await bis(k,"document.querySelector('#stand').dataset.art==='gut'",20),'abgeglichen'); d=repo(); ok(any('/hand/am-brunnen' in x for x in d) and d['beispielwelt/hand/die-neue-tuer.md'].index('schiefen-krug')<d['beispielwelt/hand/die-neue-tuer.md'].index('jorun'),'Raster liegt im Repo')
    for s in ('normal','gross'): await t.click('#dichte'); await t.wait_for_timeout(100); await t.screenshot(path=B+s+'.png'); ok(await t.evaluate("document.documentElement.scrollWidth<=innerWidth"),'kein Querscroll '+s)
    # Der Tisch gilt auf allen Geräten. Erst abräumen und abgleichen, damit das iPad leer beginnt.
    await t.click('#raeumen')
    for _ in range(300):
      if any(p.endswith('abend/jetzt.md') and any(z.startswith('- tisch ') and z.endswith('| ;') for z in v.split('\n')) for p,v in json.load(urllib.request.urlopen('http://127.0.0.1:8902/_r')).items()): break
      await asyncio.sleep(.1)
    c2,i=await geraet(744,1133,has_touch=True); ki=await c2.new_page(); await ki.goto(U+'kasten.html#sammlung/alle'); await ki.click('#haendeknopf'); await ki.click('#leiste button:has-text("Fertig")'); await i.goto(U+'spieltisch.html'); await ki.click('.oeffne:has-text("Licht")'); await bis(i,"document.querySelectorAll('.gruppe').length===1")
    await i.wait_for_timeout(2500)
    cd=await c2.new_cdp_session(i); await i.bring_to_front(); q=await i.locator('.karte:has(h2:text-is("Der Keller")) .griff').bounding_box(); m=await i.locator('.karte:has(h2:text-is("Mila, die Magd"))').bounding_box()
    T=lambda a,x,y: cd.send('Input.dispatchTouchEvent',{'type':a,'touchPoints':[] if a=='touchEnd' else [{'x':x,'y':y}]})
    await T('touchStart',q['x']+40,q['y']+15)
    for s in range(1,13): await T('touchMove',q['x']+40+(m['x']+80-q['x']-40)*s/12,q['y']+15+(m['y']+20-q['y']-15)*s/12)
    await T('touchEnd',0,0); await i.wait_for_timeout(400); r=await i.evaluate(R); ok(['Der Keller','Mila, die Magd'] in [s[:2] for s in r[0][1]],'iPad: Karte mit dem Finger gezogen'); await i.screenshot(path=B+'ipad.png')
    ok(await i.evaluate("document.documentElement.scrollWidth<=innerWidth"),'iPad kein Querscroll'); ok(not err,'keine Programmfehler '+str(err)); await b.close()
asyncio.run(main()); print('Fehler Hände:',n); raise SystemExit(n>0)
