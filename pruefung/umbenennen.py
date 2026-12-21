# Umbenennen: Der neue Name kommt in Texten und Leiste an. Alle Inhalte sind erfunden.
import asyncio
exec(open(__file__.replace('umbenennen.py','werkstatt.py')).read().split('async def main():')[0])
async def main():
  for p in repo(): put('/_set',{'p':p,'t':None})
  for p,t in D.items(): put('/_set',{'p':W+p,'t':t})
  async with async_playwright() as p:
    b=await p.chromium.launch(); err=[]
    c=await b.new_context(viewport={'width':1422,'height':900}); c.on('weberror',lambda e:err.append(str(e.error)))
    k=await c.new_page(); await k.goto(U); await k.fill('#schluessel','gut'); await k.click('#anmeldung button'); await k.wait_for_selector('#drin:visible'); await k.goto(U+'kasten.html'); await k.wait_for_selector('#stand[data-art=gut]'); await k.wait_for_selector('.uhrleiste')
    async def um(pfad,neu):
      await k.evaluate(f"location.hash='#akte/{W+pfad}'"); await k.wait_for_timeout(400); await k.fill('#name',neu); await k.press('#name','Enter'); await k.wait_for_timeout(900)
    baum="[...document.querySelectorAll('.ortname')].map(x=>x.textContent)"
    await um('person/olga.md','Wanda Brenn'); ok(await k.locator('[data-k="um:ueberall"]').count()==1,'Nachfrage nach dem Umbenennen')
    await k.click('[data-k="um:ueberall"]'); ok(await im_repo('person/till.md',lambda t:'Kennt Wanda gut.' in t),'Vorname in anderer Akte ersetzt'); ok(await im_repo('ort/speicher.md',lambda t:'Wer: Wanda' in t),'Feldzeile ersetzt, Feldname bleibt'); ok(await im_repo('person/olga.md',lambda t:'alias: Wanda' in t and 'Will: *(Vorschlag)* Ruhe vor Till.' in t),'Zweitname mitgezogen')
    await um('ort/speicher.md','Neues Lagerhaus'); ok(await k.input_value('[data-k="um:kurz"]')=='Neues Lagerhaus','Kurzname vorgeschlagen'); await k.click('[data-k="um:ueberall"]'); await k.wait_for_timeout(600); ok('Neues Lagerhaus' in await k.evaluate(baum),'Leiste zeigt neuen Namen')
    await um('person/till.md','Kuno Harms'); await k.click('[data-k="um:lassen"]'); ok(await im_repo('person/till.md',lambda t:'alias: Till Harms' in t),'alter Name bleibt als Zweitname')
    ok(not err,'keine Fehler im Browser '+str(err)); await b.close()
  print('Fehler:',n); raise SystemExit(n)
asyncio.run(main())
