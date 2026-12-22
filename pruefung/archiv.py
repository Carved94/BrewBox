# Archiv für Playmats und Hände, Effekte auf Spielercharakteren, kein Neuzeichnen im zweiten Fenster. Alle Inhalte sind erfunden.
import asyncio,json,urllib.request,time
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/ar_'; n=0; W='hafenwelt/'; S='regelwerk/statblock/'
def put(w,d): urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8902'+w,json.dumps(d).encode(),method='PUT'))
def repo(): return json.load(urllib.request.urlopen('http://127.0.0.1:8902/_r'))
def ok(b,t):
  global n; print('OK ' if b else 'FEHLER',t,flush=True); n+=not b
async def bis(pg,js,t=8):
  e=time.time()+t
  while time.time()<e:
    if await pg.evaluate(js): return True
    await asyncio.sleep(.04)
  return False
async def repo_bis(f,t=20):
  e=time.time()+t
  while time.time()<e:
    if f(repo()): return True
    await asyncio.sleep(.1)
  return False
P=lambda x: W+f'person/{x}.md'
H=lambda name,*z: f'---\nart: hand\nname: {name}\n---\n\n## Spalte 1\n'+'\n'.join('- '+x for x in z)
D={P(k):f'---\nart: person\nname: {v}\n---\n\nStimme: leise\n\n## Auf einen Blick\n\n{v} wartet.\n' for k,v in (('alma','Alma Torf'),('bert','Bert Korn'))}
D|={W+'sc/mira.md':'---\nart: sc\nname: Mira Dorn\n---\n\nAusweichen: 12\nSchwellen: 7 / 14\n',W+'sc/kor.md':'---\nart: sc\nname: Kor Asch\n---\n',W+'sc/alt.md':'---\nart: sc\nname: Die Verstorbene\nzustand: verstorben\n---\n',
 S+'krabbe.md':'---\nart: statblock\nname: Strandkrabbe\nrang: 1\ntyp: Standard\n---\n\nSG: 11\nSchwellen: 4 / 8\nTreffer: 5\nStress: 2\nAngriff: +1\n\n## Fähigkeiten\n\n### Stachel | Aktion\n\nDas Ziel ist *Vergiftet* und *Verwundbar*. *Vergiftete* Ziele husten. Danach *Verstecken* sie sich.\n',
 S+'nix.md':'---\nart: statblock\nname: Nixe\nrang: 1\ntyp: Solo\nphase2: '+S+'nix2.md\n---\n\nSG: 12\nSchwellen: 5 / 9\nTreffer: 4\nStress: 3\nAngriff: +1\n\n## Fähigkeiten\n\n### Hieb | Aktion\n\nSchlägt zu.\n',S+'nix2.md':'---\nart: statblock\nname: Nixe, erzürnt\nrang: 1\ntyp: Solo\n---\n\nSG: 14\nSchwellen: 7 / 12\nTreffer: 6\nStress: 3\nAngriff: +3\n\n## Fähigkeiten\n\n### Sturmflut | Aktion\n\nAlles wankt.\n',
 W+'encounter/turm.md':f'---\nart: encounter\nname: Kampf im Turm\nsc: 4\nstufe: 1\n---\n\n## Gruppen\n\n### Oben\n- {S}nix.md | Nixe |  | n1\n',
 W+'encounter/mole.md':f'---\nart: encounter\nname: Kampf an der Mole\nsc: 4\nstufe: 1\n---\n\n## Gruppen\n\n### Am Wasser\n- {S}krabbe.md | Krabbe 1 |  | a1\n',
 W+'hand/eins.md':H('Markt',W+'encounter/mole.md',P('alma'),P('bert')).replace('name: Markt\n',f'name: Markt\nbuendel: {P("alma")}, {P("bert")}\n'),W+'hand/zwei.md':H('Keller',P('alma'),W+'encounter/turm.md'),W+'hand/drei.md':H('Turm',P('bert')),
 W+'playmat/a.md':f'---\nart: playmat\nname: Abend eins\n---\n\n- {W}hand/eins.md\n- {W}hand/zwei.md',W+'playmat/b.md':f'---\nart: playmat\nname: Abend zwei\n---\n\n- {W}hand/zwei.md\n- {W}hand/drei.md'}
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    c=await b.new_context(viewport={'width':1920,'height':1080}); c.on('weberror',lambda e:err.append(str(e.error)))
    t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); await t.goto(U+'spieltisch.html'); await t.wait_for_selector('#stand[data-art=gut]')
    # ---- Zweites Fenster bleibt ruhig ----
    await t.click('.oeffne:has-text("Markt")'); await t.wait_for_selector('#matte .hinten'); k=await c.new_page(); Z="()=>{window.__z=0;window.__b??=new MutationObserver(l=>{for(const m of l)__z+=m.addedNodes.length});__b.observe(document.querySelector('#werkstatt'),{childList:true,subtree:true})}"
    for ziel in ('#akte/'+P('alma'),'#sammlung/druck','#sammlung/netz'):
      await k.goto(U+'kasten.html'+ziel); await k.reload(); await k.wait_for_selector('#stand[data-art=gut]'); await k.wait_for_timeout(1500); await k.evaluate(Z)
      await t.click('#matte .hinten'); await k.wait_for_timeout(400); await t.click('#furchtdazu'); await k.wait_for_timeout(1200); z=await k.evaluate('__z'); ok(z==0,f'Reiter und Furcht am Tisch: Kasten zeichnet nicht neu ({ziel[:14]}, {z})')
    await k.goto(U+'kasten.html#akte/'+P('alma')); await k.wait_for_selector('#name'); await k.evaluate(Z); put('/_set',{'p':P('alma'),'t':D[P('alma')].replace('leise','schrill')}); await k.click('#stand'); ok(await bis(k,"document.querySelector('#mitte').innerText.includes('schrill')"),'geänderte Texte kommen weiter an')
    await k.reload(); await k.wait_for_selector('#name'); await k.wait_for_timeout(1500); await t.click('.zeilenkarte:has-text("Kampf im Turm")'); await k.wait_for_timeout(800); await k.evaluate(Z); await t.click('.karte:has-text("Kampf im Turm") [data-k=weg]'); await k.wait_for_timeout(1200); z=await k.evaluate('__z'); ok(z<=2,f'Zurücklegen am Tisch: Kasten bleibt ruhig ({z})')
    # ---- Effekte ----
    await t.click('.kampfauf'); await t.wait_for_selector('.scfeld'); ok(await t.locator('.scfeld').count()==2,'nur wer noch dabei ist'); m=t.locator('.scfeld:has-text("Mira")'); q=t.locator('.scfeld:has-text("Kor Asch")'); ok('Ausweichen 12' in await m.inner_text(),'Werte stehen dabei')
    await m.locator('button:has-text("Verwundbar")').click(); ok(await bis(t,"document.querySelector('.scfeld.betroffen [aria-pressed=true]')?.textContent==='Verwundbar'"),'ein Tipp: Verwundbar')
    await m.locator('[aria-haspopup]').click(); ok(await t.locator('.effektwahl').all_inner_texts()==['Vergiftet'],'Vorschlag kommt aus dem Text der Gegner, gebeugte Formen nicht'); await t.click('.effektwahl'); ok(await bis(t,"[...document.querySelectorAll('.effekt')].some(x=>x.textContent.includes('Vergiftet'))"),'übernommen')
    await q.locator('[aria-haspopup]').click(); await t.keyboard.type('Brennt, 2 Runden = 50 %'); await t.evaluate("new BroadcastChannel('brewbox').postMessage({art:'tisch'})"); await t.wait_for_timeout(250); ok(await t.input_value('.effektform input')=='Brennt, 2 Runden = 50 %','Getipptes übersteht das Neuzeichnen'); await t.keyboard.press('Enter'); ok(await bis(t,"document.querySelectorAll('.effekt').length===2"),'eigener Effekt'); await t.screenshot(path=B+'effekte.png')
    ok(await repo_bis(lambda r:'kampf:'+W+'sc/kor.md#' in r.get(W+'abend/jetzt.md','') and 'e=Vergiftet' in r.get(W+'abend/jetzt.md','')),'gilt auf allen Geräten'); ok(repo()[W+'sc/mira.md']==D[W+'sc/mira.md'],'die Akte bleibt unberührt')
    await t.reload(); await t.wait_for_selector('.karte'); await t.click('.kampfauf'); await t.wait_for_selector('.scfeld'); ok('Brennt, 2 Runden = 50 %' in await q.inner_text(),'Sonderzeichen überstehen das Neuladen')
    await q.locator('.effekt').click(); ok(await bis(t,"document.querySelectorAll('.effekt').length===1"),'antippen hebt auf'); await t.click('#rueck') if await t.is_visible('#rueck') else await t.evaluate("document.querySelector('#rueck').click()"); ok(await bis(t,"document.querySelectorAll('.effekt').length===2"),'Rückgängig')
    await t.click('[data-k=kneu]'); await t.click('[data-k=kneu]'); ok(await bis(t,"!document.querySelector('.effekt,.betroffen')"),'„Neu beginnen“ räumt auch die Gruppe'); await t.click('[data-k=zurueck]')
    # ---- Phasen ansehen und zurück ----
    await t.click('.zeilenkarte:has-text("Kampf im Turm")'); await t.click('.karte:has-text("Kampf im Turm") .kampfauf'); await t.wait_for_selector('.kampftafel .phasenwahl'); G=t.locator('.kampftafel .gegner'); ok(await G.locator('.phasenwahl button').all_text_contents()==['Phase 1 läuft','Phase 2'],'beide Phasen zur Wahl')
    await G.locator('[aria-label="Treffer 2"]').click(); await t.wait_for_timeout(200); await t.click('.phasenwahl button:has-text("Phase 2")'); x=await G.inner_text(); ok('Sturmflut' in x and 'Hieb' not in x and await G.locator('.spur').count()==0,'Phase 2 nur ansehen'); ok('ph=' not in repo().get(W+'abend/jetzt.md',''),'der Kampf läuft in Phase 1 weiter')
    await t.evaluate("new BroadcastChannel('brewbox').postMessage({art:'tisch'})"); await t.locator('.gzeile [aria-label="Stress 1"]').click(); await t.wait_for_timeout(300); ok('Sturmflut' in await G.inner_text(),'die Ansicht bleibt, auch wenn links gezählt wird'); await t.screenshot(path=B+'phase.png')
    await t.click('.phasenwechsel'); ok(await bis(t,"document.querySelector('.kampftafel .phasenwahl [aria-pressed=true]').textContent==='Phase 2 läuft'&&document.querySelectorAll('.kampftafel .voll').length===0"),'gewechselt, Treffer beginnen neu'); await G.locator('[aria-label="Treffer 1"]').click(); await t.wait_for_timeout(200)
    await t.click('.phasenwahl button:has-text("Phase 1")'); await t.click('.phasenwechsel:has-text("Zurück auf Phase 1")'); ok(await bis(t,"document.querySelectorAll('.kampftafel .spur.tp .voll').length===2&&document.querySelectorAll('.kampftafel .spur.st .voll').length===1"),'zurück in Phase 1, Treffer und Stress wie vorher'); await t.evaluate("document.querySelector('#rueck').click()"); ok(await bis(t,"document.querySelector('.kampftafel .phasenwahl [aria-pressed=true]').textContent==='Phase 2 läuft'&&document.querySelectorAll('.kampftafel .spur.tp .voll').length===1"),'Rückgängig'); await t.click('[data-k=zurueck]'); await t.click('.karte:has-text("Kampf im Turm") [data-k=weg]')
    # ---- Archiv ----
    M="[...document.querySelectorAll('#leiste select option')].map(x=>x.textContent)"
    ok(await t.evaluate(M)==['Abend eins','Abend zwei','Alle Hände','Neue Playmat …'],'ohne Archiv kein Eintrag dafür'); await t.click('#leiste button:has-text("Bearbeiten")'); await t.click('button:has-text("Playmat ins Archiv")')
    ok(await bis(t,f"JSON.stringify({M})===JSON.stringify(['Abend zwei','Alle Hände','Neue Playmat …','Archiv …'])"),'Playmat weg, Archiv da'); ok(await repo_bis(lambda r:'archiv: ' in r[W+'playmat/a.md'] and 'archiv: ' in r[W+'hand/eins.md']),'ihre Hand geht mit'); ok('archiv' not in repo()[W+'hand/zwei.md'],'was eine andere Playmat braucht, bleibt'); ok(await bis(t,"!document.querySelector('#matte .karte')"),'und liegt nicht mehr auf dem Tisch')
    await t.select_option('#leiste select','*'); ok(await bis(t,"[...document.querySelectorAll('#leiste .stapel:not([hidden]) input')].map(x=>x.value).join()==='Keller,Turm'"),'„Alle Hände“ ist aufgeräumt'); await t.select_option('#leiste select','archiv'); await t.wait_for_selector('.archiv li'); await t.screenshot(path=B+'archiv.png'); await t.click('.archiv li:has-text("Abend eins") button')
    ok(await repo_bis(lambda r:r[W+'playmat/a.md'].strip()==D[W+'playmat/a.md'].strip() and r[W+'hand/eins.md'].strip()==D[W+'hand/eins.md'].strip()),'zurückgeholt, Wort für Wort wie vorher'); ok(await bis(t,"document.querySelector('#leiste select').selectedOptions[0].textContent==='Abend eins'"),'und gleich gewählt')
    await t.click('[aria-label="Markt ins Archiv"]'); ok(await repo_bis(lambda r:'archiv: ' in r[W+'hand/eins.md']),'einzelne Hand'); ok(await bis(t,"!document.querySelector('#leiste .stapel:not([hidden]) [aria-label=\"Markt ins Archiv\"]')"),'aus der Leiste'); await t.fill('.playmatname','Abend 1'); await t.keyboard.press('Tab'); ok(await repo_bis(lambda r:'name: Abend 1' in r[W+'playmat/a.md'] and 'hand/eins.md' in r[W+'playmat/a.md']),'ihr Platz in der Playmat bleibt gemerkt')
    await t.evaluate("document.querySelector('#rueck').click()"); await t.evaluate("document.querySelector('#rueck').click()"); ok(await repo_bis(lambda r:'archiv' not in r[W+'hand/eins.md']),'Rückgängig')
    await k.goto(U+'kasten.html'); await k.click('[data-modus=session]'); await k.wait_for_selector('.brettkopf button:has-text("Ins Archiv")'); await k.click('.brettkopf button:has-text("Ins Archiv")'); # Wird die Seite mitten im Hochladen verlassen und steht dort dann wieder die vorige Fassung, wartet der Abgleich seine Schonfrist von 60 s ab.
    ok(await repo_bis(lambda r:'archiv: ' in r[W+'playmat/a.md'],80),'auch beim Vorbereiten'); await k.select_option('.brettkopf select','archiv'); await k.click('.archiv li:has-text("Abend") button'); ok(await repo_bis(lambda r:'archiv: ' not in r[W+'playmat/a.md']),'und zurück')
    await t.bring_to_front(); await t.reload(); await t.wait_for_selector('.oeffne'); await t.evaluate("document.querySelector('#nachtragknopf').click()"); await t.wait_for_selector('[data-k=narchiv]'); await t.check('[data-k=narchiv]'); await t.click('.nachfuss .haupt'); await t.click('.nachfuss .haupt'); ok(await repo_bis(lambda r:'archiv: ' in r[W+'playmat/a.md'] and any('/protokoll/' in x for x in r),150),'nach dem Abend mit einem Haken')
    ok(not err,'keine Fehler im Programm '+str(err[:2])); await b.close()
  print('Fehler:',n)
asyncio.run(main()); raise SystemExit(n>0)
