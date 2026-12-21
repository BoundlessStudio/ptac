// From an empty browser through the whole opening and a first Gym.
// Seed only the first roll. No prepared save, game hooks or imported roster.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium,webkit,devices} from 'playwright'
import {preview} from '../tools/server.mjs'
import {controls,observe,tap,photographs,fit} from './ipad-checks.mjs'
import {candidateIdentity,requireCandidate,archivedPhoto} from './ipad-evidence.mjs'
import {communityOpen} from '../src/community/access.js'
import seeded from './seeded.cjs'

const out=resolve(process.env.IPAD_OUTPUT||'.work/ipad-qa/first-badge')
mkdirSync(out,{recursive:true})
const site=resolve(process.env.IPAD_CANDIDATE||'.work/kanto/candidate/dist')
const build=candidateIdentity(site)
const missed=process.argv.includes('--missed')
const route=missed?'missed-catches':'first-badge'
const server=await preview(site)
const results=[]
const arg=key=>process.argv.find(a=>a.startsWith('--'+key+'='))?.split('=')[1]
async function play(browser,width,height){
 const engine=browser.browserType().name(),size={width,height}
 const id=engine+'-'+width+'x'+height+'-'+route
 const page=await browser.newPage({...devices['iPad (gen 7)'+(width>height?' landscape':'')],viewport:size,screen:size})
 const data={id,build,seed:483,actions:[],errors:[],photos:[],complete:false}
 results.push(data)
 const persist=()=>writeFileSync(resolve(out,id+'-route.json'),JSON.stringify(data,null,2)+'\n')
 const item=controls(page),dialog=page.getByRole('dialog')
 const press=async key=>{
  data.last=key
  await tap(page,item(key),key,120)
  data.actions.push(key)
  persist()
 }
 const type=async(selector,name)=>{
  const input=page.locator(selector)
  await tap(page,input)
  await input.fill(name)
  assert.equal(await input.inputValue(),name)
 }
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')))
 const shown=selector=>page.locator(selector).first().waitFor()
 const capture=photographs(page,id,out)
 const shot=async(...args)=>{
  const {phase,sha256}=await capture(...args)
  archivedPhoto(resolve(out,id+'-'+phase+'.jpg'),sha256)
  data.photos.push(phase)
 }
 const instructions=async()=>{
  await shown('[role="dialog"]:visible,.oak-coach:visible')
  await page.waitForTimeout(200)
  return page.evaluate(()=>{
   const sheet=document.querySelector('[role="dialog"]')
   const listed=selector=>[...(sheet||document).querySelectorAll(selector)].filter(el=>el.offsetWidth&&el.offsetHeight&&!el.disabled).map(el=>el.dataset.act)
   return {actions:listed('[data-act]'),cue:document.querySelector('.oak-coach')?.dataset.cue,highlights:listed('.oak-lit[data-act],.oak-walk[data-act]')}
  })
 }
 page.setDefaultTimeout(35000)
 page.on('pageerror',e=>data.errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)data.errors.push(r.status()+' '+r.url())})
 try{
  await observe(page)
  await seeded(data.seed)(page)
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{timeout:60000})
  await item('firstGame').waitFor()
  assert.equal(await read(),null)
  await press('settings')
  const speed=page.locator('[data-opt="speed"]')
  await speed.selectOption('2.5')
  await press('switch:reduced')
  await press('back')
  await press('firstGame')
  for(let i=0;i<3;i++)await press('storyNext')
  await type('#trainerName','Max')
  for(const k of ['meetStarters','partnerPick:4','beginJourney','enterBattle'])await press(k)
  await shown('.oak-walk:visible')
  const {trainer}=(await read()).c
  assert.equal(trainer.name,'Max')
  assert.equal(trainer.first,4)
  await shot('turn','.oak-coach',true,'lessons-turn')
  if(missed){
   await makeUpLessons({page,press,item,dialog,read,instructions,trainer})
   assert.deepEqual(data.errors,[])
   assert.deepEqual(data.photos,['turn'])
   data.complete=true
   console.log('PASS',id,data.actions.length,'taps, four explicit skips, two free catches and reload')
   return
  }
  await press('skills')
  assert.match(await page.locator('.oak-coach').innerText(),/Tackle can’t reach[\s\S]*Walk.*gold footprints/)
  await press('move')
  await shown('.oak-walk:visible')
  let named=false,deployed=false,compared=false
  const completed=[],catchOdds=[]
  for(let step=0;step<110;step++){
   const {actions,cue,highlights}=await instructions()
   const {c,b}=await read()
   assert.deepEqual(c.trainer,trainer)
   assert.deepEqual(c.skipped,[])
   if(actions.includes('citySkip'))break
   if(b?.tutorial==='catch'&&!compared&&highlights.some(k=>k.startsWith('oakWalk:'))){
    await press('capture')
    await press('aim:Poké Ball')
    const cue=page.locator('.oak-coach[data-cue="compare"]')
    assert.match(await cue.innerText(),/Compare positions/)
    await press('compare')
    await shown('.position-panel:visible')
    assert.equal(await page.locator('.oak-coach').count(),0,'The throw hint must step aside during position comparison')
    await press('back')
    await cue.waitFor()
    await press('back')
    await press('back')
    await shown('.oak-walk:visible')
    assert.deepEqual((await read()).b,b,'Comparing positions did not use a ball or move')
    compared=true
    continue
   }
   if(b?.tutorial==='catch'&&cue==='confirm'){
    const row=page.locator('.aim-panel .hit-row[data-hit="2"]:visible')
    const target=b.units.find(v=>v.uid===2)
    assert.equal(target.id,16)
    assert.equal(target.max,73)
    const preview=await row.innerText()
    assert.match(preview,/Pidgey/)
    await fit(page,'.aim-panel .hit-row[data-hit="2"]')
    if(await item('catchDetails').count()){
     assert.equal(target.hp,40)
     assert.match(preview,/50%/)
     assert.match(await item('confirm').innerText(),/Throw · 50%/)
     const before=await read()
     await press('catchDetails')
     const text=await dialog.innerText()
     assert.match(text,/40 \/ 73 HP/)
     assert.match(text,/At full HP, the chance with a Poké Ball is 22%/)
     assert.match(text,/50\.03 points → 50%/)
     await press('close')
     await item('confirm').waitFor()
     assert.deepEqual(await read(),before,'Reading odds cannot spend a ball or call the catch RNG')
     catchOdds.push([target.hp,50])
    }else{
     const next=target.hp===73?51:40
     const odds=Math.round(22+62*(73-next)/73)
     assert.ok(preview.includes(next+' / 73 HP'),preview)
     assert.ok(preview.includes('Poké Ball after hit · '+odds+'%'),preview)
     catchOdds.push([target.hp,odds])
    }
   }
   if(actions.includes('newName:1')&&!named){
    assert.equal(b.tutorial,'catch')
    assert.equal(c.box[1].id,16)
    assert.equal(c.box[1].nickname,undefined)
    assert.match(await dialog.innerText(),/Pidgey/)
    await press('newName:1')
    await type('#nickname','Waffles')
    await press('catchName:1')
    await item('review').waitFor()
    assert.match(await dialog.innerText(),/Waffles/)
    assert.equal((await read()).c.box[1].nickname,'Waffles')
    named=true
    continue
   }
   if(actions.includes('review')){
    assert.equal(b.end,'win')
    completed.push(b.tutorial)
    if(b.tutorial==='catch')assert.ok(named)
   }
   if(b?.tutorial==='catch2'&&cue&&!deployed){
    assert.ok(named)
    assert.deepEqual(b.units.filter(u=>!u.side&&u.deployed).map(u=>[u.id,u.name]),[[4,'Charmander'],[16,'Waffles']])
    deployed=true
   }
   if(cue?.startsWith('aimAt:')&&!data.photos.includes('target')){
    assert.ok(highlights.includes(cue))
    await shot('target','.target-choices',true,'lessons-target')
   }
   const action=actions.find(k=>/^(oakBegin:|switchPick:|switchYes:|replacePick:|sendNext:|enterBattle$|review$|world$)/.test(k))||
    highlights.find(k=>actions.includes(k)&&(!cue||k===cue))
   assert.ok(action,JSON.stringify({cue,actions,highlights}))
   await press(action)
  }
  assert.deepEqual(completed,['duel','catch','catch2','relay'])
  assert.deepEqual(catchOdds,[[73,41],[51,50],[40,50]])
  data.catchOdds=catchOdds
  assert.ok(named&&deployed&&compared)
  const town=(await read()).c
  assert.deepEqual(town.box.map(v=>v.id),[4,16,19])
  assert.deepEqual(town.badges,[])
  assert.equal(town.place,'viridian')
  assert.match(await item('citySkip').innerText(),/Explore Kanto/)
  await press('citySkip')
  await shown('.k-world:visible')
  for(const k of ['destinations','locate:celadon','go:celadon'])await press(k)
  await item('mission:coach3').waitFor()
  assert.equal((await read()).c.place,'celadon')
  for(const mission of ['coach3','gym3']){
   await press('mission:'+mission)
   if(await item('healBrief').count())await press('healBrief')
   await press('deploy')
   await press('enterBattle')
   await item('move').waitFor()
   const start=await read()
   assert.deepEqual(start.c.trainer,trainer)
   assert.equal(start.c.box[1].nickname,'Waffles')
   assert.deepEqual(start.c.badges,[])
   assert.deepEqual(start.b.units.filter(u=>!u.side&&u.deployed).map(u=>u.name),['Charmander','Waffles'])
   await press('auto')
   await item('review').waitFor({timeout:150000})
   const won=await read()
   assert.equal(won.b.end,'win',mission)
   assert.ok(won.b.actions>0)
   data[mission]={actions:won.b.actions,round:won.b.round,badges:won.c.badges}
   if(mission==='gym3'){
    const panel=page.locator('.badge-award')
    assert.match(await panel.innerText(),/Rainbow Badge earned/)
    assert.ok(await panel.evaluate(el=>el.parentElement.firstElementChild===el))
    assert.deepEqual(won.c.badges,[3])
    const participants=won.b.units.filter(u=>!u.side&&!u.npc&&u.deployed)
    assert.deepEqual(participants.slice(0,2).map(u=>u.name),['Charmander','Waffles'])
    await fit(page,'.badge-award,.badge-winners')
    const portraits=await panel.locator('.badge-winners .face img:visible').evaluateAll(imgs=>imgs.map(img=>({
     sheet:new URL(img.currentSrc).pathname.split('/').at(-1),ready:img.complete&&img.naturalWidth>0,
     id:1-parseFloat(img.style.left)/100-13*parseFloat(img.style.top)/100
    })))
    assert.deepEqual(portraits,participants.map(({id})=>({sheet:'faces.webp',ready:true,id})))
    await shot('badge','.badge-award',false,'badge-winners')
   }
   await press('review')
   await press('world')
   await shown('.k-world:visible')
  }
  const final=(await read()).c
  assert.deepEqual(final.trainer,trainer)
  assert.equal(final.box[1].id,16)
  assert.equal(final.box[1].nickname,'Waffles')
  assert.deepEqual(final.badges,[3])
  await page.reload({timeout:60000})
  await press('continueSlot:1')
  await shown('.k-world:visible')
  assert.deepEqual((await read()).c,final,'First Badge changed on reload')
  await press('partyHome')
  assert.match(await dialog.innerText(),/Charmander[\s\S]*Waffles/)
  assert.deepEqual(data.photos,['turn','target','badge'])
  assert.deepEqual(data.errors,[])
  data.complete=true
  console.log('PASS',id,data.actions.length,'taps, 4 lessons, named catch, 2 wins, first Badge and reload')
 }catch(e){
  data.error=e.stack
  console.error('FAIL',id,data.last,e.message.slice(0,350),(await page.locator('body').innerText().catch(()=>'')).slice(-490))
  await capture('FAIL').catch(()=>{})
  process.exitCode=1
 }finally{persist();await page.close()}
}
// Same start as the first Badge run, from a blank profile without an
// invitation. Skip the lessons one by one and take up Oak's offer later.
async function makeUpLessons({page,press,item,dialog,read,instructions,trainer}){
 const topics=['duel','catch','catch2','relay']
 for(const [n,key] of topics.entries()){
  if(n)await item('oakBegin:'+key).waitFor()
  const before=await read()
  assert.equal(communityOpen(before.c),false)
  assert.deepEqual(before.c.skipped,[0,1,2,3].slice(0,n))
  await press('oakSkip')
  if(!n){
   assert.match(await item('skipToMap:duel').innerText(),/Skip remaining/)
   await press('back')
   await item('oakSkip').waitFor()
   assert.deepEqual(await read(),before,'Cancelling a skip changed the lesson')
   await press('oakSkip')
  }
  await press('skipOakYes:'+key)
 }
 await item('cityCatch').waitFor()
 await fit(page,'[data-act="cityCatch"],[data-act="cityDo"],[data-act="citySkip"]')
 const ready=(await read()).c
 assert.ok(communityOpen(ready))
 assert.deepEqual(ready.skipped,[0,1,2,3])
 assert.deepEqual(ready.box.map(m=>m.id),[4])
 assert.match(await dialog.innerText(),/I’ll bring the Poké Balls/)
 await press('cityCatch')
 for(const [n,target] of [16,69].entries()){
  if(n){
   await press('club:enter:gear')
   await press('club:oak')
   await press('oakTrip')
  }
  await item('routeCatch:'+target).waitFor()
  assert.match(await dialog.innerText(),/Your supplies stay in your Bag/)
  await press('routeCatch:'+target)
  await item('enterBattle').waitFor()
  const checkpoint=await read()
  assert.equal(checkpoint.ctx.routeCatch,target)
  await page.reload({timeout:60000})
  await press('continueSlot:1')
  await item('enterBattle').waitFor()
  const resumed=await read()
  for(const key of ['b','ctx','c'])assert.deepEqual(resumed[key],checkpoint[key],'Restoring the field trip · '+key)
  await press('enterBattle')
  for(let i=0;i<60;i++){
   const {actions,cue,highlights}=await instructions()
   if(actions.includes('review'))break
   const key=highlights.find(k=>actions.includes(k)&&(!cue||k===cue))
   assert.ok(key,JSON.stringify({cue,actions,highlights}))
   await press(key)
  }
  await item('review').waitFor()
  const result=await read()
  assert.equal(result.b.end,'win')
  assert.equal(result.b.tutorial,topics[n+1])
  assert.deepEqual(result.c.box.map(m=>m.id),[4,16,69].slice(0,n+2))
  // A return trip has no extra closing dialogue.
  await press('review')
  await page.locator('.k-world:visible').waitFor()
  const {c}=await read()
  assert.deepEqual(c.skipped,n?[0,3]:[0,2,3])
  assert.deepEqual(c.trainer,trainer)
  assert.equal(c.place,'viridian')
  for(const key of ['bag','coins','wins','done','day','hour','seed','expeditions'])
   assert.deepEqual(c[key],ready[key],'The free field trip changed '+key)
 }
 await page.reload({timeout:60000})
 await press('continueSlot:1')
 await page.locator('.k-world:visible').waitFor()
 const {c}=await read()
 assert.deepEqual(c.box.map(m=>m.id),[4,16,69])
 assert.deepEqual(c.order,[0,1,2])
 assert.equal(await page.locator('[data-act="oakTrip"]').count(),0)
 await press('partyHome')
 assert.match(await dialog.innerText(),/Charmander[\s\S]*Pidgey[\s\S]*Bellsprout/)
}
try{
 for(const engine of [chromium,webkit]){
  if(arg('engine')&&arg('engine')!==engine.name())continue
  const browser=await engine.launch(engine===chromium?{channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']}: {})
  try{
   for(const [w,h] of [[810,1080],[1080,810]]){
    if(!arg('size')||arg('size')===w+'x'+h)await play(browser,w,h)
   }
  }finally{await browser.close()}
 }
 assert.equal(results.length,(arg('size')?1:2)*(arg('engine')?1:2))
 assert.ok(results.every(d=>d.complete))
 requireCandidate(route,candidateIdentity(site),build)
}finally{
 server.close()
 writeFileSync(resolve(out,route+'.json'),JSON.stringify(results,null,2)+'\n')
}
