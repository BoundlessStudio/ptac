import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {preview,staticFiles,publicFiles} from '../tools/server.mjs'
import {field} from './combat-fixture.mjs'
import {browserState} from './browser-state.mjs'
const dir=publicFiles(resolve(process.env.TACTICS_SITE_DIR||'.work/kanto/candidate','dist'))
const manifest=JSON.parse(readFileSync('assets/manifest.json'))
const sources=JSON.parse(readFileSync('tools/action-sources.json'))
const files=staticFiles(dir)
const names=[...files].filter(f=>f.startsWith('assets/motions/')).sort()
assert.equal(names.length,151)
const records={}
for(const [i,name]of names.entries()){
 const id=i+1
 const base=sources[id]
 assert.equal(name,base.file.replace('.js','.bin'))
 const payload=readFileSync(resolve(dir,name))
 assert.equal(payload.length,base.bytes)
 assert.deepEqual(payload,Buffer.from(readFileSync(base.file,'utf8').split('"')[1],'base64'))
 records[id]=createHash('sha256').update(payload).digest('hex').slice(0,16)
}
const server=await preview(dir)
const origin='http://127.0.0.1:'+server.address().port
const faults=[],seen=[]
const browser=await chromium.launch({channel:process.env.BROWSER==='bundled'?undefined:process.env.BROWSER||'chrome',
 args:['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
let release
const block=new Promise(done=>{release=done})
try{
 const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true})
 page.on('pageerror',e=>faults.push(e.message))
 page.on('console',e=>{if(e.type()==='error')faults.push(e.text().slice(0,200))})
 page.on('request',req=>{
  if(/^https?:/.test(req.url())&&new URL(req.url()).origin!==origin)faults.push('external request')
 })
 let hold=false
 await page.route('**/motions/*.bin*',async route=>{
  const url=new URL(route.request().url()),id=Number(url.pathname.split('/').pop().split('.')[0])
  if(!id||url.searchParams.get('v')!==records[id])faults.push('bad version #'+id)
  seen.push(id)
  if(hold&&[145,149,54].includes(id)){
   await block
   // Return a valid HTTP response with the wrong species, corrupt bytes or
   // a healthy pack arriving after the actor has been dismissed.
   if(id===145||id===54)return route.fulfill({contentType:'application/octet-stream',
    body:id===54?readFileSync(resolve(dir,names[56])):Buffer.from('not gzip')})
  }
  await route.continue()
 })
 await page.addInitScript(snapshot=>{
  localStorage.setItem('ptac-kanto-3-1',JSON.stringify(snapshot))
  localStorage.setItem('ptac-kanto-3-slot','1')
  localStorage.setItem('pwt-options',JSON.stringify({sound:false,quality:'Balanced',speed:1}))
 },browserState())
 await page.goto(origin+'/#test',{waitUntil:'domcontentloaded',timeout:40000})
 await page.waitForFunction(()=>window.game&&!game.entering&&game.front,null,{timeout:40000})
 await page.locator('.title-choice[data-act^="continueSlot:"]').first().click()
 await page.waitForFunction(()=>game.ready&&!game.front&&!game.home&&!game.page&&game.b&&game.player(),null,{timeout:40000})
 await page.evaluate(async()=>{
  game.autosave=false;game.suspended=true
  await Promise.all([...game.stage.models.values()].map(a=>a.ready))
 })
 const {b}=field({team:[145,145,50,3,25],enemy:[149,54,142,31,27],fieldLimit:3})
 const next=field({team:[25],enemy:[19]}).b
 const open=async b=>page.evaluate(async b=>{
  await game.start(b,{main:0,read:true},true)
  return [...game.stage.models.values()].map(a=>a.model)
 },b)
 hold=true;seen.length=0
 const first=await Promise.race([open(b),new Promise((_,fail)=>{const t=setTimeout(()=>fail(Error('optional transfer blocks battle')),16000);t.unref()})])
 assert.deepEqual(first.sort((a,b)=>a-b),[50,54,142,145,145,149])
 await page.waitForTimeout(125)
 assert.deepEqual([...seen].sort((a,b)=>a-b),[50,54,142,145,149])
 const unique=seen.slice()
 const previewed=await page.evaluate(async()=>{
  window.pendingActors=[...game.stage.models.values()]
  const a=pendingActors.find(a=>a.model===145)
  a.play('walk',.24)
  const walk=a.motion
  a.play('strike',.24)
  const strike=a.motion
  a.settle('doze')
  const still=a.fallback
  const available=game.player()
  game.suspended=false
  return [walk,strike,still,available]
 })
 assert.deepEqual(previewed,['run','melee','doze',true])
 await page.locator('#hud [data-act=skills]:visible').last().click({timeout:7000})
 await page.waitForFunction(()=>game.mode==='skills',null,{timeout:6000})
 console.log('Controls available while pending',seen)
 // While the download is unresolved, dispose one actor. Others remain in
 // play to exercise both decoding failures.
 await page.evaluate(async()=>{
  const a=pendingActors.find(a=>a.model===149)
  a.u.hp=0
  await game.stage.sync()
 })
 hold=false;release()
 const pending=await page.evaluate(async()=>Promise.all(pendingActors.map(async a=>[a.model,await a.ready,!!a.root.parent,!!a.actions.eat])))
 for(const [id,ready,attached,ate]of pending){
  assert.equal(ready,![145,149,54].includes(id),'ready '+id)
  assert.equal(ate,ready)
  assert.equal(attached,id!==149)
 }
 await open(next)
 seen.length=0
 await open(b)
 const ok=await page.evaluate(async()=>Promise.all([...game.stage.models.values()].map(a=>a.ready)))
 assert.ok(ok.length===6&&ok.every(Boolean))
 // The base-model cache retains up to 19 recent species. Only the two
 // corrupt responses should need to be fetched again in a small session.
 assert.deepEqual([...seen].sort((a,b)=>a-b),[54,145])
 const retried=seen.slice()
 const budget=unique.reduce((n,id)=>n+sources[id].bytes,0)
 assert.ok(budget<1_500_000)
 const rigs=await page.evaluate(()=>{
  const all=[...game.stage.models.values()]
  return all.map(a=>{
   let triangles=0
   a.body.traverse(o=>{if(o.isSkinnedMesh&&!o.parent.isSkinnedMesh)triangles+=o.geometry.index.count/3})
   return [a.model,triangles]
  })
 })
 for(const [id,n]of rigs)assert.equal(n,manifest[id].triangles)
 const frames=[]
 for(const [w,h,quality]of [[1366,768,'High'],[390,844,'Balanced'],[844,390,'Low']]){
  await page.setViewportSize({width:w,height:h})
  const sample=await page.evaluate(async quality=>{
   const f=game.stage
   game.settings.quality=f.settings.quality=quality
   f.resize()
   const all=[...f.models.values()]
   const dazed=[]
   // The old stun fixture no longer corresponds to an in-game condition.
   for(const status of [{flinch:1},{paralysis:2}]){
    for(const [i,a]of all.entries())a.u.status=[{burn:2},{poison:2},{guard:2},status,{sleep:2},{recharge:1}][i]
    await f.sync()
    dazed.push(all[3].accents?.key?.split(' ').includes('daze')&&!!all[3].root.getObjectByName('Conditions'))
   }
   const draw=f.scene.onBeforeRender
   let frames=0,last=-1
   f.scene.onBeforeRender=function(...args){
    // Outline and scenery passes can both draw the field in one frame.
    if(f.last!==last){frames++;last=f.last}
    return draw.apply(this,args)
   }
   const measure=async seconds=>{
    const dt=[],ticks=[]
    let start=performance.now(),prior=start
    const firstFrame=frames
    while(performance.now()-start<1000*seconds){
     await new Promise(requestAnimationFrame)
     const now=performance.now()
     ticks.push(now)
     if(ticks.length>2)dt.push(now-prior)
     prior=now
    }
    const elapsed=performance.now()-start
    dt.sort((a,b)=>a-b)
    return {rendered:frames-firstFrame,elapsed:Math.round(elapsed),raf:dt.length,median:dt[Math.floor(dt.length/2)],p95:dt[Math.floor(dt.length*.95)]}
   }
   await measure(.55)
   const s=await measure(2)
   f.scene.onBeforeRender=draw
   const gl=f.gfx.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
   return {...s,dazed,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable',renderCalls:f.gfx.info.render.calls,
    visible:all.every(a=>a.root.visible&&a.accents?.key&&a.root.getObjectByName('Conditions'))}
  },quality)
  assert.deepEqual(sample.dazed,[true,true],quality+' flinch and paralysis')
  assert.ok(sample.visible&&sample.raf>3&&sample.rendered>0,JSON.stringify(sample))
  frames.push({w,h,quality,...sample})
 }
 assert.deepEqual(faults,[])
 const output={files:names.length,requests:unique.length,retried,bytes:budget,rigs,frames}
 mkdirSync('.work/kanto/acting',{recursive:true})
 writeFileSync('.work/kanto/acting/loading.json',JSON.stringify(output,null,2))
 console.log('Hosted banks, recovery and live frame samples',JSON.stringify(output))
}finally{release();server.close();await browser.close()}
