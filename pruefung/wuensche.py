# Eigener Zweck, eigene Karte je Ort, Zeitleiste rollen und zuklappen. Alle Inhalte sind erfunden.
import asyncio
exec(open(__file__.replace('wuensche.py','werkstatt.py')).read().split('async def main():')[0])
D['szene/kai.md']='---\nart: szene\nname: Am Kai\nort: hafenwelt/ort/hafen.md\n---\n\n## Spielen\n'
D['plot/uhr.md']='---\nart: plot\nname: Sturmflut\nuhr: 2 | 4\n---\n'
D['plot/warte.md']='---\nart: plot\nname: Spaeter\nuhr: 4 | 4\nbedingung: irgendwann\n---\n'
D['ereignis/e.md']='---\nart: ereignis\nname: Glocke\ntag: 2\nort: hafenwelt/ort/hafen.md\n---\n'
D['plot/g1.md']='---\nart: plot\nname: Schmuggel\n---\n\n## Geheimnisse\n\n- Olga versteckt Kisten.\n- **Enthüllt:** Der Zoll ist bestochen.\n'
D['plot/g2.md']='---\nart: plot\nname: Spuk\n---\n\n## Geheimnisse\n\n- Nachts klopft es.\n'
D['ereignis/vm.md']='---\nart: ereignis\nname: Abend am Kai\ntag: -3\nstand: passiert\n---\n\n## Geheimnisse\n\n- Olga weiß nichts davon\n'
D['ereignis/h0.md']='---\nart: ereignis\nname: Heutiges\ntag: 1\nstufe: 0\n---\n'
for i in range(6): D[f'ereignis/v{i}.md']=f'---\nart: ereignis\nname: Vorfall {i}\ntag: 1\nstufe: 0\nstand: passiert\n---\n'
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
    await auf('#ablauf'); await k.click('[data-k="zz:hafenwelt/ort/hafen.md"]'); await k.wait_for_timeout(300); ok('Glocke' not in await k.inner_text('.ablauf') and await k.locator('.zugeklappt button').count()==1,'zugeklappte Zeile verschwindet ganz'); await k.click('.zugeklappt button'); await k.wait_for_timeout(300); ok('Glocke' in await k.inner_text('.ablauf tbody'),'und kommt wieder')
    await k.click('[data-k="voraus:0"]'); await k.wait_for_timeout(300); ok('Glocke' not in await k.inner_text('.ablauf'),'nur heute'); await k.fill('[data-k=voraustage]','1'); await k.press('[data-k=voraustage]','Enter'); await k.wait_for_timeout(400); ok('Glocke' in await k.inner_text('.ablauf'),'nächste 1 Tage')
    # Weltenuhr: ohne Countdown hierher holen, abhaken und zurück
    await auf('#uhr'); await k.select_option('[data-k=uhrholen]',W+'plot/g1.md'); ok(await im_repo('plot/g1.md',lambda t:'uhrzeigen: ja' in t),'ohne Countdown hergeholt'); await k.wait_for_timeout(500); ok(await k.locator('[data-k="u:hafenwelt/plot/g1.md"]').count()==1,'steht unter Läuft gerade'); await k.click('[data-k="ux:hafenwelt/plot/g1.md"]'); ok(await im_repo('plot/g1.md',lambda t:'uhrzeigen' not in t),'wieder weg')
    ok(await k.locator('.stehtan .haupt, .stehtan [aria-pressed=true]').count()==0,'nichts sieht vorausgewählt aus'); await k.click('.steht:has-text("Heutiges") button:has-text("Ist passiert")'); ok(await im_repo('ereignis/h0.md',lambda t:'stand: passiert' in t),'abgehakt'); await k.wait_for_timeout(500); await k.screenshot(path=B+'weltenuhr.png'); await k.click('[data-k="offen:hafenwelt/ereignis/h0.md"]'); ok(await im_repo('ereignis/h0.md',lambda t:'stand' not in t),'doch offen'); await k.wait_for_timeout(500); ok(await k.locator('.steht:has-text("Heutiges")').count()==1,'steht wieder an')
    # Zeitleiste: viele am selben Tag
    await auf('#geschichte'); await k.click('[data-k=zlheute]'); await k.wait_for_timeout(300); await k.click('.haufen[data-k^="zl:hhafenwelt/ereignis/"]'); await k.wait_for_timeout(200)
    await k.click('.zlseite [data-k="zbu:hafenwelt/ereignis/v3.md"]'); await k.wait_for_timeout(200); ok('Vorfall 3' in await k.inner_text('.zlseite h2'),'Ereignis aus dem Bündel gewählt'); await k.screenshot(path=B+'buendel.png'); await k.click('[data-k=zlbuendel]'); await k.wait_for_timeout(200); ok(await k.locator('.zlbuendel .treffer').count()>3,'zurück zur Liste'); await k.click('[data-k=zlzu]')
    await auf('#sammlung/plot'); liste="[...document.querySelectorAll('.geheimteil .listen')].map(x=>x.textContent).join(' ')"; t=await k.evaluate(liste); ok('Kisten' in t and 'klopft' in t and 'Zoll' not in t,'nur offene Geheimnisse')
    await k.select_option('[data-k=geheimfilter]',W+'person/olga.md'); await k.wait_for_timeout(400); t=await k.evaluate(liste); ok('Kisten' in t and 'klopft' not in t,'nach genannter Person gefiltert'); ok('weiß nichts' not in await k.inner_text('.geheimteil') and await k.locator('[data-k=geheimvermerke]').count()==1,'Vermerke an Ereignissen im eigenen Fach')
    await k.click('[data-k=geheimauch]'); await k.select_option('[data-k=geheimfilter]',W+'plot/g1.md'); await k.wait_for_timeout(400); ok('Zoll' in await k.evaluate(liste),'enthüllte auf Wunsch')
    await k.select_option('[data-k=geheimfilter]',W+'person/till.md') if await k.locator('[data-k=geheimfilter] option[value$="till.md"]').count() else None; await k.select_option('[data-k=geheimfilter]',''); await k.click('[data-k=geheimwort]'); await k.keyboard.type('klopf'); t=await k.evaluate(liste); ok('klopft' in t and 'Kisten' not in t and await k.input_value('[data-k=geheimwort]')=='klopf','Wortsuche, der Strich bleibt im Feld'); await k.fill('[data-k=geheimwort]','')
    await k.select_option('[data-k=geheimfilter]',W+'person/olga.md'); await k.evaluate("document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"); await k.select_option('[data-k=geheimfilter]',W+'plot/g2.md'); ok('klopft' in await k.evaluate(liste),'Filter wirkt sofort, auch wenn das Loslassen der Maus verloren geht'); await k.screenshot(path=B+'geheim.png')
    await auf('#geschichte'); await k.wait_for_selector('.zlrolle'); lage="(()=>{const r=document.querySelector('.zlrolle');return [r.scrollTop,r.scrollHeight,r.clientHeight]})()"; vor=await k.evaluate(lage); ok(vor[1]>vor[2],'Leiste ist länger als das Bild '+str(vor))
    bx=await k.locator('.zlrolle').bounding_box(); await k.mouse.move(bx['x']+bx['width']/2,bx['y']+bx['height']/2); await k.mouse.wheel(0,400); await k.wait_for_timeout(300); ok((await k.evaluate(lage))[0]>0,'Mausrad rollt')
    await k.evaluate("document.querySelector('.zlrolle').scrollTop=0"); await k.click('[data-k="zk:Gruppe 0"]'); await k.wait_for_timeout(300); ok(await k.locator('[data-k="zk:Gruppe 0"][aria-expanded=false]').count()==1 and (await k.evaluate(lage))[1]<vor[1],'Gruppe zugeklappt')
    await k.screenshot(path=B+'zeitleiste.png')
    ok(not err,'keine Fehler im Browser '+str(err)); await b.close()
  print('Fehler:',n); raise SystemExit(n)
asyncio.run(main())
