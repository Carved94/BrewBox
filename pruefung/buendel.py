# Akten hintereinander legen: ziehen, nach vorn holen, herauslösen, als Ganzes verschieben, Tastatur, Finger, zweites Gerät
import asyncio,json,urllib.request,os,time
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/bu_'; n=0; W='beispielwelt/'
def put(w,d): urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8902'+w,json.dumps(d).encode(),method='PUT'))
def repo(): return json.load(urllib.request.urlopen('http://127.0.0.1:8902/_r'))
def ok(b,t):
  global n; print('OK ' if b else 'FEHLER',t); n+=not b
P={'alma':'Alma Torf','bert':'Bert Torf','cilli':'Cilli Torf','dorn':'Wirt Dorn'}
D={W+f'person/{k}.md':f'---\nart: person\nname: {v}\n---\n\nStimme: leise\nWill: Ruhe\n\n## Rolle\n\nText zu {v}.' for k,v in P.items()}
D|={W+'szene/markt.md':'---\nart: szene\nname: Auf dem Markt\n---\n\nAnker: Es riecht nach Fisch.\n\n## Vorlesen\n\nDer Markt ist voll.',
 W+'hand/markt.md':'---\nart: hand\nname: Markt\n---\n\n## Spalte 1\n- '+W+'szene/markt.md\n\n## Spalte 2\n'+'\n'.join(f'- {W}person/{k}.md' for k in P),
 W+'hand/keller.md':'---\nart: hand\nname: Keller\n---\n\n## Spalte 1\n- '+W+'szene/markt.md',
 W+'hand/truhe.md':f'---\nart: hand\nname: Truhe\nbuendel: {W}person/dorn.md, {W}person/fehlt.md / {W}x.md, {W}y.md\n---\n\n## Spalte 1\n- {W}person/dorn.md\n- {W}person/fehlt.md',
 W+'playmat/abend.md':'---\nart: playmat\nname: Abend\n---\n\n## Jetzt\n- '+W+'hand/markt.md\n- '+W+'hand/keller.md\n- '+W+'hand/truhe.md'}
# Je Spalte die Stücke: eine Karte als Name, ein Bündel als Liste, vorn zuerst
R="[...document.querySelectorAll('#matte .gruppe')].map(g=>[...g.querySelectorAll('.spalte')].map(s=>[...s.children].filter(x=>!x.hidden).map(x=>x.matches('.buendel')?[x.querySelector('.karte h2').textContent,...[...x.querySelectorAll('.hinten')].map(h=>h.textContent)]:x.querySelector('h2').textContent)).filter(s=>s.length))"
K=lambda v: f'.karte:has(h2:text-is("{v}")) .griff'
H=lambda v: f'.hinten:has-text("{v}")'
async def bis(pg,js,t=8):
  e=time.time()+t
  while time.time()<e:
    if await pg.evaluate(js): return True
    await asyncio.sleep(.05)
  return False
async def ziehe(pg,von,nach,dx=40,dy=None,halt=False):
  q=await pg.locator(von).first.bounding_box(); z=await pg.locator(nach).first.bounding_box() if isinstance(nach,str) else None
  x,y=(z['x']+dx,z['y']+(z['height']/2 if dy is None else dy)) if z else nach
  await pg.mouse.move(q['x']+15,q['y']+q['height']/2); await pg.mouse.down(); await pg.mouse.move(q['x']+30,q['y']+q['height']/2+9,steps=3); await pg.mouse.move(x,y,steps=14); await pg.mouse.move(x+1,y)
  if z: # wie von Hand: Rückt das Ziel ein Stück, folgt der Zeiger
    for _ in range(3): z=await pg.locator(nach).first.bounding_box(); await pg.mouse.move(z['x']+dx,z['y']+(z['height']/2 if dy is None else dy),steps=6)
  if halt: return
  await pg.mouse.up(); await pg.wait_for_timeout(400)
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); t.set_default_timeout(8000); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); await t.goto(U+'spieltisch.html'); await t.wait_for_selector('#stand[data-art=gut]'); await t.wait_for_selector('.stapel'); return c,t
    c,t=await geraet(1900,1400); A,Be,C,Do=P.values(); M='Auf dem Markt'
    r=lambda: t.evaluate(R)
    await t.click('.oeffne:has-text("Markt")'); await t.wait_for_selector('.gruppe'); await t.wait_for_timeout(500)
    ok(await r()==[[[M],[A,Be,C,Do]]],'ohne Bündel wie bisher')
    await ziehe(t,K(Be),K(A),halt=True); ok(await t.locator('.davor').count()==1,'Ziel ist beim Ziehen markiert'); await t.screenshot(path=B+'zieht.png'); await t.mouse.up(); await t.wait_for_timeout(400)
    ok(await r()==[[[M],[[A,Be],C,Do]]],'auf den Reiter gezogen: liegt dahinter')
    await ziehe(t,K(C),H(Be)); ok(await r()==[[[M],[[A,Be,C],Do]]],'auf einen hinteren Reiter gezogen: kommt dazu'); await t.screenshot(path=B+'drei.png')
    o=[await t.locator(x).bounding_box() for x in (K(A),H(Be),H(C))]; ok(all(x['height']>=43 for x in o),'Reiter groß genug für den Finger')
    await t.click(H(C)); await t.wait_for_timeout(300); ok(await r()==[[[M],[[C,A,Be],Do]]],'angetippt: kommt nach vorn')
    q=[await t.locator(x).bounding_box() for x in (H(A),H(Be),K(C))]; ok(all(abs(x['x']-y['x'])<1 and abs(x['width']-y['width'])<1 and abs(x['y']+x['height']-y['y']-y['height'])<1 for x,y in zip(q,o)),'jeder Reiter behält seinen Platz, alle auf einer Linie'); ok(await t.evaluate('document.activeElement.textContent')==C,'Fokus bleibt auf dem Reiter, dort steht der Name')
    await t.focus(H(A)); await t.keyboard.press('Enter'); await t.wait_for_timeout(300); ok(await r()==[[[M],[[A,Be,C],Do]]],'zurück, mit der Tastatur: wieder wie vorher')
    q=await t.locator(H(Be)).bounding_box(); await t.mouse.move(q['x']+60,q['y']+20); await t.mouse.down(); await t.mouse.move(q['x']+75,q['y']+28,steps=4); await t.mouse.up(); await t.wait_for_timeout(300); ok(await r()==[[[M],[[Be,A,C],Do]]],'verwackelter Tipp gilt als Tipp, löst nichts heraus'); await t.click(H(A)); await t.wait_for_timeout(300)
    await ziehe(t,K(A),'.karte:has(h2:text-is("Auf dem Markt")) .leib',60,4); ok(await r()==[[[[A,Be,C],M],[Do]]],'vorderer Reiter verschiebt das ganze Bündel')
    await t.click('#rueck'); await t.wait_for_timeout(400); ok(await r()==[[[M],[[A,Be,C],Do]]],'Rückgängig')
    await ziehe(t,K(M),K(Do)); ok(all(M not in x for x in sum((await r())[0],[]) if isinstance(x,list)),'eine Spielkarte lässt sich nicht dahinterlegen'); await t.click('#rueck'); await t.wait_for_timeout(400)
    z=await t.locator('.karte:has(h2:text-is("Auf dem Markt"))').bounding_box(); await ziehe(t,H(Be),(z['x']+80,z['y']+z['height']+60)); ok(await r()==[[[M,Be],[[A,C],Do]]],'hinteren Reiter herausgezogen')
    await t.click('#rueck'); await t.wait_for_timeout(400)
    v=await r(); await ziehe(t,H(Be),K(Do),halt=True); await t.keyboard.press('Escape'); await t.mouse.up(); await t.wait_for_timeout(300); ok(await r()==v,'Escape bricht ab')
    await ziehe(t,H(C),K(Do)); ok(await r()==[[[M],[[A,Be],[Do,C]]]],'von einem Bündel ins andere'); await t.click('#rueck'); await t.wait_for_timeout(400)
    ok(await t.evaluate("(()=>{const a=document.querySelector('.artzeile button'),r=document.createRange();r.selectNodeContents(a);return r.getBoundingClientRect().right<=a.closest('.karte').getBoundingClientRect().right})()"),'nichts ragt über die Karte')
    await t.click('.buendel [data-k=loesen]'); await t.wait_for_timeout(400); ok(await r()==[[[M],[[Be,C],A,Do]]],'„Einzeln legen“'); await t.click('#rueck'); await t.wait_for_timeout(400)
    await t.focus(K(Do)); await t.keyboard.press('Shift+ArrowUp'); await t.wait_for_timeout(400); x=(await r())[0][1][0]; ok(x[0]==A and sorted(x)==sorted([A,Be,C,Do]) and await t.locator('.registerreihe').count()==2,'Tastatur: dahinterlegen, vier stehen zu zwei und zwei'); ok(await t.evaluate("document.activeElement.matches('.griff')"),'Fokus bleibt am Bündel')
    await t.keyboard.press('Shift+ArrowDown'); await t.wait_for_timeout(400); ok(await r()==[[[M],[[Be,C,Do],A]]],'Tastatur: lösen'); await t.click('#rueck'); await t.wait_for_timeout(300); await t.click('#rueck'); await t.wait_for_timeout(400)
    await t.focus(K(A)); await t.keyboard.press('ArrowDown'); await t.wait_for_timeout(400); ok(await r()==[[[M],[Do,[A,Be,C]]]],'Tastatur: ganzes Bündel verschieben')
    for k in ('Breiter','Schmaler'): await t.click(f'.gruppe button[aria-label="{k}"]'); await t.wait_for_timeout(400); ok([A,Be,C] in sum((await r())[0],[]),k+': Bündel bleibt zusammen')
    ok(await t.locator('.hinten').count()==2,'zwei Reiter'); await t.click('.buendel [data-k=auf]'); await t.wait_for_selector('.tischrand'); x=await t.evaluate("[...document.querySelectorAll('.tischrand button span')].map(x=>x.textContent)"); i=x.index(A); ok(len(x)==5 and x[i:i+3]==[A,Be,C],'aufgeschlagen stehen alle beieinander'); await t.keyboard.press('Escape'); await t.wait_for_timeout(300)
    await t.click('.gruppe button:has-text("Einpacken")'); await t.wait_for_timeout(300); await t.click('.oeffne:has-text("Markt")'); await t.wait_for_timeout(500); ok([A,Be,C] in sum((await r())[0],[]),'eingepackt und geöffnet: Bündel bleibt')
    s=await t.locator('.stapel:has-text("Keller")').bounding_box(); await ziehe(t,K(A),(s['x']+40,s['y']+s['height']/2)); ok(A not in str(await r()),'ganzes Bündel auf einen Stapel gelegt')
    await t.click('.oeffne:has-text("Keller")'); await t.wait_for_timeout(500); ok([A,Be,C] in sum(sum(await r(),[]),[]),'und dort noch ein Bündel')
    await t.click('.buendel [data-k=raus]'); await t.wait_for_timeout(400); ok([Be,C] in sum(sum(await r(),[]),[]) and [[A]] in await r(),'„Aus der Hand“ nimmt nur die vordere'); 
    await ziehe(t,H(C),K(A)); ok([[[A,C]]] in await r(),'Bündel aus losen Karten')
    e=time.time()+25
    while time.time()<e and not any(p.endswith('abend/jetzt.md') and '- buendel |' in v and 'cilli' in v.split('- buendel |')[1].split('\n')[0] for p,v in repo().items()): await asyncio.sleep(.2)
    c2,i=await geraet(744,1133,has_touch=True); ok(await bis(i,"!!document.querySelector('.gruppe[data-ton=lose] .hinten')",15),'zweites Gerät: loses Bündel kommt an')
    await i.wait_for_timeout(1500); await i.tap(H(C)); await i.wait_for_timeout(400); ok('Cilli' in await i.inner_text('.gruppe[data-ton=lose] .karte h2'),'iPad: Tipp holt nach vorn'); await i.screenshot(path=B+'ipad.png')
    cd=await c2.new_cdp_session(i); T=lambda a,x,y: cd.send('Input.dispatchTouchEvent',{'type':a,'touchPoints':[] if a=='touchEnd' else [{'x':x,'y':y}]})
    await i.locator(H(A)).scroll_into_view_if_needed(); g=await i.locator(H(A)).bounding_box(); z=await i.locator('.gruppe[data-ton=lose] .spalten').bounding_box(); x1=z['x']+z['width']+15
    await T('touchStart',g['x']+40,g['y']+20); await T('touchMove',g['x']+48,g['y']+29); await T('touchEnd',0,0); await i.wait_for_timeout(400); ok(await i.locator('.gruppe[data-ton=lose] .hinten').count()==1,'iPad: verwackelter Tipp löst nichts heraus')
    h=i.locator('.gruppe[data-ton=lose] .hinten'); g=await h.bounding_box()
    await T('touchStart',g['x']+40,g['y']+20)
    for s in range(1,13): await T('touchMove',g['x']+40+(x1-g['x']-40)*s/12,g['y']+20)
    await T('touchEnd',0,0); await i.wait_for_timeout(500); x=sum(sum(await i.evaluate(R),[]),[]); ok(A in x and C in x,'iPad: mit dem Finger herausgezogen')
    ok(await bis(t,"!document.querySelector('.gruppe[data-ton=lose] .hinten')",25),'zurück am ersten Gerät')
    # Eine gelöschte Akte hinterlässt keinen leeren Reiter, unbekannte Pfade schaden nicht
    await t.click('.oeffne:has-text("Truhe")'); await t.wait_for_timeout(500); ok(['Wirt Dorn'] in sum(sum(await r(),[]),[]),'fehlende Akte im Bündel: kein leerer Reiter')
    ok(await t.evaluate("document.documentElement.scrollWidth<=innerWidth") and await i.evaluate("document.documentElement.scrollWidth<=innerWidth"),'kein Querscroll'); ok(not err,'keine Programmfehler '+str(err)); await b.close()
asyncio.run(main()); print('Fehler Bündel:',n); raise SystemExit(n>0)
