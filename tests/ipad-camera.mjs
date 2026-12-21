// Use the visible footprints on the first board. Inspect the composited
// view, without game state hooks or an in-game coordinate projector.
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {events,tap,assertTouch,delta} from './ipad-checks.mjs'

export async function gestures(page,cmd,shot){
 const chromium=page.context().browser().browserType().name()==='chromium'
 const {width,height}=page.viewportSize()
 const battle=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')).b)
 const before=await battle()
 const frame=async()=>{
  await page.waitForTimeout(540)
  return sharp(await page.screenshot({scale:'css'})).resize(120,120,{fit:'fill'})
   .extract({left:22,top:35,width:76,height:48}).removeAlpha().raw().toBuffer()
 }
 let initial=await frame()
 const results={}
 const moved=async(key,base)=>{
  const pixels=await frame()
  const change=results[key]=delta(pixels,base)
  assert.ok(change.fraction>.15&&change.mean>8,key+' left the view unchanged '+JSON.stringify(change))
  await shot(key)
  return pixels
 }
 async function reset(){
  await tap(page,cmd('resetView'),'resetView')
  const after=await frame()
  const drift=results.reset=delta(after,initial)
  assert.ok(drift.fraction<.09&&drift.mean<5,'reset failed '+JSON.stringify(drift))
  assert.deepEqual(await battle(),before,'camera gesture spent the turn')
  assert.ok(await page.locator('.oak-walk').isVisible())
 }
 // WebKit supports individual trusted taps through Playwright. It cannot
 // inject a multi-contact sequence with this driver.
 if(!chromium){
  await tap(page,cmd('zoomIn'),'zoomIn')
  await moved('zoom',initial)
  await reset()
  return results
 }
 const touch=await page.context().newCDPSession(page)
 await touch.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
 const input=(type,...pts)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))})
 const x=Math.round(width*.57),y=Math.round(height*(width>height?.475:.478))
 assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.tagName,[x,y]),'CANVAS')
 await events(page,true)
 await input('touchStart',[x,y])
 await page.waitForFunction(()=>document.querySelector('#stepout')?.innerText.includes('Path cost'),null,{timeout:5000})
 const text=await page.locator('#stepout').innerText()
 assert.match(text,/Path cost 4 of 4/)
 await shot('held')
 await input('touchEnd')
 await page.waitForTimeout(180)
 assertTouch(await events(page,true),'hold',true)
 assert.deepEqual(await battle(),before,'holding a tile walked to it')
 // The held route stays lit when the camera is reset. Compare against
 // this framing with the same tile selected, including the blue path.
 initial=await frame()
 const pinch=Math.round(width*.08)
 await input('touchStart',[x-pinch,y],[x+pinch,y])
 for(const d of [1.15,1.32,1.55])await input('touchMove',[x-pinch*d,y],[x+pinch*d,y])
 await input('touchEnd')
 const zoomed=await moved('pinch',initial)
 const log=await events(page,true)
 for(const type of ['pointerdown','pointerup']){
  const contacts=log.filter(e=>e.type===type)
  assert.equal(contacts.length,2)
  assert.ok(contacts.every(e=>e.trusted&&e.device==='touch'&&e.tag==='CANVAS'))
 }
 assert.ok(!log.some(e=>e.type==='click'||e.type==='pointercancel'))
 await input('touchStart',[x,y])
 for(const d of [.03,.065,.1])await input('touchMove',[x+width*d,y-height*d/2])
 await input('touchEnd')
 await moved('drag',zoomed)
 assertTouch(await events(page,true),'drag',true)
 await reset()
 // Closing the page releases CDP. Detaching now would also clear
 // Chromium's touch emulation before End Turn and orientation checks.
 assert.ok(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))
 return results
}
