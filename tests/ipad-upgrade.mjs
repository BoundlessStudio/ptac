// A real 2.1 trainer and unfinished lesson created by the original web
// bundle. Only the served assets change. Keep the same origin and storage.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium,webkit,devices} from 'playwright'
import {preview} from '../tools/server.mjs'
import {baseline,release} from './contract/release.mjs'
import {scannedGym} from './ipad-qr.mjs'
import {observe,tap,controls,photographs} from './ipad-checks.mjs'
import {candidateIdentity,requireCandidate,failureEvidence} from './ipad-evidence.mjs'
import {communityOpen} from '../src/community/access.js'
import seeded from './seeded.cjs'

const root=resolve(process.env.IPAD_CANDIDATE||'.work/kanto/candidate/dist')
const build=candidateIdentity(root)
const out=resolve(process.env.IPAD_OUTPUT||'.work/ipad-qa/upgrade')
mkdirSync(out,{recursive:true})
const source=await baseline(root),fragment=scannedGym()
const server=await preview(root)
const url='http://127.0.0.1:'+server.address().port+'/'+fragment
const results=[]
async function play(browser,width,height){
 const engine=browser.browserType().name(),size={width,height}
 const id=engine+'-'+width+'x'+height+'-upgrade'
 const page=await browser.newPage({...devices['iPad (gen 7)'+(width>height?' landscape':'')],viewport:size,screen:size})
 const item=controls(page),press=k=>tap(page,item(k),k,110)
 const wait=k=>item(k).waitFor()
 const photo=photographs(page,id,out)
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')))
 const data={id,release,build,requests:{release:[],candidate:[]},errors:[],complete:false}
 const diagnose=failureEvidence(page,out,id)
 results.push(data)
 let old=true
 page.setDefaultTimeout(45000)
 page.on('pageerror',e=>data.errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)data.errors.push(r.status()+' '+r.url())})
 try{
  await observe(page)
  await seeded(483)(page)
  await page.addInitScript(()=>{
   if(location.protocol==='http:'&&!localStorage.getItem('pwt-options'))
    localStorage.setItem('pwt-options',JSON.stringify({sound:false,reduced:true,speed:2.5,quality:'High'}))
  })
  await page.route(/\/assets\/game\.(css|js)(\?|$)/,route=>{
   const path=new URL(route.request().url()).pathname.slice(1)
   data.requests[old?'release':'candidate'].push(path)
   if(old)return route.fulfill({body:source[path],contentType:path.endsWith('css')?'text/css':'text/javascript'})
   return route.continue()
  })
  await page.goto(url)
  await wait('firstGame')
  assert.equal(await read(),null)
  assert.equal(await item('club:start').count(),0)
  await press('firstGame')
  await press('storySkip')
  await page.locator('#trainerName').fill('Max')
  for(const k of ['meetStarters','partnerPick:25','beginJourney','enterBattle'])await press(k)
  await page.locator('.oak-walk').waitFor()
  await press('oakSkip')
  await press('skipOakYes:duel')
  await press('oakBegin:catch')
  await page.locator('.oak-walk:visible,[data-act="enterBattle"]:visible').first().waitFor()
  if(await item('enterBattle').count())await press('enterBattle')
  const step=page.locator('.oak-walk')
  await step.waitFor()
  const move=await step.getAttribute('data-act')
  await tap(page,step,move)
  const tile=Number(move.split(':')[1])
  await page.waitForFunction(i=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')).b?.units[0].i===i,tile)
  const saved=await read()
  assert.equal(saved.c.trainer.name,'Max')
  assert.equal(saved.b.tutorial,'catch')
  assert.equal(saved.b.units[0].moved,true)
  assert.deepEqual(saved.c.skipped,[0])
  assert.ok(!communityOpen(saved.c))
  assert.equal(new URL(page.url()).hash,fragment)
  data.before={tile,round:saved.b.round,lesson:saved.b.tutorial}
  old=false
  await page.reload()
  await wait('continueSlot:1')
  for(const loaded of Object.values(data.requests))assert.deepEqual([...new Set(loaded)].sort(),Object.keys(source).sort())
  const content=await page.getByRole('dialog').innerText()
  assert.match(content,/Storm Gym/)
  assert.match(content,/Storm Badge/)
  assert.match(content,/1 of 4 lessons complete/)
  assert.equal(await item('club:start').count(),0)
  assert.equal(new URL(page.url()).hash,fragment)
  await photo('pending','[data-act="continueSlot:1"]',false,'lessons-resumed')
  await press('continueSlot:1')
  await wait('oakSkip')
  const restored=await read()
  for(const k of ['b','c','ctx'])assert.deepEqual(restored[k],saved[k],k+' after upgrading in a lesson')
  data.restored={tile:restored.b.units[0].i,round:restored.b.round,lesson:restored.b.tutorial}
  assert.deepEqual(data.restored,data.before)
  assert.ok(!communityOpen(restored.c))
  await press('oakSkip')
  await press('skipToMap:catch')
  await wait('club:start')
  const final=await read()
  assert.deepEqual(final.c.trainer,saved.c.trainer)
  assert.deepEqual(final.c.skipped,[0,1,2,3])
  assert.deepEqual(final.c.box.map(v=>v.id),[25])
  assert.ok(communityOpen(final.c))
  assert.equal(new URL(page.url()).hash,'')
  assert.match(await page.getByRole('dialog').innerText(),/Storm Gym/)
  await photo('returned','[data-act="club:start"]',false,'invite-ready')
  assert.deepEqual(data.errors,[])
  data.complete=true
  console.log('PASS',id,'trainer, invitation, lesson, moved tile and explicit skip')
 }catch(e){
  data.error=e.stack
  await diagnose(e)
  console.error('FAIL',id,e.message.slice(0,310),(await page.locator('body').innerText().catch(()=>'')).slice(-310))
  process.exitCode=1
 }finally{await page.close()}
}
try{
 const filter=process.argv.find(a=>a.startsWith('--engine='))?.split('=')[1]
 for(const engine of [chromium,webkit]){
  if(filter&&filter!==engine.name())continue
  const browser=await engine.launch(engine===chromium?{channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']}: {})
  try{
   await play(browser,810,1080)
   await play(browser,1080,810)
  }finally{await browser.close()}
 }
 assert.equal(results.length,filter?2:4)
 requireCandidate('release upgrade',candidateIdentity(root),build)
 assert.ok(results.every(d=>d.complete&&!d.errors.length),'Incomplete release upgrade')
}finally{
 server.close()
 writeFileSync(resolve(out,'upgrade.json'),JSON.stringify(results,null,2)+'\n')
}
