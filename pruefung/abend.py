# Laufender Abend auf zwei Geräten, Furcht, Teleprompter, Nachtrag, Skript-Bausteine. Alle Inhalte sind erfunden.
import asyncio,json,urllib.request,time
from playwright.async_api import async_playwright
U='http://127.0.0.1:8901/'; B='/tmp/brewbox-pruefung/ab_'; n=0; W='hafenwelt/'; J=W+'abend/jetzt.md'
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
async def repo_bis(f,t=25):
  e=time.time()+t
  while time.time()<e:
    if f(repo()): return True
    await asyncio.sleep(.1)
  print(repo().get(J)); return False
SK='---\nart: skript\nname: Nebelrede\nvarianten: Er lebt | Er ist tot\n---\n\n## Anfang\n\n**OLGA**\n\nDer Nebel kommt.\n\n**⏸ Pause**\n\n::: Er lebt\nWir warten.\n:::\n\n::: Er ist tot\nWir warten nicht.\n\n> *Leise.*\n:::\n\n==Das Meer behält.==\n\n'+'\n\n'.join(f'Zeile {i} der langen Rede über das Meer.' for i in range(40))+'\n\n---\n\nNie lachen.\n'
D={'person/olga.md':'---\nart: person\nname: Olga Brenn\n---\n\nStimme: rau\n\n## Geheimnisse\n\n- Kann nicht schwimmen.\n- Hat den Schlüssel.\n\n## Chronik\n\n- Altes.\n','person/till.md':'---\nart: person\nname: Till Harms\n---\n',
 'szene/sturm.md':'---\nart: szene\nname: Sturm\n---\n\nAnker: Es pfeift.\nPegel: 1\n\n## Spielen\n\n- Olga steht am Steg.\n','skript/rede.md':SK,
 'hand/steg.md':'---\nart: hand\nname: Steg\n---\n\n## Spalte 1\n- hafenwelt/szene/sturm.md\n\n## Spalte 2\n- hafenwelt/person/olga.md\n','hand/rede.md':'---\nart: hand\nname: Rede\n---\n\n## Spalte 1\n- hafenwelt/skript/rede.md\n','playmat/erste.md':'---\nart: playmat\nname: Erste Nacht\n---\n\n- hafenwelt/hand/steg.md\n- hafenwelt/hand/rede.md\n'}
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':W+p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    async def geraet(w,h,**k):
      c=await b.new_context(viewport={'width':w,'height':h},**k); c.on('weberror',lambda e:err.append(str(e.error)))
      t=await c.new_page(); await t.goto(U); await t.fill('#schluessel','gut'); await t.click('#anmeldung button'); await t.wait_for_selector('#drin:visible'); await t.goto(U+'spieltisch.html'); await t.wait_for_selector('#stand[data-art=gut]'); await t.wait_for_selector('.stapel'); return c,t
    c,t=await geraet(2000,1100); c2,i=await geraet(744,1133,has_touch=True)
    abgleich=lambda g: g.evaluate("import('./js/abgleich.js').then(m=>m.abgleichen())")
    await t.click('.oeffne:has-text("Steg")'); await t.wait_for_selector('#matte .karte')
    for _ in range(3): await t.click('#furchtdazu')
    await t.click('.karte[data-art=szene] .pegel'); ok(await repo_bis(lambda r:'| 3\n' in r.get(J,'') and 'pegel=2' in r[J] and 'hand/steg.md ;' in r[J]),'Abend liegt als Datei auf GitHub')
    await abgleich(i); ok(await bis(i,"document.querySelector('#furcht b').textContent==='3' && document.querySelectorAll('#matte .karte').length===2 && document.querySelector('.karte[data-art=szene] .pegel span').textContent==='●●○'"),'iPad zeigt denselben Tisch, Pegel und Furcht')
    # beide ändern Verschiedenes, ohne voneinander zu wissen
    await c2.set_offline(True); await i.tap('#furchtdazu'); await t.click('.oeffne:has-text("Rede")'); await asyncio.sleep(1); await t.click('.karte[data-art=szene] .pegel'); await repo_bis(lambda r:'pegel=3' in r[J] and 'hand/rede.md' in r[J]); await c2.set_offline(False); await asyncio.sleep(.5); await abgleich(i)
    ok(await repo_bis(lambda r:'| 4\n' in r[J] and 'pegel=3' in r[J] and 'hand/rede.md' in r[J]),'beide Änderungen gelten'); ok(await bis(i,"document.querySelectorAll('#matte .karte').length===3 && document.querySelector('#furcht b').textContent==='4'"),'iPad hat beides'); await abgleich(t); ok(await bis(t,"document.querySelector('#furcht b').textContent==='4'",25),'PC hat beides'); ok(not await i.is_visible('text=zwei Fassungen'),'keine Rückfrage am Tisch')
    await t.reload(); await t.wait_for_selector('#matte .karte'); ok(await t.inner_text('#furcht b')=='4','übersteht Neuladen')
    # Teleprompter
    await t.click('.karte[data-art=skript] .auf'); await t.wait_for_selector('.bogen'); await t.click('[data-p=prompter]'); ok(not await t.is_visible('.tischrand') and await t.is_visible('[data-p=lauf]'),'Teleprompter räumt frei'); o=lambda: t.evaluate("document.querySelector('#bogen .rolle').scrollTop")
    a=await o(); await t.keyboard.press('Space'); await t.wait_for_timeout(1200); e=await o(); ok(e>a+15,f'läuft: {a:.0f} -> {e:.0f}'); await t.keyboard.press('Space'); e=await o(); await t.wait_for_timeout(400); ok(abs(await o()-e)<2,'Leertaste hält an')
    for _ in range(12): await t.keyboard.press('ArrowUp')
    ok('Tempo 12' in await t.inner_text('[data-p=tempo]'),'Tempo mit Pfeiltaste'); g=await t.evaluate("parseFloat(getComputedStyle(document.querySelector('.atem')).fontSize)"); await t.keyboard.press('+'); ok(await t.evaluate("parseFloat(getComputedStyle(document.querySelector('.atem')).fontSize)")>g,'Schrift größer'); await t.screenshot(path=B+'prompter.png')
    await t.evaluate("(()=>{const r=document.querySelector('#bogen .rolle'),p=r.querySelector('.pause');r.scrollTop+=p.getBoundingClientRect().top-r.getBoundingClientRect().top-r.clientHeight*.2-25})()"); await t.keyboard.press('Space'); await t.wait_for_timeout(700); e=await o(); await t.wait_for_timeout(500); ok(abs(await o()-e)<2,'hält an der Pause'); await t.wait_for_timeout(1300); ok(await o()>e+5,'und läuft von selbst weiter')
    await t.keyboard.press('Escape'); ok(await t.is_visible('.bogen') and await t.is_visible('.tischrand'),'Escape: erst aus dem Teleprompter'); await t.keyboard.press('Escape'); ok(await bis(t,"!document.querySelector('.bogen')"),'dann zum Tisch')
    # Nachtrag
    await t.click('#nachtragknopf'); await t.wait_for_selector('[data-k=nrest]'); ok(await t.locator('[data-k=ngenannt] .nachkarte').count()==0 and await t.locator('[data-k=nrest] .nachkarte').count()==2,'ohne Text drängt sich keine Karte auf'); await t.fill('[data-k=nabend]','Olga war nass.'); await t.wait_for_selector('[data-k=ngenannt] .nachkarte'); ok(await t.locator('[data-k=ngenannt] .nachkarte').count()==1 and await t.locator('[data-k=nrest] .nachkarte').count()==1,'wer im Text vorkommt, steht oben'); O=t.locator('.nachkarte:has-text("Olga")'); ok(not await O.locator('textarea').is_visible(),'einzelne Karten sind zu, bis man sie will'); await O.locator('summary').click(); await O.locator('textarea').fill('Ist ins Wasser gefallen.'); await O.locator('button:has-text("verstorben")').click(); await O.locator('.geheimwahl >> nth=0').click(); await t.fill('#nachtrag textarea >> nth=0','Ein nasser Abend.'); await t.wait_for_timeout(500)
    ok('Ist ins Wasser' not in repo()[W+'person/olga.md'],'vor dem Abschließen ändert sich keine Akte'); await t.click('text=Später weiter'); await t.click('#nachtragknopf'); ok(await O.locator('textarea').input_value()=='Ist ins Wasser gefallen.','Entwurf bleibt'); await t.screenshot(path=B+'nachtrag.png')
    await t.click('.nachfuss .haupt'); await t.click('.nachfuss .haupt'); ok(await repo_bis(lambda r:'zustand: verstorben' in r[W+'person/olga.md'] and 'Ist ins Wasser' not in r[W+'person/olga.md'] and '- **Enthüllt:** Kann nicht schwimmen.\n- Hat den Schlüssel.' in r[W+'person/olga.md']),'Zustand und Geheimnis in der Akte')
    ok(await repo_bis(lambda r:any(k.startswith(W+'protokoll/') and 'nummer: 1\n' in v and '## Auf einen Blick\n\nEin nasser Abend.' in v and '- **Olga Brenn:** Ist ins Wasser gefallen. Jetzt verstorben.\n  → betrifft: hafenwelt/person/olga.md' in v for k,v in r.items())),'Session abgelegt, Ereignis mit der Akte verlinkt'); ok(await bis(t,"document.querySelectorAll('#matte .karte').length===0 && document.querySelector('#furcht b').textContent==='4'"),'Tisch leer, Furcht bleibt'); ok(repo()[W+'person/till.md']==D['person/till.md'] and 'Olga steht' in repo()[W+'szene/sturm.md'],'sonst nichts geändert')
    await repo_bis(lambda r:'lag:hafenwelt/person/olga.md' in r[J] and r[J].split('lag:hafenwelt/person/olga.md | ')[1].split('\n')[0].endswith('| ')); await abgleich(i); ok(await bis(i,"document.querySelectorAll('#matte .karte').length===0"),'auch auf dem iPad')
    # Werkstatt: Prüfen und Bausteine
    k=await c.new_page(); await k.set_viewport_size({'width':1422,'height':950}); await k.goto(U+'kasten.html#akte/hafenwelt/szene/sturm.md'); await k.wait_for_selector('.pruefen'); ok('Olga Brenn ist verstorben' in await k.inner_text('.pruefen') and 'zustand' not in repo()[W+'szene/sturm.md'],'Szene bekommt nur den Hinweis „Prüfen“')
    await k.evaluate("location.hash='#akte/hafenwelt/skript/rede.md'"); await k.wait_for_selector('.baustein'); ok(await k.locator('.baustein').count()==48,'Skript als Bausteine: '+str(await k.locator('.baustein').count())); S=lambda j: k.locator('.baustein').nth(j)
    await S(2).locator('textarea').click(); await k.keyboard.press('End'); await k.keyboard.type(' Er bleibt.'); await k.keyboard.press('Enter'); await k.keyboard.type('Und schweigt.'); await S(3).locator('.sorte').select_option('regie'); await k.click('.listentitel, .unterzeile'); ok(await repo_bis(lambda r:r[W+'skript/rede.md']==SK.replace('Der Nebel kommt.','Der Nebel kommt. Er bleibt.\n\n> *Und schweigt.*')),'ein Satz mehr, sonst bleibt die Datei gleich')
    if n: import difflib; print('\n'.join(difflib.unified_diff(SK.split('\n'),repo()[W+'skript/rede.md'].split('\n'),lineterm='',n=1)))
    await S(2).locator('textarea').click(); await k.click('.skriptwerkzeug button:has-text("Lange Pause")'); await S(2).locator('.variantenwahl').select_option('Er ist tot'); await k.click('.unterzeile'); ok(await repo_bis(lambda r:'::: Er ist tot\nDer Nebel kommt. Er bleibt.\n:::\n\n**⏸⏸ lange Pause**' in r[W+'skript/rede.md']),'Pause eingefügt, Variante gewählt '+('' if '⏸⏸' in repo()[W+'skript/rede.md'] else repr(repo()[W+'skript/rede.md'][-300:])+await k.inner_text('#stand'))); await k.screenshot(path=B+'skript.png')
    # Raus und sofort wieder rein, schneller als gespeichert und neu gezeichnet wird: nichts geht verloren, und nie zwei Fassungen gegen sich selbst
    for j in range(10): await k.evaluate("j=>{const f=document.querySelectorAll('.baustein textarea')[2];f.focus();f.value+=' s'+j;f.dispatchEvent(new Event('input',{bubbles:true}));f.blur()}",j); await k.wait_for_timeout([0,5,20,60,120,200,30,401,410,10][j])
    ok(await repo_bis(lambda r:' s0 s1 s2 s3 s4 s5 s6 s7 s8 s9' in r[W+'skript/rede.md']),'schnelles Rein und Raus im Skript '+' | '.join(x for x in repo()[W+'skript/rede.md'].split('\n') if ' s0' in x))
    await k.evaluate("location.hash='#akte/hafenwelt/person/till.md'"); await k.wait_for_selector('[data-feld="ganz"], [data-feld="seite:Chronik"], .feldblock .wert'); F=await k.evaluate("[...document.querySelectorAll('.feldblock')].find(x=>x.querySelector('.wert'))?.dataset.feld")
    for j in range(8):
      q=await k.evaluate("f=>{const b=document.querySelector(`[data-feld=\"${f}\"]`),q=(b.querySelector('.wert, [contenteditable]')??b).getBoundingClientRect();return [q.left+30,q.top+14]}",F); await k.mouse.click(*q); await k.wait_for_selector(f'[data-feld="{F}"] [contenteditable]:focus'); await k.keyboard.press('Control+End'); await k.keyboard.type(f' r{j}'); await k.evaluate("document.activeElement.blur()"); await k.wait_for_timeout([0,5,20,60,120,30,401,10][j])
    ok(await repo_bis(lambda r:'r0 r1 r2 r3 r4 r5 r6 r7' in r[W+'person/till.md']),'schnelles Rein und Raus in der Akte '+repo()[W+'person/till.md'][-160:]); ok('zwei Fassungen' not in await k.inner_text('#stand'),'keine zwei Fassungen gegen sich selbst')
    await i.evaluate("scrollTo(0,0)"); ok(await i.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.offsetHeight<43).map(b=>b.textContent)")==[],'Tippflächen ab 44 px'); await i.screenshot(path=B+'ipad.png')
    for q in (t,i,k): ok(await q.evaluate("document.documentElement.scrollWidth<=innerWidth"),'kein Querscroll')
    ok(not err,'keine Programmfehler '+str(err)); await b.close()
asyncio.run(main()); print('Fehler Abend:',n); raise SystemExit(n>0)
