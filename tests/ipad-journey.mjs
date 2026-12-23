// End-to-end touch checks. Use real buttons, the public card codec and
// validated saves in isolated profiles. No #test hooks or production writes.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium,webkit,devices} from 'playwright'
import {preview} from '../tools/server.mjs'
import {scannedGym} from './ipad-qr.mjs'
import {communityOpen} from '../src/community/access.js'
import {createMon} from '../src/roster.js'
import {encounter} from '../src/campaign.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {fresh,clear,helper,viridian,save,verify,visit} from './kanto-path.mjs'
import {observe,events,assertTouch,tap,fit as checkFit,controls,photographs,traces,traceTargets,soloLoss,comparisonChoices,completeControls} from './ipad-checks.mjs'
import {flows,defaultStarter,starters,rotating,requireCheckpoints} from './ipad-checkpoints.mjs'
import {tablets,reduced,orientations,withTabletBrowsers} from './ipad-devices.mjs'
import seeded from './seeded.cjs'
import {candidateIdentity,requireCandidate,failureEvidence} from './ipad-evidence.mjs'

const args=process.argv.slice(2)
const selected=key=>args.find(s=>s.startsWith('--'+key+'='))?.split('=')[1]
const out=resolve(process.env.IPAD_OUTPUT||'.work/ipad-qa/checks')
mkdirSync(out,{recursive:true})
const site=args.includes('--candidate')?resolve(process.env.IPAD_CANDIDATE||'.work/kanto/candidate/dist'):undefined
const build=site?candidateIdentity(site):null
const server=await preview(site)
const base='http://127.0.0.1:'+server.address().port+'/'
const link=scannedGym()
const draft=args.includes('--record-samples')
const compact=args.includes('--reduced')
const layouts=(compact?reduced:tablets).filter(([w,h])=>selected('size')?w+'x'+h===selected('size'):compact||args.includes('--all-sizes')||w*h===810*1080)
const markers={
 "waiting": "[data-act=\"firstGame\"]",
 "turn": ".oak-coach",
 "town": "[data-act=\"citySkip\"]",
 "resumed": "[data-act=\"continueSlot:1\"]",
 "target": ".target-choices",
 "range": ".oak-coach",
 "ember": "[data-act=\"confirm\"]",
 "ready": "[data-act=\"club:start\"]",
 "end-turn": ".end-turn",
 "rental": ".hud-top",
 "won": "[data-act=\"club:again\"]",
 "loss": ".retry-party",
 "hunt": "[data-act=\"deploy\"]",
 "field": ".dock",
 "compare": "[data-act=\"tryMove:1\"]",
 "selected": "[data-act=\"takePosition\"]",
 "map": ".k-world",
 "before": ".brief-heal",
 "healed": ".brief-leads",
 "leader": ".hud-top",
 "winners": ".badge-award",
 "tired": ".oak-coach",
 "switch": ".switch-forecast",
 "rested": ".oak-coach"
}
const battles=new Set(['turn','target','range','ember','end-turn','rental','field','leader','tired','rested'])
const checkSave=(c,key)=>{
 if(!key){verify(c);return save(c)}
 const ctx=contextOf(catalogByKey[key]),b=encounter(c,ctx)
 verify(c,b,ctx)
 return save(c,b,ctx)
}
const rotate=args.includes('--rotate')
if(compact)assert.ok(!rotate&&!args.includes('--starters'),'Reduced checks follow the solo loss and local hunt')
async function run(browser,size,flow,starter){
 const [width,height]=size,layout=orientations(size),engine=browser.browserType().name()
 const original=traces[layout][engine==='webkit'?'WebKit':'Chromium']
 const extra=starter&&starter!==defaultStarter[flow]?'-starter'+starter:''
 const id=[engine,width+'x'+height,flow].join('-')+extra+(rotate?'-rotate':'')
 const page=await browser.newPage({...devices['iPad (gen 7)'+(layout==='landscape'?' landscape':'')],viewport:{width,height},screen:{width,height}})
 await observe(page)
 const diagnose=failureEvidence(page,out,id)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 page.setDefaultTimeout(40000)
 const wait=ms=>page.waitForTimeout(ms)
 const item=controls(page)
 const shown=selector=>page.locator(selector+':visible').first().waitFor()
 const touch=k=>tap(page,item(k),k,85)
 const raw=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')))
 const capture=photographs(page,id,out,draft)
 const photos=[]
 const photo=async(...args)=>photos.push(await capture(...args))
 const shot=name=>photo(name,markers[name],battles.has(name),flow+'-'+name)
 const turnScreen=async(key,phase)=>{
  if(!rotate)return
  const before=await raw()
  const {width,height}=page.viewportSize()
  await page.setViewportSize({width:height,height:width})
  await page.waitForFunction(w=>innerWidth===w,height)
  await wait(430)
  await fit(key)
  assert.deepEqual(await raw(),before,'Rotation at '+key+' must preserve the save')
  await photo(phase+'-rotated',markers[phase],battles.has(phase),flow+'-'+phase)
 }
 const start=async (data,fragment='')=>{
  await page.addInitScript(d=>{
   if(location.protocol!=='http:')return
   localStorage.setItem('pwt-options',JSON.stringify({sound:false,reduced:true,speed:2.5,quality:'High'}))
   if(d&&!localStorage.getItem('ptac-kanto-3-1')){
    localStorage.setItem('ptac-kanto-3-slot','1')
    localStorage.setItem('ptac-kanto-3-1',JSON.stringify(d))
   }
  },data)
  await page.goto(base+fragment,{timeout:60000})
  await page.locator('#boot.gone').waitFor({state:'attached',timeout:45000})
  await page.locator('#boot').waitFor({state:'hidden'})
  if(data)await touch('continueSlot:1')
 }
 const fit=selector=>checkFit(page,selector)
 try{
  if(flow==='slots'){
   // A ready sibling skipped all four lessons. The selected trainer
   // has played only one. Never borrow the sibling's unlocked profile.
   const sibling=viridian(25,491),selected=fresh(7,483)
   sibling.trainer.name='Ocean'
   selected.trainer.name='Jay'
   selected.trainer.number=48129
   clear(selected,'duel')
   const other=JSON.stringify(checkSave(sibling))
   const active=JSON.stringify(checkSave(selected))
   await page.addInitScript(([first,second])=>{
    if(localStorage.getItem('ptac-kanto-3-slot'))return
    localStorage.setItem('ptac-kanto-3-1',first)
    localStorage.setItem('ptac-kanto-3-2',second)
    localStorage.setItem('ptac-kanto-3-slot','2')
   },[other,active])
   await start(null,link)
   const dialog=page.getByRole('dialog')
   const progress=async count=>{
    const next=dialog.locator('[data-act="continueSlot:2"]')
    await next.waitFor()
    const text=await dialog.innerText()
    assert.match(text,/Storm Gym[\s\S]*Storm Badge[\s\S]*Jay/)
    assert.ok(text.includes(count+' of 4 lessons complete'))
    assert.doesNotMatch(text,/Ocean/)
    assert.equal(await item('club:start').count(),0)
    assert.equal(await dialog.locator('[data-act="firstGame"]').count(),0)
    assert.equal(new URL(page.url()).hash,link)
    await tap(page,next,'continueSlot:2')
   }
   await progress(1)
   await item('oakBegin:catch').waitFor()
   await touch('oakSkip')
   await touch('back')
   await item('oakBegin:catch').waitFor()
   const chosen=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-2')).c)
   assert.deepEqual((await chosen()).skipped,[])
   await touch('oakSkip');await touch('skipOakYes:catch')
   await item('oakBegin:catch2').waitFor()
   await page.reload()
   await page.locator('#boot').waitFor({state:'hidden'})
   await progress(2)
   await item('oakBegin:catch2').waitFor()
   assert.deepEqual((await chosen()).skipped,[1])
   assert.deepEqual((await chosen()).trainer,selected.trainer)
   for(const key of ['catch2','relay']){
    assert.equal(communityOpen(await chosen()),false)
    await touch('oakSkip');await touch('skipOakYes:'+key)
   }
   await touch('citySkip')
   await item('club:start').waitFor()
   assert.equal(new URL(page.url()).hash,'')
   const complete=await chosen()
   assert.ok(communityOpen(complete))
   assert.deepEqual(complete.skipped,[1,2,3])
   assert.deepEqual(complete.trainer,selected.trainer)
   assert.equal(await page.evaluate(()=>localStorage.getItem('ptac-kanto-3-1')),other)
   await photo('returned','[data-act="club:start"]',false,'invite-ready')
  }
  if(flow==='invite'||flow==='lessons'){
   await seeded(483)(page)
   await start(null,link)
   const modal=page.getByRole('dialog')
   await modal.waitFor()
   assert.match(await modal.innerText(),/Storm Gym/)
   assert.match(await modal.innerText(),/Storm Badge/)
   assert.ok(await modal.locator('[data-act="firstGame"]').isVisible())
   assert.equal(await modal.locator('[data-act^="club:"],[data-act*=":invite"]').count(),0)
   assert.equal(await raw(),null)
   await shot('waiting')
   await touch('firstGame')
   await touch('storySkip')
   await shown('#trainerName')
   assert.match(await page.locator('.name-start').innerText(),/nickname.*Friends/)
   await page.locator('#trainerName').fill('Max')
   await touch('meetStarters');await touch('partnerPick:'+starter);await touch('beginJourney')
   await touch('enterBattle')
   await shown('.oak-walk')
   assert.equal(communityOpen((await raw()).c),false)
   assert.equal((await raw()).c.box[0].id,starter)
   assert.equal(new URL(page.url()).hash,link)
   assert.equal((await item('move').innerText()).trim(),'Walk')
   assert.equal((await item('skills').innerText()).trim(),'Moves')
   assert.match(await page.locator('.oak-coach').innerText(),/Hold a blue tile/)
   assert.equal(await page.locator('.dock .keyhint:visible').count(),0)
   const goal=await page.locator('.obj').first().boundingBox()
   const oak=await page.locator('.oak-coach').boundingBox()
   assert.ok(oak.x>=goal.x+goal.width||oak.y>=goal.y+goal.height)
   await shot('turn')
  }
  if(flow==='lessons'){
   const trainer=(await raw()).c.trainer
   const hints=new Set()
   let resumed=false
   for(let i=0;i<115;i++){
    await shown('[role="dialog"],.oak-coach')
    await wait(190)
    const state=await page.evaluate(()=>{
     const modal=document.querySelector('[role="dialog"]')
     const hint=document.querySelector('.oak-coach')
     const actions=[...(modal||document).querySelectorAll('[data-act]:not(:disabled)')].filter(v=>v.offsetWidth).map(v=>v.dataset.act)
     const lit=[...document.querySelectorAll('.oak-lit[data-act],.oak-walk[data-act]')].filter(e=>e.offsetWidth&&!e.disabled).map(e=>e.dataset.act)
     return {actions,cue:hint?.dataset.cue,text:hint?.innerText,lit}
    })
    const {actions:buttons,cue}=state
    const current=(await raw()).c
    assert.deepEqual(current.trainer,trainer)
    assert.deepEqual(current.skipped,[])
    assert.equal(new URL(page.url()).hash,link)
    assert.ok(!buttons.some(k=>k.startsWith('club:')))
    if(buttons.includes('citySkip')){
     assert.ok(communityOpen(current))
     assert.deepEqual(current.done,[0,1,2,3])
     assert.deepEqual(current.box.map(v=>v.id),[starter,16,69])
     assert.match(await item('citySkip').innerText(),/Open challenge/)
     await shot('town')
     await touch('citySkip')
     break
    }
    if(buttons.includes('oakBegin:catch')&&!resumed){
     assert.equal(communityOpen(current),false)
     await page.reload()
     const dialog=page.getByRole('dialog')
     await dialog.locator('[data-act="continueSlot:1"]').waitFor()
     assert.match(await dialog.innerText(),/Storm Gym/)
     assert.match(await dialog.innerText(),/1 of 4 lessons complete/)
     assert.equal(await item('club:start').count(),0)
     await shot('resumed')
     resumed=true
     await touch('continueSlot:1')
     continue
    }
    if(buttons.includes('pickTracks:69')&&current.grassPick!==69){
     await touch('pickTracks:69')
     continue
    }
    if(state.text?.includes('picture next to Target')){
     assert.match(cue,/^aimAt:/)
     const portrait=item(cue)
     assert.equal(await portrait.evaluate(el=>el.closest('.target-choices')?.querySelector('small')?.textContent),'Target')
     const name=(await raw()).b.units.find(v=>v.uid===Number(cue.slice(6))).name
     assert.ok((await portrait.getAttribute('aria-label')).startsWith('Target '+name))
     assert.ok(state.text.includes(name))
     if(!hints.has('target'))await shot('target')
     hints.add('target')
    }
    const action=buttons.find(k=>/^(oakBegin:|switchPick:|switchYes:|replacePick:|sendNext:|enterBattle$|review$|world$)/.test(k))||
     state.lit.find(k=>buttons.includes(k)&&(!cue||k===cue))
    assert.ok(action,JSON.stringify(state))
    await touch(action)
   }
   await item('club:start').waitFor()
   assert.ok(resumed&&hints.has('target'))
   assert.equal(new URL(page.url()).hash,'')
   assert.deepEqual((await raw()).c.trainer,trainer)
   await shot('ready')
  }
  if(flow==='range'){
   const c=fresh(4,3)
   clear(c,'duel');clear(c,'catch');c.grassPick=69
   const d=checkSave(c,'catch2')
   assert.deepEqual(d.b.units.map(v=>[v.id,v.hp]).filter(([id])=>id!==16),[[4,81],[69,76]])
   await start(d)
   await touch('oakWalk:39')
   await shown('.palette.skills')
   assert.match(await page.locator('.palette.skills').innerText(),/Bellsprout/)
   assert.match(await item('aim:False Swipe').innerText(),/Out of reach/)
   assert.match(await item('aim:Ember').innerText(),/−57 HP/)
   assert.match(await page.locator('.oak-coach').innerText(),/False Swipe can’t reach[\s\S]*Check Ember/)
   await shot('range')
   await turnScreen('.palette.skills','range')
   await touch('aim:Ember')
   await touch('aimAt:'+d.b.mark)
   const result=page.locator('[data-hit="'+d.b.mark+'"]')
   assert.match(await result.innerText(),/−57 HP[\s\S]*19 \/ 76 HP/)
   await shot('ember')
   await turnScreen('.aim-panel','ember')
   await touch('confirm')
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')).b?.actions>0)
   const actual=(await raw()).b
   assert.equal(actual.report[0].damage,57)
   assert.equal(actual.report[0].kos,0)
  }
  if(flow==='invite'){
   const modal=page.getByRole('dialog')
   if(starter===25){
   await tap(page,page.locator('.oak-walk'),await page.locator('.oak-walk').getAttribute('data-act'))
   await shown('.oak-coach[data-cue="wait"]')
   await shown('.palette.skills')
   await fit('.end-turn,.dock,.palette.skills,.oak-coach')
   const end=page.locator('.end-turn')
   assert.ok(await end.isVisible())
   assert.equal(await page.locator('[data-act="wait"]:visible').count(),1)
   await shot('end-turn')
   await turnScreen('.end-turn,.dock,.palette.skills,.oak-coach','end-turn')
   await touch('wait')
   await page.locator('.palette.skills').waitFor({state:'hidden'})
   await shown('.oak-coach')
   }
   await touch('oakSkip');await touch('skipOakYes:duel')
   await item('oakBegin:catch').waitFor()
   assert.equal(communityOpen((await raw()).c),false)
   await touch('oakSkip');await touch('skipToMap:catch')
   await item('club:start').waitFor()
   assert.equal(new URL(page.url()).hash,'')
   const profile=(await raw()).c
   assert.equal(profile.trainer.name,'Max')
   assert.deepEqual(profile.skipped,[0,1,2,3])
   assert.ok(communityOpen(profile))
   assert.match(await modal.innerText(),/Storm Gym/)
   await fit('.cl-panel,.dialog-head,.dialog-body,.foot')
   await shot('ready')
   await touch('club:partner:visit:loan')
   await shown('.cl-partner')
   assert.equal(await page.locator('.cl-partner').count(),6)
   await touch('club:prepare')
   await touch('club:start')
   await shown('.hud-top')
   await shot('rental')
   await touch('auto')
   await item('club:again').waitFor({timeout:120000})
   assert.match(await modal.innerText(),/Victory/i)
   assert.deepEqual((await raw()).c,profile)
   await shot('won')
  }
  if(flow==='rematch'){
   // Replay from the opening, never write a position or a hit. These
   // partners used their level-four training choices. The two heights
   // differ, unlike the neutral arithmetic fixture in flail-history.
   const c=viridian(25,46)
   visit(c,'cerulean');helper(c,129,4)
   c.box[0].skills=[1]
   Object.assign(c.box[1],createMon(129,4,15),{skills:[0]})
   c.seed=26318
   await start(checkSave(c,'coach1'))
   const board=async(uid,count,hp)=>{
    await page.waitForFunction(({uid,count})=>{
     const b=JSON.parse(localStorage.getItem('ptac-kanto-3-1')).b
     return b.cur===uid&&(b.actions||0)===count
    },{uid,count})
    await item('move').waitFor()
    const {b}=await raw()
    assert.deepEqual(b.units.map(v=>v.hp),hp)
    assert.equal(b.weather,'Rain')
    return b
   }
   const hit=uid=>page.locator('[data-hit="'+uid+'"]:visible').first()
   const pick=async(move,cell,target)=>{
    await touch('skills')
    // Flail defaults to the nearer Goldeen. Keep that target until the
    // player explicitly picks the other opponent for the two angle checks.
    if(target)assert.equal(await page.locator('.read-match').getAttribute('data-vs'),'4')
    await touch('aim:'+move);await touch('compare')
    if(target){
     assert.equal(await page.locator('.position-title b').innerText(),'Goldeen')
     await touch('compareUnit:'+target)
    }
    await touch('position:'+cell)
   }
   const walk=async()=>{
    await touch('takePosition')
    await item('confirm').waitFor()
   }
   await board(1,0,[86,70,80,84])
   await pick('Thunderbolt',36)
   await walk()
   assert.match(await hit(3).innerText(),/−43 HP/)
   assert.match(await hit(4).innerText(),/−40 HP/)
   await touch('confirm')
   await board(2,2,[52,70,37,44])
   await pick('Tackle',39)
   await walk()
   assert.match(await hit(3).innerText(),/−18 HP/)
   await touch('confirm')
   const save=await board(2,5,[13,39,19,44])
   assert.deepEqual([save.units[1].max,save.units[1].energy],[70,5])
   await pick('Flail',25,3)
   const choices=page.locator('.position-list [data-act]:visible')
   assert.deepEqual((await choices.allInnerTexts()).map(t=>t.replace(/\s+/g,' ').trim()),[
    '3 5, 2 −19 HP Flank 1 foe can hit you','3 4, 3 −18 HP Front 1 foe can hit you'])
   assert.match(await hit(3).innerText(),/−18 HP[\s\S]*1 \/ 80 HP/)
   await photo('front','.position-list',true,'front')
   await walk()
   assert.equal((await item('move').innerText()).trim(),'Undo')
   assert.equal((await raw()).b.units[1].i,25)
   assert.match(await page.locator('.aim-panel').innerText(),/They get 2 turns before you/)
   await touch('move')
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')).b.units[1].i===38)
   assert.deepEqual((await raw()).b,save,'Undo must restore all HP, EP, terrain, clock and RNG')
   await pick('Flail',15,3)
   assert.match(await hit(3).innerText(),/Knockout[\s\S]*−19 HP[\s\S]*0 \/ 80 HP/)
   await photo('flank','.position-list',true,'flank')
   await walk()
   const timing=(await page.locator('.aim-panel').innerText()).replace(/\s+/g,' ')
   assert.match(timing,/4 \/ 6 EP left/)
   assert.match(timing,/They get 1 turn before you/)
   await touch('confirm')
   const ko=await board(1,6,[13,39,0,44])
   assert.deepEqual(ko.report[0].last,{user:2,move:'Flail',target:3,hp:19,round:1,ko:true})
   assert.equal(ko.units[1].energy,4)
   await touch('skills');await touch('aim:Thunderbolt');await touch('aimAt:4')
   assert.match(await hit(4).innerText(),/−40 HP[\s\S]*4 \/ 84 HP/)
   await touch('confirm')
   await board(2,8,[0,39,0,4])
   await pick('Flail',26)
   await walk()
   await touch('confirm')
   await item('review').waitFor()
   const {b}=await raw()
   assert.equal(b.end,'win')
   assert.deepEqual(b.report[0].last,{user:2,move:'Flail',target:4,hp:4,round:2,ko:true})
   assert.deepEqual([b.report[0].kos,b.report[0].damage],[2,164])
   await photo('win','[data-act="review"]',false,'rematch-win')
   await touch('review');await touch('world')
   await touch('mission:gym1')
   assert.match(await item('healBrief').innerText(),/Pikachu fainted/)
   assert.match(await page.locator('.brief-team').innerText(),/Magikarp.*alone/)
   await touch('deploy');await touch('enterBattle')
   await shown('.hud-top')
   const solo=(await raw()).b.units.filter(v=>!v.side)
   assert.deepEqual(solo.filter(v=>v.deployed).map(v=>v.id),[129],'Battle still accepts a solo start')
   assert.deepEqual(solo.filter(v=>v.reserve).map(v=>[v.id,v.hp]),[[25,0]])
  }
  if(flow==='recovery'){
   // A rainy hunt where the 69% Net Ball misses and the follow-up Great Ball catches.
   const c=viridian(25,1692)
   visit(c,'cerulean')
   await start(checkSave(c,'coach1'))
   await touch('auto')
   await item('findPartner').waitFor({timeout:120000})
   await touch('findPartner');await touch('deploy')
   await item('move').waitFor()
   await wait(680)
   const hunt=await raw()
   assert.equal(hunt.c.place,'cerulean')
   assert.equal(hunt.b.mode,'Expedition')
   assert.deepEqual(hunt.b.units.map(v=>v.id),[25,129,79])
   const xy=await page.locator('.unit-hp.red .health[aria-label^="Magikarp"]').evaluate(el=>{
    const r=el.getBoundingClientRect()
    return [Math.round(r.x+r.width/2),Math.round(r.bottom+innerWidth*.024)]
   })
   await page.touchscreen.tap(...xy)
   await item('tryMove:ball').waitFor()
   assert.match(await item('tryMove:ball').innerText(),/Net Ball[\s\S]*69%/)
   await touch('tryMove:ball');await touch('position:37');await touch('takePosition')
   assert.match(await item('confirm').innerText(),/69%/)
   await touch('confirm')
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')).b.round===2)
   await item('move').waitFor()
   const miss=(await raw()).b
   assert.deepEqual(miss.captured,[])
   assert.equal(miss.bag['Net Ball'],0)
   assert.ok(miss.log.some(msg=>msg.includes('Magikarp broke free')))
   await touch('capture');await touch('aim:Great Ball');await touch('aimAt:2')
   assert.match(await item('confirm').innerText(),/40%/)
   await touch('confirm')
   const prompt=page.getByRole('dialog')
   await prompt.waitFor()
   assert.match(await prompt.innerText(),/bring Magikarp home/i)
   const before=await raw()
   assert.deepEqual(before.b.captured,[2])
   assert.equal(before.b.bag['Great Ball'],1)
   await photo('caught','[data-act="runWild"]',false,'caught')
   // Leave the document so the browser really hides the page. Headless
   // tabs can both remain visible merely by switching the active tab.
   await page.evaluate(()=>{
    for(const key of ['pagehide','visibilitychange'])addEventListener(key,e=>{
     if(e.isTrusted&&(key==='pagehide'||document.hidden))sessionStorage.setItem('seen-'+key,'yes')
    },true)
   })
   await page.goto('about:blank')
   await wait(340)
   await page.goBack({timeout:60000})
   await page.locator('#boot').waitFor({state:'hidden'})
   assert.deepEqual(await page.evaluate(()=>[sessionStorage.getItem('seen-pagehide'),sessionStorage.getItem('seen-visibilitychange'),document.visibilityState]),['yes','yes','visible'])
   if(await item('continueSlot:1').count())await touch('continueSlot:1')
   if(await prompt.locator('[data-act="back"]').count())await touch('back')
   await item('move').waitFor()
   const after=await raw()
   for(const k of ['c','b','ctx'])assert.deepEqual(after[k],before[k],k+' after suspension')
   assert.match(await item('runWild').innerText(),/Keep 1/)
   await photo('resumed','[data-act="runWild"]',true,'restored-expedition')
   await touch('runWild');await touch('confirmRun')
   await touch('newName:1')
   const nickname=page.locator('#nickname')
   await nickname.tap();await nickname.fill('Splash')
   await touch('catchName:1');await touch('world')
   await shown('.k-world')
   const now=(await raw()).c
   assert.equal(now.hour,before.c.hour+1)
   assert.equal(now.box[1].id,129)
   assert.equal(now.box[1].nickname,'Splash')
   assert.equal(now.box[1].met.ball,'Great Ball')
   assert.equal(now.box[1].level,4)
   assert.deepEqual(now.order,[0,1])
   await touch('mission:coach1')
   assert.match(await page.locator('.brief-team').innerText(),/Splash/)
   await touch('deploy');await touch('enterBattle')
   await item('move').waitFor()
   const team=(await raw()).b.units.filter(u=>!u.side&&!u.reserve)
   assert.deepEqual(team.map(v=>v.name),['Pikachu','Splash'])
  }
  if(flow==='targets'){
   // A real training loss takes this seed to the rainy Magikarp and Slowpoke outing.
   const c=viridian(25,46)
   visit(c,'cerulean')
   await start(checkSave(c,'coach1'))
   await item('move').waitFor()
   await touch('auto')
   await item('findPartner').waitFor({timeout:120000})
   const saved=await raw()
   assert.equal(saved.b.end,'loss')
   const advice=await page.locator('.retry-party').innerText()
   await soloLoss(page)
   assert.ok(advice.includes(saved.b.report[0].best.move))
   assert.doesNotMatch(advice,/Voltorb/)
   await shot('loss')
   await touch('findPartner')
   await item('deploy').waitFor()
   await shot('hunt')
   await touch('deploy')
   await item('runWild').waitFor()
   await item('move').waitFor()
   await wait(700)
   const hunt=(await raw()).b
   assert.deepEqual(hunt.units.map(v=>v.id),[25,129,79])
   await shot('field')
   const replay=width*height===810*1080
   const taps=replay?original.map(({xy},i)=>({xy,target:traceTargets[layout][i]})):
    await page.locator('.unit-hp.red .health').evaluateAll(nodes=>nodes.map(el=>{
     const r=el.getBoundingClientRect()
     const target=el.getAttribute('aria-label').match(/^(Magikarp|Slowpoke)/)?.[0]
     return {target,xy:[Math.round(r.x+r.width/2),Math.round(r.bottom+innerWidth*.024)]}
    }))
   assert.equal(taps.length,replay?5:2)
   assert.deepEqual(new Set(taps.map(t=>t.target)),new Set(['Magikarp','Slowpoke']))
   // The 3D labels can mount in either order as their models finish
   // loading. Keep the historical order and make other views compare
   // the same two portraits in a repeatable order.
   if(!replay)taps.sort((a,b)=>a.target.localeCompare(b.target))
   const report=[]
   for(const [i,{xy,target}] of taps.entries()){
    await events(page,true)
    await page.touchscreen.tap(...xy)
    await wait(370)
    const log=await events(page,true)
    report.push({xy,target,log})
    writeFileSync(resolve(out,id+'-touch.json'),JSON.stringify(report,null,2))
    assertTouch(log,xy.join(','),true)
    await comparisonChoices(page,target)
    await completeControls(page.locator('[data-act^="tryMove:"]:visible'),5)
    const content=page.locator('.vs-dialog .dialog-body:visible')
    assert.match(await content.locator('.vs-content > p').innerText(),/Catch rates assume your best ball/)
    const crop=await content.evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
    assert.ok(crop.every(n=>n<=2),'Catch options or the odds explanation are cut off · '+crop)
    if(!i){
     await shot('compare')
     await touch('tryMove:1')
     await item('takePosition').waitFor()
     assert.equal(await page.locator('.position-panel .panel-head strong').innerText(),'Thunder Wave')
     assert.equal(await page.locator('.position-title b').innerText(),target)
     await touch('back')
    }
    await touch('close')
    assert.deepEqual((await raw()).b,hunt,'Comparing moves spent a turn or changed the field')
   }
   // Fast consecutive deliberate taps still open the preview.
   await events(page,true)
   await page.touchscreen.tap(...taps[1].xy)
   const centre=await item('tryMove:0').evaluate(el=>{
    const {left,top,width,height}=el.getBoundingClientRect()
    const x=left+width/2,y=top+height/2
    return !el.disabled&&width&&height&&el.contains(document.elementFromPoint(x,y))?[x,y]:null
   })
   assert.ok(centre,'The first move must be tappable on arrival')
   await page.touchscreen.tap(...centre)
   await item('takePosition').waitFor()
   const log=await events(page,true),first=log.findIndex(e=>e.type==='pointerdown')
   const second=log.findIndex((e,i)=>i>first&&e.type==='pointerdown')
   assert.ok(second>first,'Expected two distinct touches')
   assertTouch(log.slice(0,second),'first fast tap',true)
   assertTouch(log.slice(second),'tryMove:0')
   const gap=log[second].time-log.find(e=>e.type==='pointerup').time
   assert.ok(gap>=0&&gap<500,'Second tap took '+gap+' ms')
   assert.equal(await page.locator('.position-panel .panel-head strong').innerText(),'Thunderbolt')
   assert.equal(await page.locator('.position-title b').innerText(),taps[1].target)
   assert.match(await page.locator('.position-title span').innerText(),/3 of \d+ positions/)
   await completeControls(page.locator('.position-list .position-choice'),3)
   await completeControls(item('takePosition'),1)
   // Both splash forecasts must fit above Walk on the first portrait view.
   if(layout==='portrait')await completeControls(page.locator('.position-details .hit-row'),2)
   assert.deepEqual((await raw()).b,hunt,'Fresh tap should preview without walking or attacking')
   writeFileSync(resolve(out,id+'-fast.json'),JSON.stringify({gap,log},null,2))
   await shot('selected')
   // A choice in Moves must survive the walk preview, even though the
   // first portrait in the list is Magikarp and both are in the splash.
   await touch('back');await touch('close');await touch('skills')
   await touch('compareFoe:3');await touch('aim:Thunderbolt');await touch('compare')
   assert.equal(await page.locator('.position-title b').innerText(),'Slowpoke')
   assert.equal(await page.locator('.position-details .hit-row').first().getAttribute('data-hit'),'3')
   assert.deepEqual((await raw()).b,hunt,'Changing the comparison target must not spend a turn')
  }
  if(flow==='town'){
   const c=viridian(25,483)
   c.cityStep=0
   c.bag['Thunder Stone']=1
   helper(c,16,6)
   c.box[1].nickname='Waffles'
   await start(checkSave(c))
   const dialog=page.getByRole('dialog')
   assert.match(await item('cityDo').innerText(),/Tour town/)
   assert.match(await item('citySkip').innerText(),/Explore Kanto/)
   await photo('tour','[data-act="cityDo"]',false,'tour')
   await touch('cityDo')
   await item('rest').waitFor()
   assert.equal((await raw()).c.cityStep,1)
   await touch('world')
   assert.match(await dialog.innerText(),/Stock up for the road/)
   await touch('citySkip')
   await shown('.k-world')
   assert.equal((await raw()).c.cityStep,5)
   await touch('club:enter:gear')
   const message=page.locator('[data-act^="club:msg:"]:visible').filter({hasText:'The long way around'})
   await tap(page,message,'club:msg:2')
   assert.match(await dialog.innerText(),/Race you there!/)
   await touch('club:accept:2')
   assert.match(await dialog.innerText(),/You’re on! See you on Route 22![\s\S]*Rival · Route 22 it is![\s\S]*Tracking in your Journal/)
   assert.equal((await raw()).c.focus,'west')
   assert.equal(await item('club:accept:2').count(),0)
   await photo('reply','[data-act="club:locate:r22"]',false,'reply')
   for(const k of ['club:gear:inbox','club:exit','partyHome','detail:0','profile:gear','evolve:0'])await touch(k)
   assert.match(await dialog.innerText(),/Evolution is permanent.*Thunder Stone/)
   await touch('evolveYes:0')
   await item('profile:bio').waitFor()
   assert.match(await dialog.innerText(),/Pikachu evolved into Raichu!/)
   await photo('evolved','[data-act="profile:bio"]',false,'evolved')
   await touch('profile:bio')
   const saved=(await raw()).c
   assert.equal(saved.box[0].id,26)
   assert.equal(saved.box[1].nickname,'Waffles')
   assert.deepEqual(saved.box[0].moves,c.box[0].moves)
   assert.ok(!saved.bag['Thunder Stone'])
   await page.reload()
   await page.locator('#boot').waitFor({state:'hidden'})
   await touch('continueSlot:1')
   await shown('.k-world')
   await touch('partyHome')
   assert.match(await dialog.innerText(),/Raichu[\s\S]*Waffles/)
   assert.deepEqual((await raw()).c,saved)
  }
  if(flow==='care'){
   const c=viridian(25,46)
   visit(c,'cerulean');helper(c,129,6);clear(c,'coach1')
   c.box[0].condition=0
   await start(checkSave(c))
   await shown('.k-world')
   // The pan/zoom surface deliberately extends beyond its viewport. Bound
   // the viewport, and apply clipping checks to the actual controls.
   const checkMap=async()=>{
    const {width:w,height:h}=page.viewportSize()
    const mapBox=await page.locator('.k-map').boundingBox()
    assert.ok(mapBox.x>=0&&mapBox.y>=0&&mapBox.x+mapBox.width<=w+1&&mapBox.y+mapBox.height<=h+1)
    assert.ok(mapBox.width>=w*(w<h ? .99 : .65)&&mapBox.height>=h*.5,'The city sidebar squeezed the map')
    assert.equal(await page.locator('.k-explore:visible').count(),Number(w<h))
    await fit('[data-act="hubPlaces"],[data-act="mission:gym1"]')
   }
   await checkMap()
   await shot('map')
   await turnScreen('[data-act="hubPlaces"],[data-act="mission:gym1"]','map')
   if(rotate)await checkMap()
   await touch('mission:gym1')
   assert.match(await item('healBrief').innerText(),/Pikachu fainted/)
   assert.ok(await item('deploy').isEnabled())
   assert.ok(await item('healBrief').evaluate(el=>el.nextElementSibling?.dataset.act==='deploy'))
   await fit('.k-quest .foot,.brief-heal')
   await shot('before')
   await turnScreen('.brief-heal','before')
   // After healing, Formation can move under the previous tap. In portrait
   // that same point can fall on Type matchups. Neither was touched.
   const restingButtons=()=>page.locator('.k-quest [data-act="formation"],.k-quest [data-act="matchups"]').evaluateAll(nodes=>nodes.map(el=>{
    const css=getComputedStyle(el)
    return [el.dataset.act,css.backgroundColor,css.filter]
   }))
   const resting=await restingButtons()
   assert.equal(resting.length,2)
   await touch('healBrief')
   assert.equal(await item('healBrief').count(),0)
   assert.match(await page.locator('.brief-leads').innerText(),/2 on field/i)
   const after=(await raw()).c
   assert.equal(after.coins,c.coins);assert.equal(after.hour,c.hour)
   assert.equal(after.box[0].condition,undefined)
   await shot('healed')
   assert.deepEqual(await restingButtons(),resting,'Healing highlighted another control')
   await turnScreen('.brief-leads','healed')
   if(rotate)assert.deepEqual(await restingButtons(),resting,'Rotation highlighted another control')
   await touch('deploy');await touch('enterBattle')
   await shown('.hud-top');await wait(1000);await shot('leader')
  }
  if(flow==='badge'){
   const c=viridian(4,483)
   visit(c,'celadon');helper(c,16,6);c.box[1].nickname='Waffles';clear(c,'coach3')
   await start(checkSave(c,'gym3'))
   await item('move').waitFor()
   await touch('auto')
   await shown('.badge-award')
   const title=page.locator('.badge-award')
   assert.match(await title.innerText(),/Rainbow Badge earned/)
   assert.equal(await title.locator('.badge-winners .face').count(),2)
   const b=(await raw()).b
   assert.equal(b.end,'win')
   assert.deepEqual(b.units.filter(v=>!v.side&&v.deployed).map(v=>v.name),['Charmander','Waffles'])
   assert.ok(await title.evaluate(el=>el.parentElement.firstElementChild===el))
   await fit('.badge-award,.badge-winners')
   await shot('winners')
   await turnScreen('.badge-award','winners')
   assert.match(await title.innerText(),/Rainbow Badge earned/)
   await touch('review');await touch('world')
   await shown('.k-world')
   assert.ok((await raw()).c.done.includes(catalogByKey.gym3.n))
  }
  if(flow==='relay'){
   const c=fresh(4,43)
   for(const key of ['duel','catch','catch2'])clear(c,key)
   await start(checkSave(c,'relay'))
   await shown('.oak-coach')
   assert.match(await page.locator('.oak-coach').innerText(),/4\/6 EP/)
   await shot('tired')
   const tired=(await raw()).b
   assert.equal(tired.units[0].energy,4)
   assert.equal(tired.cur,tired.units[0].uid)
   await touch('switch');await touch('switchPick:3')
   assert.match(await page.locator('.switch-forecast').innerText(),/They get 2 turns before Rattata acts/)
   const timing=page.locator('.switch-timing summary')
   await tap(page,timing)
   assert.match(await page.locator('.switch-timing').innerText(),/Recall 18/)
   await tap(page,timing)
   await shot('switch')
   await touch('switchYes:3')
   await shown('.oak-coach')
   assert.match(await page.locator('.oak-coach').innerText(),/Charmander now has [56]\/6 EP/)
    const rested=(await raw()).b
    assert.ok(rested.units[0].reserve)
    assert.ok(rested.units[0].energy>4&&rested.units[0].energy<=6)
    assert.equal(rested.cur,2,'Pidgey acts while the incoming partner gets ready')
    assert.ok(!rested.units[2].reserve&&rested.units[2].at>rested.time)
    assert.equal(rested.units[2].i,tired.units[0].i)
    assert.ok((await page.locator('.oak-coach').innerText()).includes(rested.units[0].energy+'/6 EP'))
   await shot('rested')
  }
  requireCheckpoints(flow,starter,rotate,photos)
  assert.deepEqual(errors,[])
  console.log(draft?'SAMPLED':'PASS',id)
 }catch(e){
  console.error('FAIL',id,errors,e.message.slice(0,400))
  await diagnose(e)
  throw e
 }finally{await page.close()}
}
const results=[]
try{
 for(const engine of [webkit,chromium]){
  if(selected('engine')&&selected('engine')!==engine.name())continue
  const jobs=[]
  for(const size of layouts){
   const layout=orientations(size)
   if(selected('layout')&&layout!==selected('layout'))continue
   for(const flow of compact?['targets']:rotate?rotating:flows){
    if(selected('flow')&&flow!==selected('flow'))continue
    const picks=defaultStarter[flow]?(selected('starter')?[Number(selected('starter'))]:args.includes('--starters')?starters:[defaultStarter[flow]]):[null]
    for(const starter of picks){
     if(starter!==null)assert.ok(starters.includes(starter))
     jobs.push({layout,size,flow,starter})
    }
   }
  }
  const before=results.length
  await withTabletBrowsers(engine,jobs,async(browser,job)=>{
   let error
   try{await run(browser,job.size,job.flow,job.starter)}catch(e){error=e.stack;process.exitCode=1}
   results.push({engine:engine.name(),version:browser.version(),...job,error,draft,rotate,build})
  })
  assert.equal(results.length-before,jobs.length,'Incomplete tablet run')
 }
 assert.ok(results.length)
 if(site)requireCandidate('during journey',candidateIdentity(site),build)
}finally{
 writeFileSync(resolve(out,'results-'+args.join('-').replaceAll('=','-')+'.json'),JSON.stringify(results,null,2))
 server.close()
}
