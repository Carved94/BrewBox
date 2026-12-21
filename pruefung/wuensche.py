# Eigener Zweck, eigene Karte je Ort, Zeitleiste rollen und zuklappen. Alle Inhalte sind erfunden.
import asyncio
exec(open(__file__.replace('wuensche.py','werkstatt.py')).read().split('async def main():')[0])
D['szene/kai.md']='---\nart: szene\nname: Am Kai\nort: hafenwelt/ort/hafen.md\n---\n\n## Spielen\n'
D['plot/uhr.md']='---\nart: plot\nname: Sturmflut\nuhr: 2 | 4\n---\n'
D['plot/warte.md']='---\nart: plot\nname: Spaeter\nuhr: 4 | 4\nbedingung: irgendwann\n---\n'
D['ereignis/e.md']='---\nart: ereignis\nname: Glocke\ntag: 2\nort: hafenwelt/ort/hafen.md\n---\n'
D['plot/g1.md']='---\nart: plot\nname: Schmuggel\n---\n\n## Geheimnisse\n\n- Olga versteckt Kisten.\n- **Enthüllt:** Der Zoll ist bestochen.\n'
D['plot/g2.md']='---\nart: plot\nname: Spuk\n---\n\n## Geheimnisse\n\n- Nachts klopft es.\n'
for i in range(30): D[f'geschichte/g{i}.md']=f'---\nart: geschichte\nname: Sturm {i}\nvon: {i%3+1}\ngruppe: Gruppe {i%12}\n---\n'
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':W+p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    c=await b.new_context(viewport={'width':1422,'height':900}); c.on('weberror',lambda e:err.append(str(e.error)))
    k=await c.new_page(); await k.goto(U); await k.fill('#schluessel','gut'); await k.click('#anmeldung button'); await k.wait_for_selector('#drin:visible'); await k.goto(U+'kasten.html'); await k.wait_for_selector('#stand[data-art=gut]'); await k.wait_for_selector('.uhrleiste')
    async def auf(h): await k.evaluate(f"location.hash='{h}'"); await k.wait_for_timeout(700)
    await auf('#akte/hafenwelt/szene/kai.md'); await k.click('[data-k="wahl:Lichtblick"]'); ok(await im_repo('szene/kai.md',lambda t:'zweck: Lichtblick' in t),'Lichtblick wählbar')
    await k.wait_for_timeout(400); await k.click('[data-k="wahl:eigen"]'); await k.keyboard.type('Atempause'); await k.keyboard.press('Enter'); ok(await im_repo('szene/kai.md',lambda t:'zweck: Atempause' in t),'eigener Zweck'); await k.wait_for_timeout(500); ok(await k.locator('[data-k="wahl:Atempause"][aria-pressed=true]').count()==1,'eigener Zweck steht als Knopf da')
    await auf('#akte/hafenwelt/ort/speicher.md'); await k.click('[data-k="ortskarte:neu"]'); await k.wait_for_timeout(900); ok(await k.input_value('#name')=='Karte: Speicher','Karte für den Ort angelegt'); ok(await k.input_value('[data-k=kartevon]')==W+'ort/speicher.md','gehört zum Ort')
    await auf('#akte/hafenwelt/ort/speicher.md'); ok(await k.locator('[data-k^="ortskarte:hafenwelt"]').count()==1,'Ort zeigt seine Karte')
    await auf('#uhr'); ok(await k.locator('[data-k="u:hafenwelt/plot/uhr.md"]').count()==1 and await k.locator('[data-k="u:hafenwelt/plot/warte.md"]').count()==0,'wartende Countdowns eingeklappt')
    await k.click('[data-k="fach:wartet"]'); await k.wait_for_timeout(300); ok(await k.locator('[data-k="u:hafenwelt/plot/warte.md"]').count()==1,'aufklappbar')
    await auf('#akte/hafenwelt/plot/uhr.md'); await k.click('[data-k="Auf der Weltenuhr:nein"]'); ok(await im_repo('plot/uhr.md',lambda t:'uhrzeigen: nein' in t),'ausgeblendet gemerkt')
    await auf('#uhr'); ok(await k.locator('[data-k="u:hafenwelt/plot/uhr.md"]').count()==0 and await k.locator('[data-k="fach:weg"]').count()==1,'nicht mehr auf der Weltenuhr')
    await auf('#ablauf'); await k.click('[data-k="zz:hafenwelt/ort/hafen.md"]'); await k.wait_for_timeout(300); ok('Glocke' not in await k.inner_text('.ablauf tbody'),'Zeile zugeklappt')
    await auf('#sammlung/plot'); liste="document.querySelector('.geheimfilter').nextElementSibling.textContent"; t=await k.evaluate(liste); ok('Kisten' in t and 'klopft' in t and 'Zoll' not in t,'nur offene Geheimnisse')
    await k.select_option('[data-k=geheimfilter]',W+'person/olga.md'); await k.wait_for_timeout(400); t=await k.evaluate(liste); ok('Kisten' in t and 'klopft' not in t,'nach genannter Person gefiltert')
    await k.click('[data-k=geheimauch]'); await k.select_option('[data-k=geheimfilter]',W+'plot/g1.md'); await k.wait_for_timeout(400); ok('Zoll' in await k.evaluate(liste),'enthüllte auf Wunsch')
    await auf('#geschichte'); await k.wait_for_selector('.zlrolle'); lage="(()=>{const r=document.querySelector('.zlrolle');return [r.scrollTop,r.scrollHeight,r.clientHeight]})()"; vor=await k.evaluate(lage); ok(vor[1]>vor[2],'Leiste ist länger als das Bild '+str(vor))
    bx=await k.locator('.zlrolle').bounding_box(); await k.mouse.move(bx['x']+bx['width']/2,bx['y']+bx['height']/2); await k.mouse.wheel(0,400); await k.wait_for_timeout(300); ok((await k.evaluate(lage))[0]>0,'Mausrad rollt')
    await k.evaluate("document.querySelector('.zlrolle').scrollTop=0"); await k.click('[data-k="zk:Gruppe 0"]'); await k.wait_for_timeout(300); ok(await k.locator('[data-k="zk:Gruppe 0"][aria-expanded=false]').count()==1 and (await k.evaluate(lage))[1]<vor[1],'Gruppe zugeklappt')
    await k.screenshot(path=B+'zeitleiste.png')
    ok(not err,'keine Fehler im Browser '+str(err)); await b.close()
  print('Fehler:',n); raise SystemExit(n)
asyncio.run(main())
