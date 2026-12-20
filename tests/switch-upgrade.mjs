// Reproduce the stuck 2.1 suspension, require the fresh-start boundary,
// then play the equivalent new save across reloads on the same origin.
// The older build is optional for a clean checkout. Pass --from=<dist>
// to make the old failure and change of immutable asset mandatory.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {readFileSync,existsSync} from 'node:fs'
import {chromium,firefox,webkit} from 'playwright'
import {preview} from '../tools/server.mjs'
import {switchFixture} from './switch-repro.mjs'
import {unit,active,switchPlan,replacements} from '../src/combat.js'
import {validSave} from '../src/saves.js'

const arg=name=>process.argv.find(a=>a.startsWith('--'+name+'='))?.slice(name.length+3)
const prior=arg('from')||'.work/kanto/rival-final/dist'
const dest=resolve(arg('to')||'.work/kanto/candidate/dist')
const update=!!arg('from')||existsSync(resolve(prior,'index.html'))
const versions=update?[resolve(prior),dest]:[dest]
const script=dir=>readFileSync(resolve(dir,'index.html'),'utf8').match(/assets\/game\.js\?v=\w+/)[0]
const refs=versions.map(script)
if(update){
 assert.equal(refs[0],'assets/game.js?v=6a0cb3efc24216ec','Supply the V40 distribution as the origin')
 assert.notEqual(refs[0],refs[1])
}
const servers=await Promise.all(versions.map(dir=>preview(dir)))
const origin='http://127.0.0.1:'+servers[0].address().port
let phase=0
const handlers=servers.map(server=>server.listeners('request')[0])
servers[0].removeListener('request',handlers[0])
servers[0].on('request',(req,res)=>{
 if(req.url.startsWith('/assets/game.js'))res.setHeader('cache-control','public,max-age=31536000,immutable')
 if(req.url==='/')res.setHeader('cache-control','no-store')
 handlers[phase](req,res)
})
const old='ptac-kanto-2-1',slot='ptac-kanto-3-1'
const options={askNext:true,sound:false,reduced:true,speed:2}
const cases=[[true,3],[true,4],[false,3],[false,4]]
try{
 for(const engine of process.argv.includes('--all')?[chromium,firefox,webkit]:[chromium]){
  const mobile=engine!==firefox
  const browser=await engine.launch(engine===chromium?{args:['--enable-gpu','--enable-unsafe-swiftshader']}: {})
  try{
   for(const [forced,id] of cases){
    phase=0
    const fixture=switchFixture({forced})
    assert.ok(validSave(fixture))
    const archived=readFileSync('tests/fixtures/v40-'+(forced?'ko':'swap')+'.json','utf8')
    assert.ok(!validSave(JSON.parse(archived)))
    const seed=[{name:update?old:slot,value:update?archived:JSON.stringify(fixture)},
     {name:update?'ptac-kanto-2-slot':'ptac-kanto-3-slot',value:'1'},{name:'pwt-options',value:JSON.stringify(options)}]
    const page=await browser.newPage({isMobile:mobile,hasTouch:true,reducedMotion:'reduce',viewport:{width:mobile?390:1366,height:mobile?844:768},
     storageState:{cookies:[],origins:[{origin,localStorage:seed}]}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'&&phase===versions.length-1)errors.push(m.text())})
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    page.setDefaultTimeout(45000)
    const btn=k=>page.locator('[data-act="'+k+'"]:visible').last()
    const hit=k=>mobile?btn(k).tap():btn(k).click()
    const current=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),update&&!phase?old:slot)
    const pick=uid=>(forced?'replacePick:':'switchPick:')+uid
    const confirm=uid=>(forced?'sendNext:':'switchYes:')+uid
    const resume=async()=>{
     await btn('continueSlot:1').waitFor()
     assert.equal(await page.evaluate(()=>typeof window.game),'undefined')
     assert.equal(await page.evaluate(()=>document.querySelector('script[src*="game.js"]').getAttribute('src')),refs[phase])
     await hit('continueSlot:1')
     if(!forced)await hit('switch')
     await btn(pick(id)).waitFor()
     const v=await current()
     if(update&&!phase)assert.equal(v.journey,'kanto-2')
     else assert.ok(validSave(v))
     assert.equal(v.b.replacement,forced?1:undefined)
     assert.equal(v.b.round,2)
     assert.equal(unit(v.b,5).energy,0)
     return v
    }
    await page.goto(origin+'/')
    if(update){
     const original=await resume()
     await hit(pick(id))
     // Chromium, Firefox and WebKit name the same failed lookup differently.
     const failure=page.locator('#toast').filter({hasText:/Could not complete that action/})
     await failure.waitFor()
     const message=await failure.innerText()
     console.log(engine.name(),'V40:',message.slice(0,146))
     assert.match(message,/undefined/i)
     assert.match(message,/includes|moves/)
     assert.deepEqual((await current()).b,original.b)
     phase=1
     if(mobile)await page.setViewportSize({width:844,height:390})
     const previous=await page.evaluate(k=>localStorage.getItem(k),old)
     await page.reload()
     await hit('ackReset')
     await btn('firstGame').waitFor()
     assert.equal(await btn('continueSlot:1').count(),0)
     assert.equal(await current(),null)
     assert.equal(await page.evaluate(k=>localStorage.getItem(k),old),previous)
     // Independent new-edition save. No conversion, downgrade or transfer.
     await page.evaluate(({slot,fixture})=>{
      localStorage.setItem(slot,JSON.stringify(fixture))
      localStorage.setItem('ptac-kanto-3-slot','1')
     },{slot,fixture})
     await page.reload()
    }
    const before=await resume(),b=before.b
    for(const key of ['cur','replacement','round','actions','seed','time','bag'])assert.deepEqual(b[key],fixture.b[key])
    const expected=forced?replacements(b).find(p=>p.uid===id):switchPlan(b,active(b),unit(b,id))
    for(const uid of [7-id,id]){
     await hit(pick(uid))
     await btn(confirm(uid)).waitFor()
     assert.equal((await page.locator('.switch-match .match-hit').last().innerText()).trim(),'No attack')
     assert.deepEqual((await current()).b,b)
     if(uid!==id)await page.keyboard.press('Escape')
    }
    await hit(confirm(id))
    await page.waitForFunction(({slot,id})=>{
     const b=JSON.parse(localStorage.getItem(slot))?.b
     return b&&!b.replacement&&!b.units.find(v=>v.uid===id).reserve&&b.units.find(v=>v.uid===b.cur)?.side===0
    },{slot,id})
    const after=await current(),a=after.b
    assert.ok(validSave(after));assert.equal(a.actions,b.actions+Number(!forced))
    assert.equal(unit(a,id).i,expected.i)
    assert.equal(unit(a,id).at,b.time+expected.ticks)
    assert.deepEqual(a.bag,b.bag)
    for(const k of ['box','order','bag','day','coins','badges','seed'])assert.deepEqual(before.c[k],after.c[k],k)
    await page.reload()
    await hit('continueSlot:1')
    await btn('auto').waitFor()
    const second=await current()
    assert.equal(second.b.actions,a.actions);assert.equal(second.b.cur,a.cur)
    assert.ok(!second.b.replacement&&!unit(second.b,id).reserve)
    assert.deepEqual(errors,[])
    console.log(engine.name(),forced?'KO':'Switch',id,update?'V40 blocked, reset, fresh suspension':'suspension',a.actions,'actions, preview/back, manual send-out and second reload OK')
    await page.close()
   }
  }finally{await browser.close()}
 }
}finally{for(const server of servers)server.close()}
