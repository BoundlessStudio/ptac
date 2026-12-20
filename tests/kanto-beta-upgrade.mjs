// Keep a real cached build and a suspended fight at the same origin.
// Only the test server switches versions. The second page must discover
// the new script, keep old data separate and offer a fresh start. Repeat
// the full fight after resuming a current-edition suspension.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {chromium,webkit,firefox} from 'playwright'
import {restoreSave} from '../src/saves.js'
import {preview} from '../tools/server.mjs'
import {save,verify,visit} from './kanto-path.mjs'
import openGroup from './kanto-open-group.cjs'

const path=opt=>process.argv.find(a=>a.startsWith('--'+opt+'='))?.slice(opt.length+3)
const roots=[path('from')||'.work/kanto/rival-final/dist',path('to')||'.work/kanto/candidate/dist'].map(d=>resolve(d))
const addresses=roots.map(root=>{
 const ref=readFileSync(resolve(root,'index.html'),'utf8').match(/assets\/game\.js\?v=[0-9a-f]+/)[0]
 assert.equal(ref.split('=').at(-1),createHash('sha256').update(readFileSync(resolve(root,'assets/game.js'))).digest('hex').slice(0,16))
 return '/'+ref
})
assert.notEqual(addresses[0],addresses[1],'Pass two different builds with --from and --to')
const {c}=restoreSave(JSON.parse(readFileSync('tests/kanto-quiet-floor-current.json','utf8')))
visit(c,'tower',true)
verify(c)
assert.deepEqual(c.badges,[2,1,0,5,4])
const old='ptac-kanto-2-1',current='ptac-kanto-3-1'
const legacy=readFileSync('tests/fixtures/v40-tower.json','utf8')
const seed=[{name:old,value:legacy},{name:'ptac-kanto-2-slot',value:'1'}]
assert.ok(!restoreSave(JSON.parse(legacy)))
const servers=await Promise.all(roots.map(d=>preview(d)))
try{
 const [origin,latest]=servers
 const base='http://127.0.0.1:'+origin.address().port
 const handles=[origin,latest].map(server=>server.listeners('request')[0])
 let phase=0,seen=[]
 origin.removeListener('request',handles[0])
 origin.on('request',(req,res)=>{
  if(req.url.startsWith('/assets/game.js')){
   seen.push(req.url)
   res.setHeader('Cache-Control','public, max-age=31536000, immutable')
  }else if(req.url==='/')res.setHeader('Cache-Control','no-store')
  handles[phase](req,res)
 })
 for(const kind of process.argv.includes('--all')?[chromium,webkit,firefox]:[chromium]){
  phase=0;seen=[]
  const browser=await kind.launch(kind===chromium?{args:['--enable-gpu','--enable-unsafe-swiftshader']}: {})
  try{
   const mobile=kind!==firefox
   const page=await browser.newPage({viewport:{width:844,height:390},storageState:{cookies:[],origins:[{origin:base,localStorage:seed}]},
    isMobile:mobile,hasTouch:true,reducedMotion:'reduce'})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   page.setDefaultTimeout(35000)
   const btn=k=>page.locator('[data-act="'+k+'"]:visible').last()
   const tap=async k=>btn(await openGroup(page,k,true)).tap()
   let key=old
   const stored=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
   const resume=async()=>{
    await page.locator('.opening-menu').waitFor()
    assert.equal(await page.evaluate(()=>typeof window.game),'undefined')
    await tap('continueSlot:1')
   }
   await page.goto(base+'/')
   await resume()
   await page.locator('.k-world').waitFor()
   await tap('mission:farewell')
   await tap('deploy');await tap('enterBattle')
   await btn('auto').waitFor()
   await page.waitForFunction(k=>!!JSON.parse(localStorage.getItem(k)).b,old)
   assert.ok(!restoreSave(await stored()))
   assert.deepEqual(seen,[addresses[0]])
   phase=1
   key=current
   await page.setViewportSize({width:390,height:844})
   await page.reload()
   await btn('ackReset').waitFor()
   const retained=await page.evaluate(k=>localStorage.getItem(k),old)
   assert.ok(JSON.parse(retained).b)
   assert.deepEqual([...new Set(seen)],addresses)
   await tap('ackReset')
   await page.locator('.opening-menu').waitFor()
   assert.equal(await btn('continueSlot:1').count(),0)
   assert.equal(await stored(),null)
   await page.evaluate(({key,session})=>{
    localStorage.setItem(key,JSON.stringify(session))
    localStorage.setItem('ptac-kanto-3-slot','1')
   },{key,session:save(c)})
   await page.setViewportSize({width:844,height:390})
   await page.reload()
   await resume()
   await page.locator('.k-world').waitFor()
   await tap('mission:farewell')
   await tap('deploy');await tap('enterBattle')
   await btn('auto').waitFor()
   // Auto is available while the faster opponent is still moving. Compare
   // the same player-controlled turn in each version and independently
   // replay the interruption from that earlier pre-attack snapshot.
   const arriving=await stored()
   const turn=async p=>{
    await p.waitForFunction(k=>{
     const b=JSON.parse(localStorage.getItem(k))?.b
     const actor=b?.units.find(v=>v.uid===b.cur)
     return actor&&!actor.side&&!actor.npc
    },key,{timeout:65000})
    return p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
   }
   const before=await turn(page)
   const enemySteps=before.b.units.filter(v=>v.side).reduce((n,v)=>n+v.turns,0)
   assert.ok(enemySteps>0)
   console.log(kind.name(),'new battle reached first player turn after',enemySteps,'opposing action(s)')
   assert.ok(before.b&&!before.b.end)
   assert.ok(restoreSave(structuredClone(before)))
   assert.deepEqual([...new Set(seen)],addresses)
   await page.setViewportSize({width:390,height:844})
   await page.reload()
   await resume()
   await btn('auto').waitFor()
   assert.deepEqual([...new Set(seen)],addresses)
   const after=await turn(page)
   assert.deepEqual(after.ctx,before.ctx)
   for(const prop of ['units','tiles','cur','turn','seed','round','order','bag','weather'])assert.deepEqual(after.b[prop],before.b[prop],prop)
   for(const prop of ['order','box','coins','bag','badges','day','seed','losses'])assert.deepEqual(after.c[prop],before.c[prop],prop)
   if(arriving.b.cur!==before.b.cur){
    const other=await browser.newPage({storageState:{cookies:[],origins:[{origin:base,localStorage:[{name:key,value:JSON.stringify(arriving)},{name:'ptac-kanto-3-slot',value:'1'}]}]},reducedMotion:'reduce'})
    await other.goto(base+'/')
    await other.locator('.opening-menu').waitFor()
    await other.locator('[data-act="continueSlot:1"]:visible').click()
    const retry=await turn(other)
    assert.deepEqual(retry.b.units,before.b.units)
    assert.deepEqual(retry.b.cur,before.b.cur)
    assert.deepEqual(retry.b.seed,before.b.seed)
    await other.close()
    console.log(kind.name(),'opposing turn interrupted in the current build resolved exactly once')
   }
   console.log(kind.name(),'same-origin reset kept older save isolated, current reload preserved the first decision')
   await tap('auto')
   await page.locator('.result:visible,[data-act=approveAuto]:visible').first().waitFor({timeout:90000})
   if(await btn('approveAuto').isVisible())await tap('approveAuto')
   const result=page.locator('.retry-party')
   await result.waitFor({timeout:120000})
   assert.match(await result.innerText(),/Track Machoke on Route 9.*Submission.*Rhydon/)
   const lost=await stored()
   assert.equal(lost.b.end,'loss')
   await tap('findCounter');await tap('pinTrail:67');await tap('result')
   await result.waitFor()
   await page.reload()
   await resume()
   await result.waitFor()
   const tracked=await stored()
   assert.equal(tracked.c.trail,67)
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),old),retained)
   for(const prop of ['order','box','coins','bag','badges','day','seed','losses'])assert.deepEqual(tracked.c[prop],lost.c[prop],prop)
   assert.ok(restoreSave(tracked))
   assert.deepEqual(errors,[])
   console.log(kind.name(),addresses.join(' → '),'active field, inventory, weather, party, earned Badges, new advice and reload OK')
  }catch(error){console.error(error.message.slice(0,540));throw error}finally{await browser.close()}
 }
}finally{for(const server of servers)server.close()}
