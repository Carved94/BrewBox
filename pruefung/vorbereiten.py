# Aufschlagen, Einklappen, Papierkorb, Duplizieren, Fenster „Hände bearbeiten“, Session vorbereiten
import asyncio,json,urllib.request,glob,os,time
from playwright.async_api import async_playwright
W=os.path.dirname(os.path.abspath(__file__)); U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/v_'; n=0
H='beispielwelt/hand/'; P='beispielwelt/playmat/abend.md'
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
SP="Object.fromEntries([...document.querySelectorAll('.handspalte')].map(s=>[s.getAttribute('aria-label'),[...s.querySelectorAll('.ansehen span')].map(x=>x.textContent)]))"
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for d in ('daten/','daten2/'):
    for f in glob.glob(W+'/'+d+'**/*.md',recursive=True): put('/_set',{'p':f[len(W)+1+len(d):],'t':open(f).read()})
  put('/_set',{'p':'beispielwelt/szene/die-neue-tuer.md','t':open(W+'/daten/beispielwelt/szene/die-neue-tuer.md').read().replace('## Ausgang\n\n','## Ausgang\n\n- **Sie gehen** (leise): Hauptmann Reuß folgt ihnen.\n').replace('### Bild','### Bild\n\n- Krug\n\n### Tempo')})
  put('/_set',{'p':'beispielwelt/hand/worte.md','t':'---\nart: hand\nname: Worte\n---\n\n## Spalte 1\n- beispielwelt/skript/trinkspruch.md\n- beispielwelt/szene/die-neue-tuer.md\n'})
  put('/_set',{'p':P,'t':f'---\nart: playmat\nname: Abend\n---\n\n## Tag 1\n- {H}die-neue-tuer.md\n- {H}worte.md'})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); return c,t
    c,t=await geraet(2259,1171); await t.goto(U+'spieltisch.html'); await bis(t,"document.querySelectorAll('.stapel').length===2",10)
    for h in ('Die neue','Worte'): await t.click(f'.oeffne:has-text("{h}")'); await t.wait_for_timeout(200)
    K=lambda x: t.locator(f'#matte .karte:has(h2:text-is("{x}"))').first
    # einklappen
    await K('Jorun Brandt').locator('.einklappen').click(); await t.wait_for_timeout(200); x=await K('Jorun Brandt').inner_text(); ok('Stimme' not in x and 'Aufschlagen' not in x and len(x)>20,'eingeklappt: Name und ein Satz'); await t.reload(); await K('Jorun Brandt').wait_for(); await t.wait_for_timeout(300); ok(await K('Jorun Brandt').locator('footer').count()==0,'bleibt nach Neuladen eingeklappt')
    await K('Jorun Brandt').locator('.einklappen').focus(); await t.keyboard.press('Enter'); await t.wait_for_timeout(250); ok(await K('Jorun Brandt').locator('footer').count()==1 and await t.evaluate("document.activeElement.className")=='einklappen','mit Tastatur ausgeklappt, Fokus bleibt')
    # aufschlagen
    await t.evaluate("scrollTo(0,60)"); await K('Die neue Tür').locator('.auf').click(); await t.wait_for_selector('.bogen'); await t.screenshot(path=B+'szene.png')
    ok(await t.evaluate("[...document.querySelectorAll('.felder h3')].map(x=>x.textContent)")==['Bild','Tempo','Ausgang','Tabubruch'] or await t.evaluate("[...document.querySelectorAll('.felder h3')].map(x=>x.textContent)")==['Vorlesen','Bild','Tempo','Ausgang','Tabubruch'],'Szene: feste Plätze '+str(await t.evaluate("[...document.querySelectorAll('.felder h3')].map(x=>x.textContent)")))
    ok(await t.evaluate("[...document.querySelectorAll('.folgen dt')].map(x=>x.textContent)")==['Sie gehen (leise)','Sie fragen nach'],'Ausgang als Wenn-dann-Tabelle'); ok('Jorun Brandt' in await t.inner_text('.dabei') and not await t.is_visible('#matte') and not await t.is_visible('#leiste'),'Personen der Hand stehen dabei')
    ok(await t.evaluate("document.querySelectorAll('.tischrand [aria-current=true]').length")==1,'Karte in zwei Händen: nur eine markiert'); ok('Verdeckt' in await t.inner_text('.tabubruch'),'Tabubruch verdeckt')
    for _ in range(2): await t.click('.bogen .pegel'); await t.wait_for_timeout(150)
    ok('steht offen' in await t.inner_text('.tabubruch'),'Pegel 3 zeigt ihn')
    await t.keyboard.press('ArrowRight'); await t.wait_for_timeout(200); ok(await t.inner_text('.bogen h2')!='Die neue Tür','Pfeiltaste blättert'); await t.click('.tischrand button:has-text("Trinkspruch")'); await t.wait_for_selector('.regiebuch'); await t.screenshot(path=B+'skript.png')
    await t.click('.bogen button:has-text("Keller offen")'); await t.wait_for_timeout(200); a=await t.evaluate("(()=>{const r=document.querySelector('.rand').getBoundingClientRect(),z=[...document.querySelectorAll('.atem')].find(x=>x.textContent.includes('Von unten')).getBoundingClientRect(),s=document.querySelector('.sprecher').getBoundingClientRect();return [r.left>=z.right,Math.abs(r.top-z.top)<30,s.right<=z.left]})()"); ok(a==[True]*3,'Regiebuch: Regie rechts auf gleicher Höhe, Sprecher links '+str(a))
    await t.click('.bogen button:has-text("Regie aus")'); await t.wait_for_timeout(200); ok(await t.locator('.rand').count()==0,'Regie aus')
    await t.keyboard.press('Escape'); await t.wait_for_timeout(250); ok(await t.is_visible('#matte') and await t.locator('.bogen').count()==0 and await t.evaluate("document.activeElement.className")=='auf','Escape: zurück zum Tisch, Fokus auf der Karte')
    # Kasten
    k=await c.new_page(); await k.set_viewport_size({'width':1422,'height':800}); await k.goto(U+'kasten.html#sammlung/alle'); await k.wait_for_selector('.treffer')
    await k.click('.treffer:has-text("Testnotiz")'); await k.click('#loeschen'); await k.wait_for_timeout(300); ok(await k.locator('.treffer:has-text("Testnotiz")').count()==0 and 'Papierkorb 1'==(await k.inner_text('#korb')).replace('\n',' '),'gelöscht, liegt im Papierkorb')
    await k.click('#korb'); await k.click('.treffer:has-text("Testnotiz")'); await k.wait_for_timeout(150); ok(await k.is_disabled('#name') and await k.locator('.stift').count()==0,'im Papierkorb nur lesbar'); await k.click('#loeschen'); await k.wait_for_timeout(300); await k.click('.sammlung:has-text("Alle Einträge")'); await k.wait_for_timeout(200); ok(await k.locator('.treffer:has-text("Testnotiz")').count()==1,'wiederhergestellt')
    await k.click('.treffer:has-text("Jorun Brandt") >> nth=0'); await k.click('#loeschen'); await k.wait_for_timeout(300); ok(await t.locator('#matte .karte:visible:has(h2:text-is("Jorun Brandt"))').count()==0,'gelöschte Karte verschwindet vom Tisch'); await k.click('#rueck'); await k.wait_for_timeout(400); ok(await t.locator('#matte .karte:visible:has(h2:text-is("Jorun Brandt"))').count()==1,'Rückgängig bringt sie an ihren Platz')
    await k.click('#haendeknopf'); ok(await bis(k,"document.querySelector('.playmatname')?.offsetParent"),'Fenster öffnet im Bearbeiten'); await k.screenshot(path=B+'fenster.png')
    await k.click('button:has-text("Duplizieren")'); ok(await bis(k,"document.querySelector('.playmatname')?.value==='Abend (Kopie)'&&document.querySelectorAll('#leiste .stapel').length===2"),'Playmat dupliziert, dieselben Hände'); ok(sum('/hand/' in x for x in repo())==3,'keine Hand kopiert')
    await k.click('button:has-text("Playmat löschen")'); ok(await bis(k,"document.querySelector('.playmatname')?.value==='Abend'"),'Playmat gelöscht, die andere gilt')
    await k.click('#fenster .leistenkopf button:has-text("+ Hand")'); await k.keyboard.type('Müll'); await k.keyboard.press('Enter'); await k.wait_for_timeout(300); await k.select_option('#leiste select',label='Alle Hände'); await k.wait_for_timeout(300); await k.click('button[aria-label="Müll löschen"]'); await k.wait_for_timeout(300); ok(await k.locator('button[aria-label="Müll löschen"]').count()==0,'Hand ganz gelöscht'); await k.select_option('#leiste select',label='Abend'); await k.keyboard.press('Escape'); ok(not await k.is_visible('#fenster'),'Escape schließt das Fenster')
    # Session vorbereiten
    await k.click('[data-modus=session]'); ok(await bis(k,"document.querySelectorAll('.handspalte').length===2") and not await k.is_visible('#werkstatt'),'zwei Hände als Spalten'); v=await k.evaluate(SP)
    ok('Hauptmann Reuß' in await k.inner_text('.handspalte[aria-label="Worte"] .fehlt'),'meldet Erwähnte, die fehlen'); await k.screenshot(path=B+'session.png')
    await k.click('.arten button:has-text("Noch nicht verteilt")'); await k.wait_for_timeout(150); ok(await k.locator('.treffer:has-text("Jorun")').count()==0 and await k.locator('.treffer:has-text("Mila")').count()==1,'Filter: noch nicht verteilt'); await k.click('.arten button:has-text("Ort")'); await k.wait_for_timeout(150); ok(await k.locator('.treffer').count()==1,'Filter: zusätzlich nur Orte'); await k.click('.arten button:has-text("Ort")')
    await k.click('.treffer:has-text("Mila")'); await k.click('.treffer:has-text("Gerüchte")'); ok(await bis(k,"document.querySelector('#vorschau h2')?.textContent==='Gerüchte'"),'Vorschau zeigt die Karte')
    await k.click('.handspalte[aria-label="Worte"] .hierher'); ok(await bis(k,"document.querySelector('.handspalte[aria-label=Worte] ul').children.length===4") and await k.locator('.hierher').count()==0,'zwei Karten auf einmal verteilt'); ok(await t.locator('#matte .karte:has(h2:text-is("Mila, die Magd"))').count()==1,'liegt sofort auf dem offenen Tisch')
    await k.click('#rueck'); ok(await bis(k,"document.querySelector('.handspalte[aria-label=Worte] ul').children.length===2"),'in einem Schritt rückgängig'); await k.click('.handspalte[aria-label="Worte"] .fehlt button:has-text("Reuß")'); ok(await bis(k,"document.querySelector('.handspalte[aria-label=Worte] ul').textContent.includes('Reuß')"),'Vorschlag angenommen')
    async def ziehe(von,nach):
      await k.wait_for_timeout(500); await k.locator(von).first.scroll_into_view_if_needed(); q=await k.locator(von).first.bounding_box(); z=await k.locator(nach).bounding_box(); await k.mouse.move(q['x']+60,q['y']+12); await k.mouse.down(); await k.mouse.move(q['x']+75,q['y']+22,steps=3); await k.mouse.move(z['x']+90,z['y']+20,steps=10); await k.mouse.up(); await k.wait_for_timeout(350)
    await ziehe('.handspalte[aria-label="Worte"] .verteilkarte:has-text("Reuß")','.handspalte[aria-label="Die neue Tür"]'); r=await k.evaluate(SP); ok('Hauptmann Reuß' in r['Die neue Tür'] and 'Hauptmann Reuß' not in r['Worte'],'von Hand zu Hand gezogen')
    await ziehe('.treffer:has-text("Mila")','.handspalte[aria-label="Worte"]'); ok('Mila, die Magd' in (await k.evaluate(SP))['Worte'],'aus der Liste gezogen'); ok(await k.locator('.treffer.gewaehlt').count()==0,'Ziehen wählt nicht aus')
    await k.click('button[aria-label="Mila, die Magd aus Worte nehmen"]'); await k.wait_for_timeout(250); await k.click('.treffer:has-text("Mila")'); await k.fill('.neuehand input','Tag 2'); await k.keyboard.press('Enter'); ok(await bis(k,"document.querySelector('.handspalte[aria-label=\"Tag 2\"]')?.textContent.includes('Mila')"),'neue Hand aus der Auswahl'); 
    await k.click('.ansehen:has-text("Mila")'); await k.wait_for_timeout(150); await k.click('#vorschau button:has-text("Im Kasten bearbeiten")'); await k.wait_for_timeout(250); ok(await k.input_value('#name')=='Mila, die Magd','aus der Vorschau in die Akte'); await k.reload(); await k.wait_for_selector('#name'); ok(not await k.is_visible('#vorbereitung'),'Arbeitsweise bleibt gemerkt')
    ok(await bis(k,"document.querySelector('#stand').dataset.art==='gut'",25),'abgeglichen')
    await k.click('[data-modus=session]'); await k.wait_for_timeout(300)
    c2,i=await geraet(744,1060,has_touch=True); await i.goto(U+'kasten.html'); await i.click('[data-modus=session]'); await bis(i,"document.querySelectorAll('.handspalte').length>=3",10); await i.tap('.treffer >> nth=0'); await i.wait_for_timeout(300); await i.screenshot(path=B+'ipad.png')
    for g in (t,k,i): ok(await g.evaluate("document.documentElement.scrollWidth<=innerWidth"),'kein Querscroll '+g.url[-16:])
    ok(await i.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.closest('#vorschau')&&b.offsetHeight<43).map(b=>b.textContent)")==[],'Tippflächen ab 44 px')
    ok(not err,'keine Programmfehler '+str(err)); await b.close()
asyncio.run(main()); print('Fehler Vorbereiten:',n); raise SystemExit(n>0)
