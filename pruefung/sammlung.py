# Ordner in Sammlungen und eigene Sammlungen: anlegen, füllen, ziehen, umbenennen, auflösen. Alle Inhalte sind erfunden.
import asyncio,json,urllib.request,time
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/sa_'; n=0; W='hafenwelt/'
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
async def repo_bis(f,t=80):
  e=time.time()+t
  while time.time()<e:
    if f(repo()): return True
    await asyncio.sleep(.1)
  return False
PL=lambda i: W+f'plot/p{i:02d}.md'
D={PL(i):f'---\nart: plot\nname: Faden {i:02d}\nab: {"läuft von allein" if i%2 else "wartet"}\n---\n\n## Auslöser\n\nEtwas geschieht.\n' for i in range(1,31)}
D|={W+'person/olga.md':'---\nart: person\nname: Olga Brenn\n---\n\nStimme: rau\n',W+'notiz/idee.md':'---\nart: notiz\nname: Idee mit dem Boot\nort: hafenwelt/ort/h.md\n---\n\nNachts.\n',W+'ort/h.md':'---\nart: ort\nname: Der Hafen\n---\n'}
for i in range(1,4): D[W+f'vorschlag/v{i}.md']=f'---\nart: vorschlag\nname: Neu {i}\nziel: {W}plot/neu{i}.md\nauftrag: \nbegruendung: Aus dem alten Heft.\n---\n\n\n=== NEU ===\n---\nart: plot\nname: Neu {i}\n---\n\n## Auslöser\n\nEs klopft.\n'
D[W+'vorschlag/v4.md']=f'---\nart: vorschlag\nname: Altes Heft\nziel: {W}sammlung/heft.md\nauftrag: \nbegruendung: Aus dem alten Heft.\n---\n\n\n=== NEU ===\n---\nart: sammlung\nname: Altes Heft\n---\n\n## Vorn\n- {W}plot/neu1.md\n- {W}plot/neu2.md\n'
O=W+'sammlung/ordner-plot.md'
F="(Object.fromEntries([...document.querySelectorAll('#mitte .fach')].map(f=>[f.dataset.fach,f.querySelectorAll('.treffer').length])))"
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); await t.goto(U+'kasten.html#sammlung/plot'); await t.wait_for_selector('#stand[data-art=gut]'); await t.wait_for_selector('#mitte .treffer'); return c,t
    c,k=await geraet(1500,950); T=lambda i: k.locator(f'#mitte .treffer[data-pfad="{PL(i)}"]')
    ok(await k.locator('#mitte .treffer').count()==30 and await k.locator('.fach').count()==0,'ohne Ordner sieht die Liste aus wie immer')
    # ---- Ordner in Plots ----
    await k.click('[data-k=ordnen]'); await T(1).click(); await T(2).click(); await T(3).click(); ok(await bis(k,"document.querySelector('.fachziele')?.textContent.includes('3 gewählt')"),'drei gewählt'); await k.click('[data-k=nachneu]')
    ok(await bis(k,"document.activeElement?.matches?.('.fachname')"),'neuer Ordner, der Name ist gleich zu tippen'); await k.keyboard.type('Figuren'); await k.keyboard.press('Enter'); ok(await repo_bis(lambda r:'## Figuren\n- '+PL(1) in r.get(O,'') and 'von: plot' in r[O]),'Ordner steht in einer eigenen Datei'); ok(all(repo()[PL(i)]==D[PL(i)] for i in (1,2,3)),'die Plots selbst bleiben unberührt')
    await k.click('[data-k=neuerordner]'); await bis(k,"document.activeElement?.matches?.('.fachname')"); await k.keyboard.type('Lang | fristig'); await k.keyboard.press('Enter'); ok(await repo_bis(lambda r:'## Lang fristig' in r[O]),'Sonderzeichen stören nicht'); ok(await bis(k,f"JSON.stringify({F})==='{{\"Figuren\":3,\"Lang fristig\":0,\"\":27}}'"),'drei, keiner, Rest ohne Ordner')
    await T(8).click(); await T(9).click(); await bis(k,"document.querySelectorAll('#mitte .treffer.gewaehlt').length===2"); await k.wait_for_timeout(250); a=await T(9).bounding_box(); z=await k.locator('[data-fach="Lang fristig"]').bounding_box()
    await k.mouse.move(a['x']+60,a['y']+15); await k.mouse.down(); await k.mouse.move(a['x']+80,a['y']+30,steps=4); await k.mouse.move(z['x']+200,z['y']+20,steps=10); ok(await k.locator('.fach.ziel').count()==1,'das Ziel leuchtet'); await k.mouse.up(); ok(await bis(k,f"{F}['Lang fristig']===2"),'gezogen: alles Gewählte kommt mit')
    await k.click('[data-k="fh:Lang fristig"]'); ok(await repo_bis(lambda r:r[O].index('Lang fristig')<r[O].index('Figuren')),'Reihenfolge der Ordner'); await k.screenshot(path=B+'ordnen.png'); await k.click('[data-k=ordnen]')
    await k.click('[data-k="ff:Figuren"]'); ok(await bis(k,"!document.querySelector('[data-fach=Figuren] .treffer')"),'zugeklappt'); await k.reload(); await k.wait_for_selector('.fach'); ok(await k.locator('[data-fach=Figuren] .treffer').count()==0,'und bleibt es nach dem Neuladen'); await k.click('[data-k="ff:Figuren"]')
    await k.click('[data-k="f:ab:wartet"]'); ok(await bis(k,f"{F}['Figuren']===1&&{F}['Lang fristig']===1"),'Filter und Ordner zusammen'); await k.click('[data-k="f:ab:wartet"]')
    await k.click('[data-k="fp:Figuren"]'); await k.keyboard.type('Ganz neuer Faden'); await k.click('.fachwahl .chips button:has-text("Plot")'); ok(await repo_bis(lambda r:any('name: Ganz neuer Faden' in v and 'art: plot' in v for v in r.values())),'neu angelegt, ohne die Liste zu verlassen'); ok(await bis(k,f"{F}['Figuren']===4") and await k.locator('.neukarte').count()==1,'liegt im Ordner, das Fenster bleibt für den nächsten'); await k.keyboard.press('Escape')
    await k.click('[data-k=ordnen]'); await k.click('[data-k="fl:Figuren"]'); ok(await bis(k,"!document.querySelector('[data-fach=Figuren]')"),'aufgelöst'); await k.click('#rueck'); ok(await bis(k,f"{F}['Figuren']===4"),'Rückgängig'); await k.click('[data-k=ordnen]'); await k.screenshot(path=B+'plots.png')
    # ---- Eigene Sammlung ----
    await k.click('#welt button:has-text("+ Neue Sammlung")'); ok(await bis(k,"document.activeElement?.matches?.('.sammlungsname')"),'neue Sammlung, Name gleich zu tippen'); await k.keyboard.type('Dossier'); await k.keyboard.press('Enter'); ok(await bis(k,"[...document.querySelectorAll('#welt button')].some(x=>x.textContent.includes('Dossier'))"),'steht links')
    S=lambda r: next((v for q,v in r.items() if q.startswith(W+'sammlung/') and 'name: Dossier' in v),'')
    await k.click('[data-k=aufnehmen]'); await k.keyboard.type('olga'); await k.keyboard.press('Enter'); await bis(k,"document.querySelector('.neukarte input').value===''"); await k.keyboard.type('boot'); await k.keyboard.press('Enter'); ok(await repo_bis(lambda r:'person/olga.md' in S(r) and 'notiz/idee.md' in S(r)),'Person und Notiz nebeneinander'); await k.keyboard.press('Escape')
    await k.goto(U+'kasten.html#akte/'+PL(1)); await k.wait_for_selector('[data-k=insfach]'); ok('Plots und Geheimnisse: Figuren' in await k.inner_text('.fachorte'),'die Akte sagt, wo sie liegt'); await k.select_option('[data-k=insfach]',label='ohne Ordner'); ok(await repo_bis(lambda r:PL(1) in S(r)),'aus der Akte in die Sammlung'); ok(PL(1) in repo()[O],'und sie bleibt im Ordner der Plots')
    await k.click('.fachorte button:has-text("Dossier")'); ok(await bis(k,"document.querySelectorAll('#mitte .treffer').length===3"),'alle drei Arten in einer Liste'); await k.screenshot(path=B+'eigene.png')
    await k.click('[data-k=ordnen]'); await T(1).click(); await k.click('[data-k=herausnehmen]'); ok(await bis(k,"document.querySelectorAll('#mitte .treffer').length===2") and PL(1) in repo(),'herausgenommen, der Plot bleibt'); await k.click('[data-k=sammlungweg]'); ok(await bis(k,"![...document.querySelectorAll('#welt button')].some(x=>x.textContent.includes('Dossier'))"),'Sammlung gelöscht'); ok(await repo_bis(lambda r:'papierkorb' in S(r)) and 'papierkorb' not in repo()[W+'person/olga.md'],'ihre Einträge nicht')
    ok(not any('sammlung/' in x for x in await k.evaluate("[...document.querySelectorAll('#mitte .treffer')].map(x=>x.dataset.pfad)")),'Arbeitsdateien stehen nicht unter „Alle Einträge“')
    # ---- Vergangenes steht in der Reihenfolge, in der es geschah ----
    for x,v in (('Anfang','-20/10/5'),('Mitte','-20/11'),('Schluss','-3')): put('/_set',{'p':W+f'geschichte/{x}.md','t':f'---\nart: geschichte\nname: {dict(Anfang="Zorn",Mitte="Mut",Schluss="Angst")[x]}\nvon: {v}\n---\n'})
    put('/_set',{'p':W+'sammlung/alt.md','t':f'---\nart: sammlung\nname: Altes\n---\n\n## Damals\n- {W}geschichte/Schluss.md\n- {W}geschichte/Mitte.md\n- {W}geschichte/Anfang.md\n'})
    await k.goto(U+'kasten.html#eigene/'+W+'sammlung/alt.md'); await k.reload(); ok(await bis(k,"[...document.querySelectorAll('[data-fach=Damals] .treffer')].map(x=>x.dataset.pfad.split('/').pop()).join()==='Anfang.md,Mitte.md,Schluss.md'"),'Vergangenes nach der Zeit geordnet, nicht nach dem Namen')
    # ---- Viele Vorschläge auf einmal ----
    await k.goto(U+'kasten.html#sammlung/review'); await k.wait_for_selector('[data-k=alleneuen]'); ok('Ordner: Vorn. Einträge: 2.' in await k.inner_text('.auftraege'),'Sammlung als Vorschlag ist lesbar'); await k.click('[data-k=alleneuen]'); ok(await repo_bis(lambda r:all(W+f'plot/neu{i}.md' in r for i in (1,2,3)) and W+'sammlung/heft.md' in r and 'papierkorb' in r[W+'vorschlag/v4.md']),'alle neuen mit einem Tipp'); await k.click('#welt button:has-text("Altes Heft")'); ok(await bis(k,f"{F}['Vorn']===2"),'und richtig einsortiert')
    # ---- Finger ----
    c2,i=await geraet(744,1133,has_touch=True); await i.wait_for_selector('.fach'); await i.tap('[data-k=ordnen]'); await i.locator(f'#mitte .treffer[data-pfad="{PL(20)}"]').tap(); await i.locator('.fachziele [data-k="nach:Figuren"]').tap(); ok(await repo_bis(lambda r:PL(20) in r[O]),'Tablet: antippen und ablegen'); ok(await i.evaluate("[...document.querySelectorAll('#mitte button,#mitte input,#mitte select')].filter(b=>b.offsetParent&&b.offsetHeight<43).map(b=>b.textContent||b.className)")==[],'Tippflächen ab 44 px'); ok(await i.evaluate("document.documentElement.scrollWidth<=innerWidth"),'kein Querscroll'); await i.screenshot(path=B+'tablet.png')
    ok(not err,'keine Fehler im Programm '+str(err[:2])); await b.close()
  print('Fehler:',n)
asyncio.run(main()); raise SystemExit(n>0)
