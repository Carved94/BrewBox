# Beziehungsnetz und Landkarte. Alle Inhalte sind erfunden.
import asyncio,json,urllib.request,time,base64
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/n_'; n=0; W='hafenwelt/'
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
  return False
def person(name,fr,ort,*v): return f'---\nart: person\nname: {name}\nfraktion: hafenwelt/fraktion/{fr}.md\nort: hafenwelt/ort/{ort}.md\n'+''.join(f'verbindung{i+1}: {x}\n' for i,x in enumerate(v))+'---\n'
P=lambda x:'hafenwelt/person/'+x+'.md'
D={'ort/hafen.md':'---\nart: ort\nname: Der Hafen\nalias: Hafen\n---\n','ort/turm.md':'---\nart: ort\nname: Leuchtturm\nort: hafenwelt/ort/hafen.md\n---\n','fraktion/gilde.md':'---\nart: fraktion\nname: Gilde\n---\n','fraktion/wache.md':'---\nart: fraktion\nname: Wache\n---\n',
 'person/olga.md':person('Olga Brenn','gilde','hafen','familie | '+P('till')+' | Geschwister','geheim | '+P('jonas')+' | kennt sein Versteck'),'person/till.md':person('Till Harms','gilde','turm'),'person/jonas.md':person('Jonas Riff','wache','hafen','dienst | '+P('ada')+' | Bote','feind | hafenwelt/fraktion/gilde.md | misstraut allen'),'person/ada.md':person('Ada Stein','wache','turm'),'person/eva.md':person('Eva Lund','wache','hafen'),
 'plot/flut.md':'---\nart: plot\nname: Die Flut\nort: hafenwelt/ort/hafen.md\nverbindung1: plot | '+P('eva')+'\n---\n\n## Auslöser\n\nTill verschläft.\n'}
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':W+p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); await t.goto(U+'kasten.html'); await t.wait_for_selector('#stand[data-art=gut]'); await t.wait_for_timeout(300); return c,t
    c,k=await geraet(1500,950)
    await k.click('.sammlung:has-text("Beziehungsnetz")'); await k.wait_for_selector('.punkt'); await k.wait_for_timeout(300)
    ok(await k.evaluate("[...document.querySelectorAll('.gruppe_ .punktname')].map(x=>x.textContent).sort().join()")=='Gilde,Wache' and await k.locator('.punkt').count()==2,'beginnt mit dem Überblick'); q=await k.locator('.linienwort.zahl').count(); bx=await k.evaluate("(()=>{const p=document.querySelector('.liniengriff'),l=p.getTotalLength(),a=p.getPointAtLength(l/2).matrixTransform(p.getScreenCTM());return [a.x,a.y]})()"); await k.mouse.click(*bx); ok(await k.locator('.bund').count()>0,'Linie antippen zeigt, was dahintersteckt'); await k.click('.seitezu'); await k.click('[data-k="blick:gruppen"]'); await k.wait_for_timeout(300)
    Z="[document.querySelectorAll('.punkt').length,document.querySelectorAll('.netzbild .linie').length,[...document.querySelectorAll('.gruppenname')].map(x=>x.textContent).sort().join()]"
    ok(await k.evaluate(Z)==[5,4,'Gilde (2),Wache (3)'],'Netz aus den Akten '+str(await k.evaluate(Z))); await k.screenshot(path=B+'netz.png')
    li=await k.evaluate("[...document.querySelectorAll('.netzbild .linie')].map(x=>getComputedStyle(x).strokeDasharray+getComputedStyle(x).strokeWidth)"); ok(len(set(li))==4,'vier Arten, vier Linienarten')
    f=await k.evaluate("(()=>{const r=document.querySelector('.netzfeld').getBoundingClientRect();return [...document.querySelectorAll('.punkt .scheibe')].every(x=>{const q=x.getBoundingClientRect();return q.left>r.left&&q.right<r.right&&q.top>r.top&&q.bottom<r.bottom})})()"); ok(f,'alles im Bild')
    N=lambda x: k.locator(f'.punkt[aria-label="{x}"]')
    await N('Olga Brenn').click(); s=await k.inner_text('.netzseite'); ok('Geschwister' in s and 'kennt sein Versteck' in s and await k.locator('.punkt.blass').count()==2,'antippen: Verbundenes bleibt, der Rest wird blass')
    await k.click('.legende [aria-label=Geheim]'); ok(await bis(k,"document.querySelectorAll('.netzbild .linie').length===3") and 'Versteck' not in await k.inner_text('.netzseite'),'Geheimes ausgeblendet'); await k.click('.legende [aria-label=Geheim]')
    await k.click('.netzseite button:has-text("Weg zu")'); await N('Ada Stein').click(); w=await k.inner_text('.netzseite'); ok('Von Olga Brenn zu Ada Stein' in w and 'Jonas Riff' in w and await k.locator('.netzseite li').count()==2,'Weg zwischen zwei Personen'); await k.click('.seitezu')
    await k.click('[data-k="blick:kreis"]'); await k.wait_for_selector('.netzsuche input:focus'); await k.keyboard.type('Jonas'); await k.keyboard.press('Enter'); ok(await bis(k,"document.querySelectorAll('.punkt').length===6") and await k.locator('.punkt[aria-label="Wache"]').count()==1,'Rund um Jonas: Personen, Fraktion und Ort'); await k.click('[data-k="t:ort"]'); ok(await bis(k,"!document.querySelector('.punkt[data-art=ort]')"),'Orte ausgeblendet'); await k.click('[data-k="t:ort"]'); await N('Ada Stein').click(); ok(await bis(k,"document.querySelector('.netzseite h3').textContent==='Ada Stein'") and await k.locator('.punkt[aria-label="Leuchtturm"]').count()==0 and await k.locator('.kurzakte').count()==1,'antippen zeigt die Kurzakte, das Netz bleibt stehen'); await k.click('[data-k=seinnetz]'); ok(await bis(k,"!!document.querySelector('.punkt[aria-label=\"Leuchtturm\"]')") and await k.locator('[data-k=seinnetz]').count()==0,'„Netz ansehen“ stellt sie in die Mitte'); await k.screenshot(path=B+'kreis.png'); await k.click('[data-k="blick:gruppen"]'); await k.click('.seitezu'); await bis(k,"document.querySelectorAll('.punkt').length===5")
    # Linie ziehen
    await k.click('button:has-text("Linie ziehen")'); await k.wait_for_timeout(200)
    async def ziehe(von,nach=None,dx=0,dy=0):
      a=await N(von).locator('.scheibe').bounding_box(); x,y=a['x']+a['width']/2,a['y']+a['height']/2
      if nach: z=await N(nach).locator('.scheibe').bounding_box(); X,Y=z['x']+z['width']/2,z['y']+z['height']/2
      else: X,Y=x+dx,y+dy
      await k.mouse.move(x,y); await k.mouse.down(); await k.mouse.move(x+12,y+9,steps=3); await k.mouse.move(X,Y,steps=8); await k.mouse.up(); await k.wait_for_timeout(250)
    await ziehe('Eva Lund','Till Harms'); await k.wait_for_selector('.netzseite input:focus'); await k.keyboard.type('schuldet ihm Geld'); await k.click('.netzseite button:has-text("Handel")'); ok(await repo_bis(lambda r:'verbindung1: handel | hafenwelt/person/till.md | schuldet ihm Geld' in r[P('eva')]),'Linie gezogen, steht in der Akte'); await k.click('button:has-text("Linie ziehen")')
    # Platz festhalten
    await ziehe('Ada Stein',None,70,50); ok(await repo_bis(lambda r:'- fraktion | hafenwelt/person/ada.md | ' in r.get(W+'netz/plaetze.md','')),'Platz gemerkt'); q=repo()[W+'netz/plaetze.md']; await k.reload(); await k.wait_for_selector('.punkt'); await k.wait_for_timeout(400); tr=await N('Ada Stein').get_attribute('transform'); ok(all(x.strip() in tr for x in q.split('ada.md |')[1].strip().split('|')),'Platz übersteht Neuladen')
    ok('Plätze' not in await k.inner_text('#welt'),'Arbeitsdatei steht in keiner Liste')
    await k.click('[data-k="blick:ueberblick"]'); await k.click('.gruppe_:has-text("Wache")'); ok(await bis(k,"document.querySelectorAll('.punkt').length===4"),'Gruppe im Überblick aufgeklappt'); await k.wait_for_timeout(200); await k.click('.gruppenname:has-text("Wache")'); ok(await bis(k,"document.querySelectorAll('.punkt').length===2"),'und wieder zu'); await k.click('[data-k="blick:gruppen"]')
    await k.click('button:has-text("Nach Ort")'); ok(await bis(k,"[...document.querySelectorAll('.gruppenname')].map(x=>x.textContent).sort().join()==='Hafen (3),Leuchtturm (2)'"),'nach Ort gruppiert')
    await k.click('[data-k="t:plot"]'); ok(await bis(k,"!!document.querySelector('.punkt[aria-label=\"Die Flut\"]')"),'Plots dazu'); ok(await k.locator('.legende [aria-label="Im Text erwähnt"]').count()==1 and await k.locator('.netzbild .linie.erwaehnt').count()==1,'im Plot genannte Person hängt von selbst daran')
    await N('Jonas Riff').click(); ok(await k.evaluate("(()=>{const s=document.querySelector('.netzseite').getBoundingClientRect(),n=document.querySelector('.netzfeld').getBoundingClientRect(),p=document.querySelector('.punkt.gewaehlt .scheibe').getBoundingClientRect();return s.left>n.left+n.width/2&&p.right<=s.left})()"),'Kurzakte steht rechts und verdeckt die Person nicht'); await k.click('.kurzkopf [data-k=volleakte]'); await bis(k,"document.querySelector('#name')?.value==='Jonas Riff'"); await k.click('.imnetz'); ok(await bis(k,"document.querySelector('.netzseite h3')?.textContent==='Jonas Riff'"),'aus der Akte ins Netz')
    # Eigenes Netz
    await k.click('[data-k="blick:gruppen"]'); await k.click('.seitezu'); await k.select_option('[data-k=welches]','+'); await k.wait_for_selector('.netzformular input:focus'); await k.keyboard.type('Wer schweigt'); await k.select_option('.netzformular select',label='Plot: Die Flut'); await k.click('.netzformular .haupt'); EN=lambda r: next((v for v in r.values() if 'name: Wer schweigt' in v),''); ok(await repo_bis(lambda r:'- hafenwelt/plot/flut.md' in EN(r) and P('eva') in EN(r) and P('till') in EN(r)),'eigenes Netz aus einem Plot: verbunden und im Text genannt'); ok(await bis(k,"document.querySelectorAll('.punkt').length===3") and await k.is_visible('.sammlung.unter:has-text("Wer schweigt")'),'steht links und zeigt nur seine Auswahl')
    await k.click('[data-k=dazu]'); await k.wait_for_selector('.netzformular input:focus'); await k.keyboard.type('Ada'); await k.keyboard.press('Enter'); ok(await bis(k,"document.querySelectorAll('.punkt').length===4"),'hinzugefügt'); await k.wait_for_timeout(300); await N('Till Harms').click(); await k.click('button:has-text("Herausnehmen")'); ok(await repo_bis(lambda r:P('till') not in EN(r) and P('ada') in EN(r)),'herausgenommen, die Akte bleibt'); ok(P('till') in repo(),'Till gibt es noch'); await k.screenshot(path=B+'eigenes.png'); await k.click('[data-k=netzweg]'); ok(await bis(k,"!document.querySelector('.sammlung.unter')"),'Netz gelöscht'); await k.click('#rueck'); ok(await bis(k,"!!document.querySelector('.sammlung.unter')"),'Rückgängig'); await k.click('.sammlung:has-text("Beziehungsnetz")'); await k.wait_for_timeout(300)
    z0=await k.evaluate("getComputedStyle(document.querySelector('.netzbild')).getPropertyValue('--z')"); await k.mouse.move(900,600); await k.mouse.wheel(0,-400); await k.wait_for_timeout(150); ok(float(await k.evaluate("getComputedStyle(document.querySelector('.netzbild')).getPropertyValue('--z')"))>float(z0)*1.5,'Mausrad zoomt')
    # Landkarte
    async def bild(w,h): return {'name':'k.jpg','mimeType':'image/jpeg','buffer':base64.b64decode(await k.evaluate("([w,h])=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#cdb';x.fillRect(0,0,w,h);x.fillStyle='#654';x.fillRect(w/2-9,0,18,h);return c.toDataURL('image/jpeg').split(',')[1]}",[w,h]))}
    async def karte(name,w,h):
      await k.click('#neu'); await k.click('#neuliste button:has-text("Landkarte")'); await k.wait_for_selector('#name:focus'); await k.keyboard.type(name); await k.keyboard.press('Enter'); await k.wait_for_timeout(300)
      async with k.expect_file_chooser() as f: await k.click('.bildplatz')
      await (await f.value).set_files(await bild(w,h)); await bis(k,"document.querySelector('.kartenblatt img')?.naturalWidth>0"); await k.wait_for_timeout(300)
    await karte('Küste',5000,2500); ok(await k.evaluate("document.querySelector('.kartenblatt img').naturalWidth")==4000,'Kartenbild bis 4000 Pixel')
    async def pin(x,y,name,neu=False):
      await k.click('[data-k=pinneu]'); q=await k.locator('.kartenblatt img').bounding_box(); await k.mouse.click(q['x']+q['width']*x,q['y']+q['height']*y); await k.wait_for_selector('.neuerpin input:focus'); await k.keyboard.type(name[:2]); await k.evaluate("new BroadcastChannel('brewbox').postMessage({art:'eintraege'})"); await k.wait_for_timeout(120); await k.keyboard.type(name[2:]); await k.wait_for_timeout(80); await k.click('.neuerpin .chips button:has-text("als neuen Ort")' if neu else '.neuerpin .chips button >> nth=0'); await k.wait_for_timeout(300)
    kue=lambda r: next((v for v in r.values() if 'name: Küste' in v),'pin2')
    await pin(.25,.5,'Hafen'); ok(await repo_bis(lambda r:'pin1: hafenwelt/ort/hafen.md | 0.2' in kue(r)),'Pin gesetzt'); x=float(kue(repo()).split('hafen.md | ')[1].split(' ')[0]); ok(abs(x-.25)<.01,f'an der richtigen Stelle: {x}')
    await pin(.75,.3,'Klippe',True); ok(await repo_bis(lambda r:any('name: Klippe' in v and 'art: ort' in v for v in r.values()) and 'pin2: ' in kue(r)),'neuen Ort direkt auf der Karte angelegt')
    await k.click('[data-k=pinschieben]'); q=await k.locator('.pinkopf:has-text("Klippe")').bounding_box(); await k.mouse.move(q['x']+30,q['y']+15); await k.mouse.down(); await k.mouse.move(q['x']-80,q['y']+70,steps=6); await k.mouse.up(); ok(await repo_bis(lambda r:'| 0.7' not in kue(r).split('pin2')[1]),'Pin verschoben'); await k.click('[data-k=pinschieben]')
    await karte('Hafenplan',1200,900); await k.click('.plus:has-text("Verbinden")'); await k.keyboard.type('Der Hafen'); await k.click('.vorschlaege .bezug'); await k.click('.festbezug >> nth=0'); await k.wait_for_timeout(400)
    await k.click('.sammlung:has-text("Landkarten")'); await k.click('.treffer:has-text("Küste")'); await k.click('.pinkopf:has-text("Hafen")'); await k.screenshot(path=B+'karte.png'); await k.click('button:has-text("Karte davon öffnen")'); ok(await bis(k,"document.querySelector('#name').value==='Hafenplan'"),'Karte in der Karte'); await k.click('.zurueck')
    await k.click('.pinkopf:has-text("Hafen")'); await k.click('.pinkasten button:has-text("Akte öffnen")'); await bis(k,"document.querySelector('#name').value==='Der Hafen'"); r=await k.inner_text('#zusammen'); ok('Küste' in r and 'eingezeichnet' in r and 'Karte davon' in r,'Ort kennt seine Karten')
    ok(await bis(k,"document.querySelector('#stand').dataset.art==='gut'",20),'abgeglichen')
    c2,i=await geraet(744,1133,has_touch=True); await i.goto(U+'kasten.html#sammlung/netz'); await i.wait_for_selector('.punkt'); await i.wait_for_timeout(500); cd=await c2.new_cdp_session(i); z0=float(await i.evaluate("getComputedStyle(document.querySelector('.netzbild')).getPropertyValue('--z')"))
    T=lambda a,*q: cd.send('Input.dispatchTouchEvent',{'type':a,'touchPoints':[{'x':x,'y':y,'id':j} for j,(x,y) in enumerate(q)]})
    await T('touchStart',(330,600),(410,600))
    for s in range(1,9): await T('touchMove',(330-12*s,600),(410+12*s,600))
    await T('touchEnd'); await i.wait_for_timeout(200); z1=float(await i.evaluate("getComputedStyle(document.querySelector('.netzbild')).getPropertyValue('--z')")); ok(z1>z0*1.6,f'zwei Finger zoomen: {z0:.2f} -> {z1:.2f}'); await i.screenshot(path=B+'ipad.png')
    await i.click('[data-k="blick:gruppen"]'); await i.click('[aria-label="Alles zeigen"]'); await i.wait_for_timeout(200); await i.tap('.punkt >> nth=0'); ok(await i.is_visible('.netzseite'),'Tipp wählt aus')
    for g in (k,i): ok(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"),'kein Querscroll')
    ok(not err,'keine Programmfehler '+str(err)); await b.close()
asyncio.run(main()); print('Fehler Netz:',n); raise SystemExit(n>0)
