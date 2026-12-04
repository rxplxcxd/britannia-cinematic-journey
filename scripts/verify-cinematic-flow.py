import asyncio,json,math
from pathlib import Path
from playwright.async_api import async_playwright
OUT=Path('/tmp/browser/e-review')
def dist(a,b):return math.sqrt(sum((x-y)**2 for x,y in zip(a,b)))
async def run(browser,tier,size):
 ctx=await browser.new_context(viewport={'width':size[0],'height':size[1]})
 page=await ctx.new_page();page.set_default_timeout(60000)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 await page.goto('http://localhost:8080/?quality='+tier,wait_until='domcontentloaded')
 await page.wait_for_selector('[data-scene-ready="1"]',timeout=120000)
 await page.evaluate('window.__game.pause(true)')
 cues=['S01-01','S01-02','S01-03','S02-01','S02-02','S02-03','S03-01','S03-02','S03-03','S04-01','S04-02','S04-03','S05-01','S05-02','S06-01','S06-02','S06-03','S07-01','S07-02','S08-01','S08-02']
 for cue in cues:
  before=await page.evaluate('window.__game.state.camera')
  await page.wait_for_timeout(420)
  await page.keyboard.press('Space')
  state=await page.evaluate('window.__game.state')
  assert state['cueId']==cue,(cue,state['cueId'])
  assert state['camera']['cameraId']==before['cameraId']
  assert dist(state['camera']['position'],before['position'])<.002,(cue,'entry jump',before,state['camera'])
  assert abs(sum(a*b for a,b in zip(state['camera']['quaternion'],before['quaternion'])))>.99999
  if cue=='S02-01':
   samples={}
   for p in [.28,.3199,.32,.35,.7]:
    await page.evaluate('(p)=>window.__game.seekTransition(p)',p)
    await page.screenshot(path=str(OUT/f'{tier}_portal_{p}.png'))
    samples[p]=await page.evaluate('window.__game.state.camera')
   await page.evaluate('window.__game.seekTransition(.3199)')
   again=await page.evaluate('window.__game.state.camera')
   assert dist(samples[.3199]['position'],again['position'])<.001,'portal seek history altered camera'
  if cue=='S02-02':
   for p in [.18,.48,.75]:
    await page.evaluate('(p)=>window.__game.seekTransition(p)',p)
    await page.screenshot(path=str(OUT/f'{tier}_build_{p}.png'))
  if cue=='S06-03':
   for p in [.15,.65,.84,.99]:
    await page.evaluate('(p)=>window.__game.seekTransition(p)',p)
    await page.screenshot(path=str(OUT/f'{tier}_archive_{p}.png'))
  if cue=='S07-01':
   for p in [.05,.25,.5]:
    await page.evaluate('(p)=>window.__game.seekTransition(p)',p)
    await page.screenshot(path=str(OUT/f'{tier}_history_{p}.png'))
  await page.evaluate('window.__game.completeTransition()')
  await page.screenshot(path=str(OUT/f'{tier}_{cue}.png'))
  state=await page.evaluate('window.__game.state')
  if cue=='S06-03':assert state['archive']['ready'] and state['archive']['opacity']==1
  if cue=='S08-02':assert state['narrative']['finalDistance']==410
  print(tier,cue,json.dumps({'camera':state['camera']['position'],'perf':state['perf'],'archive':state['archive'],'actors':state['narrative']['actors']}),flush=True)
 assert not errors,errors
 await page.wait_for_timeout(420);await page.keyboard.press('ArrowLeft')
 assert (await page.evaluate('window.__game.state.cueId'))=='S08-01'
 await page.evaluate('window.__game.goToCue("S04-02",true)')
 await page.wait_for_timeout(420)
 await page.mouse.click(80,600)
 assert (await page.evaluate('window.__game.state.cueId'))=='S04-03'
 await page.evaluate('window.__game.goToCue("S01-00",true)')
 reset=await page.evaluate('window.__game.state')
 assert not any(reset['narrative']['actors'].values())
 print(tier,'PASS full sequence, exact entry positions/orientations, portal seek, photo, final ship motion, left, click, actor reset',flush=True)
 await ctx.close()
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  await run(browser,'performance',(1280,800))
  await run(browser,'high',(390,844))
  await browser.close()
asyncio.run(main())
