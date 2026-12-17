# Für Spieler: was hinausgeht und was nie. Alle Inhalte sind erfunden.
import asyncio,json,urllib.request,time
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/s_'; n=0; W='hafenwelt/'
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
GEHEIM='Wassertod'
D={'person/olga.md':f'---\nart: person\nname: Olga Brenn\nverbindung1: geheim | hafenwelt/person/graf.md | {GEHEIM} eins\n---\n\n## Auf einen Blick\n\n{GEHEIM} zwei.\n\n## Geheimnisse\n\n- {GEHEIM} drei.\n\n## Für Spieler\n\nEine **Lotsin**, die nie lacht.\n\n- kennt den Hafen\n- [ ] schuldet euch etwas\n\n| Was | Preis |\n| --- | --- |\n| Fahrt | 2 Silber |\n\n## Nachher\n\n{GEHEIM} vier.\n',
 'person/graf.md':'---\nart: person\nname: Graf Orl (als Händler Emil)\n---\n\n## Für Spieler\n\nEin freundlicher Händler.\n','person/till.md':f'---\nart: person\nname: Till Harms\n---\n\n## Geheimnisse\n\n{GEHEIM} fünf.\n','ort/hafen.md':'---\nart: ort\nname: Der Hafen\n---\n\n## Für Spieler\n\n'+'\n\n'.join(f'Absatz {i}: '+'Möwen kreisen über dem Kai. '*8 for i in range(18))+'\n'}
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':W+p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},permissions=['clipboard-read','clipboard-write'],**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); await t.goto(U+'kasten.html'); await t.wait_for_selector('#stand[data-art=gut]'); await t.wait_for_timeout(300); return c,t
    c,k=await geraet(1422,900); clip=lambda: k.evaluate('navigator.clipboard.readText()')
    await k.click('.sammlung:has-text("Für Spieler")'); await k.wait_for_selector('.exportzeile'); ok(await k.locator('.exportzeile').count()==3 and 'Till' not in await k.inner_text('.exportliste'),'nur Akten mit freigegebenem Text'); ok(GEHEIM not in await k.inner_text('.spielerexport'),'kein Geheimnis auf der Seite')
    Z=lambda x: k.locator(f'.exportzeile:has-text("{x}")')
    await Z('Olga').locator('.treffer').click(); await k.click('[data-k=kopiere]'); t=await clip(); ok(t=='## Olga Brenn\nEine **Lotsin**, die nie lacht.\n\n- kennt den Hafen\n- ☐ schuldet euch etwas\n\n- Was: Preis\n- Fahrt: 2 Silber','Text für Discord: '+repr(t))
    await Z('Graf').locator('.treffer').click(); ok(await Z('Graf').locator('input').input_value()=='' and 'Graf' not in await k.inner_text('.spielerblatt'),'verräterischer Aktenname geht nicht von selbst hinaus'); await Z('Graf').locator('input').fill('Emil'); await k.keyboard.press('Enter'); ok(await repo_bis(lambda r:'spielername: Emil' in r[W+'person/graf.md']) and await bis(k,"document.querySelector('.spielerblatt').textContent.includes('Emil')"),'eigene Überschrift, gemerkt')
    await k.fill('[data-k=exporttitel]','Wer uns begegnet ist'); await k.screenshot(path=B+'export.png'); await k.click('[data-k=kopiere]'); t=await clip(); ok(t.startswith('# Wer uns begegnet ist\n\n## Emil\n') and GEHEIM not in t,'mit Überschrift')
    async with k.expect_download() as d: await k.click('[data-k=bilddatei]')
    f=await (await d.value).path(); import shutil; shutil.copy(f,B+'bild.png'); q=open(f,'rb').read(); w,h=int.from_bytes(q[16:20],'big'),int.from_bytes(q[20:24],'big'); ok((await d.value).suggested_filename=='Wer uns begegnet ist.png' and w==1080 and 500<h<1400,f'Bild {w}x{h}')
    await k.click('[data-k=bildkopie]'); ok(await bis(k,"document.querySelector('.exportrechts [role=status]').textContent.includes('Bild kopiert')"),'Bild in der Zwischenablage'); ok(await k.evaluate("navigator.clipboard.read().then(x=>x[0].types.includes('image/png'))"),'wirklich ein Bild')
    await k.pdf(path=B+'druck.pdf'); import subprocess; t=subprocess.run(['pdftotext','-layout',B+'druck.pdf','-'],capture_output=True,text=True).stdout; ok('Wer uns begegnet ist' in t and 'Lotsin' in t and 'Sammlungen' not in t and GEHEIM not in t and 'kopieren' not in t,'Druck zeigt nur das Blatt')
    await Z('Der Hafen').locator('.treffer').click(); ok('Teil 1 von' in await k.inner_text('[data-k=kopiere]'),'langer Text in Teilen'); teile=int((await k.inner_text('[data-k=kopiere]')).split('von ')[1]); ganz=[]
    for j in range(teile): await k.click('[data-k=kopiere]'); await k.wait_for_timeout(60); ganz.append(await clip())
    ok(all(len(x)<=1900 for x in ganz) and all(f'Absatz {i}:' in ' '.join(ganz) for i in range(18)),f'{teile} Teile, nichts fehlt, keiner zu lang'); await k.pdf(path=B+'druck2.pdf'); t=subprocess.run(['pdftotext',B+'druck2.pdf','-'],capture_output=True,text=True).stdout; ok('Absatz 17' in t,'langer Text druckt über mehrere Seiten')
    # aus der Akte
    await k.evaluate("location.hash='#akte/hafenwelt/person/olga.md'"); await k.click('[data-k=weitergeben]'); ok(await bis(k,"document.querySelectorAll('.exportzeile.an').length===1 && document.querySelector('.spielerblatt').textContent.includes('Lotsin')"),'aus der Akte weitergegeben')
    # Nachtrag
    s=await c.new_page(); await s.goto(U+'spieltisch.html'); await s.click('#mehrknopf'); await s.click('#nachtragknopf'); await s.fill('#nachtrag textarea >> nth=0',GEHEIM+' sechs.'); await s.fill('[aria-label="Zusammenfassung für die Spieler"]','Ihr kamt an.'); await s.click('.nachfuss .haupt'); await s.click('.nachfuss .haupt'); ok(await repo_bis(lambda r:any(x.startswith(W+'protokoll/') and '## Für Spieler\n\nIhr kamt an.' in v and GEHEIM in v for x,v in r.items())),'Zusammenfassung im Protokoll')
    await k.bring_to_front(); ok(await bis(k,"document.querySelector('.exportliste').textContent.includes('Abend vom')"),'steht zur Auswahl'); await Z('Abend vom').locator('.treffer').click(); t=await k.inner_text('.spielerblatt'); ok('Ihr kamt an.' in t and GEHEIM not in t,'nur der Teil für die Spieler')
    c2,i=await geraet(744,1133,has_touch=True); await i.goto(U+'kasten.html#sammlung/spieler'); await i.wait_for_selector('.exportzeile'); await i.tap('.exportzeile .treffer >> nth=0'); await i.screenshot(path=B+'ipad.png')
    for g in (k,i): ok(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"),'kein Querscroll')
    ok(not err,'keine Programmfehler '+str(err)); await b.close()
asyncio.run(main()); print('Fehler Spieler:',n); raise SystemExit(n>0)
