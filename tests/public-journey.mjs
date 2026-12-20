import openGroup from './kanto-open-group.cjs'
// Black-box journey driver. There is no #test endpoint and no state injection.
// Inspect the save written by the shipped game, and resume only through its UI.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {chromium,firefox,webkit} from 'playwright'
import {preview} from '../tools/server.mjs'
import {portraitScan} from './portrait-scan.mjs'
import {validSave} from '../src/saves.js'
import {catalogByKey,complete} from '../src/story.js'
import {travelPlan} from '../src/kanto/travel.js'
import {solutions} from './kanto-path.mjs'
import {assertKanto} from './kanto-text.mjs'

export const arg=(key,def)=>process.argv.find(a=>a.startsWith('--'+key+'='))?.slice(key.length+3)??def
export const flag=key=>process.argv.includes('--'+key)
export async function publicJourney(name,run){
 const trial=arg('run',name)
 if(!/^[A-Za-z0-9_-]+$/.test(trial))throw Error('Choose a simple report name')
 const out=resolve('.work/adventure',trial)
 mkdirSync(out,{recursive:true})
 const file=join(out,'checkpoint.json')
 const saved=flag('resume')?JSON.parse(readFileSync(file,'utf8')):null
 const cfg=saved?.cfg||{trainer:arg('trainer','River'),partner:+arg('first','1'),pick:+arg('pick','19'),speed:arg('speed','2.5'),
  difficulty:arg('difficulty','Standard'),group:arg('group','Rescue'),autoCatch:arg('catch','All Wild')}
 assert.ok([1,4,7,25].includes(cfg.partner)&&[19,69].includes(cfg.pick))
 const source=arg('url',process.argv.find(x=>/^https?:/.test(x)))
 const server=source?null:await preview(flag('candidate')?resolve('.work/kanto/candidate/dist'):undefined)
 const url=source||'http://127.0.0.1:'+server.address().port+'/'
 const origin=new URL(url).origin
 assert.ok(!new URL(url).hash)
 const mobile=flag('mobile')||flag('landscape')||name==='end-day'
 const engine=arg('engine','chromium')
 const kind={chromium,firefox,webkit}[engine]
 assert.ok([chromium,firefox,webkit].includes(kind))
 const browser=await kind.launch(kind===chromium?{channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling']}:{}).catch(e=>{
  server?.close()
  throw e
 })
 console.log(kind.name(),browser.version(),mobile?(flag('landscape')?'touch landscape':'touch portrait'):'desktop')
 const state=saved?.state
 if(state)for(const entry of state.origins)entry.origin=origin
 const context=await browser.newContext({viewport:mobile?(flag('landscape')?{width:844,height:390}:{width:390,height:844}):{width:1366,height:768},
  storageState:state,reducedMotion:flag('motion')?'no-preference':'reduce',isMobile:mobile&&kind!==firefox,hasTouch:mobile,acceptDownloads:true})
 const page=await context.newPage(),errors=[]
 const log=(...data)=>console.log(new Date().toISOString().slice(11,19),...data)
 const history=saved?.history||[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')log('Console error',m.text().slice(0,230))})
 page.on('requestfailed',r=>{
  const path=new URL(r.url()).pathname
  if(path.startsWith('/assets/')&&!r.failure()?.errorText.includes('ABORTED'))log('Asset interruption',path,r.failure()?.errorText)
 })
 page.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400)errors.push(r.status()+' '+r.url())})
 page.setDefaultTimeout(30000)
 page.setDefaultNavigationTimeout(45000)
 const pause=n=>page.waitForTimeout(n)
 const button=k=>page.locator('[data-act="'+k+'"]:visible').last()
 const has=key=>button(key).isVisible()
 const portraits=flag('portraits')?portraitScan(page,out,log):null
 // Read what the player is about to act on, including transient captions,
 // results and saved messages. No access to window.game or scripted wins.
 const readStory=flag('read-story')
 let panels=0
 const click=async el=>{
  if(readStory){
   const words=await page.locator('body').innerText()
   assertKanto(words,'Rendered screen '+(++panels))
   assert.doesNotMatch(words,/\b(?:undefined|null|NaN)\b|\[object Object\]|Silph Co\.\./)
  }
  if(portraits)await portraits.inspect(el)
  return mobile?el.tap():el.click()
 }
 const cmd=async key=>{key=await openGroup(page,key,mobile);return click(button(key))}
 const selector=s=>s.split('|').map(k=>k.startsWith('.')||k.startsWith('#')?k+':visible':'[data-act="'+k+'"]:visible').join(',')
 const wait=(keys,timeout=35000)=>page.locator(selector(keys)).first().waitFor({state:'visible',timeout})
 const first=prefix=>page.locator('[data-act^="'+prefix+'"]:visible:not(:disabled)').first()
 const any=prefix=>first(prefix).isVisible()
 const pick=prefix=>click(first(prefix))
 const text=async s=>(await page.locator(s).last().innerText()).replace(/\s+/g,' ').trim()
 const shot=async base=>{
  await pause(110)
  await page.screenshot({path:join(out,base+'.png')})
 }
 const read=async()=>{
  const d=await page.evaluate(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')))
  assert.ok(d&&validSave(d),'Slot 1 should be readable')
  return d
 }
 const journey=async()=>(await read()).c
 // Use real, unmodified snapshots for optional cross-device tests. Save
 // one copy per milestone. A failed attempt cannot replace a prior visit.
 const snapshots=new Set()
 async function remember(key,atStart){
  if(!flag('milestones')||snapshots.has(key))return
  const d=atStart||await read()
  if(atStart)assert.ok(validSave(d)&&d.ctx.league===4&&!d.ctx.rematch&&!d.b.end)
  assert.match(key,/^[a-z0-9-]+$/)
  writeFileSync(join(out,'stage-'+key+'.json'),JSON.stringify(d))
  snapshots.add(key)
 }
 const reload=async keys=>{
  const before=await read()
  await page.reload({waitUntil:'domcontentloaded'})
  await cmd('continueSlot:1')
  await wait(keys)
  const after=await read()
  assert.deepEqual(before.c,after.c)
  assert.equal(before.b?.end,after.b?.end)
 }
 const map=async()=>wait('.k-world')
 const checkpoint=async extra=>{
  await map()
  const d=await read()
  assert.equal(d.home,true,'Checkpoint must be on the map')
  assert.deepEqual(errors,[])
  const data={cfg,state:await context.storageState(),history,...extra}
  writeFileSync(file,JSON.stringify(data))
  writeFileSync(join(out,'journey.json'),JSON.stringify({cfg,history,day:d.c.day,badges:d.c.badges,caught:d.c.caught.length,ending:d.c.ending},null,1))
 }
 const settings=async()=>{
  await cmd('settings')
  for(const [k,v] of [['speed',cfg.speed],['difficulty',cfg.difficulty],['quality',arg('quality','Balanced')],['autoCatch',cfg.autoCatch]]){
   await page.locator('[data-opt="'+k+'"]').selectOption(v)
  }
  for(const [key,enabled] of [['askNext',false],['reduced',!flag('motion')]]){
   const el=button('switch:'+key)
   if((await el.evaluate(e=>e.classList.contains('on')))!==enabled)await click(el)
  }
  await cmd('back')
  await wait('firstGame')
 }
 async function intro(){
  await settings()
  await shot('00-title')
  await cmd('firstGame')
  if(flag('scenes')){
   for(let i=0;i<3;i++){
    await wait('storyNext')
    await shot('01-intro-'+i)
    await cmd('storyNext')
   }
  }else await cmd('storySkip')
  await page.locator('#trainerName').fill(cfg.trainer)
  await cmd('meetStarters');await cmd('partnerPick:'+cfg.partner);await shot('02-choose')
  await cmd('beginJourney');await wait('enterBattle')
  const c=await journey()
  assert.deepEqual(c.box.map(m=>m.id),[cfg.partner])
  await remember('rival')
  await cmd('enterBattle')
  await lessons()
 }
 // Also used after importing a solo journey with a real failed hunt.
 async function lessons(returning=false){
  const seen=new Set(),late=returning||flag('late-catches'),borrow=!returning&&late&&flag('practice-relay')
  const earlier=returning?[0]:[]
  let prev='',viridian,checkedLoans=false
  for(let i=0;i<134;i++){
   await wait('.oak-coach|.scene-caption|.result|.k-world|oakBegin:catch|oakBegin:catch2|oakBegin:relay|cityDo|citySkip|healParty|reminder|.party-grid|.shop|.recipient|.switch-list|#modal .dialog')
   await pause(mobile?195:125)
   const view=await page.evaluate(()=>{
    const shown=e=>!!e&&e.offsetWidth>0&&e.getBoundingClientRect().height>0
    const node=document.querySelector('.oak-coach')
    const dialog=shown(document.querySelector('#modal .dialog'))
    const keys=[...document.querySelectorAll((dialog?'#modal':'#hud')+' [data-act]:not(:disabled)')].filter(shown).map(e=>e.dataset.act)
    const marker=document.querySelector('.oak-pin')?.getBoundingClientRect()
    return {keys,dialog,tip:node?.innerText,cue:node?.dataset.cue,
     point:marker&&[marker.x+marker.width/2,marker.y+marker.height/2],map:shown(document.querySelector('.k-world')),
     title:document.querySelector('#modal .dialog h2')?.innerText}
   })
   const {keys:buttons,cue,point}=view
   if(cue==='switch')await remember('relay')
   if(view.map){
    if(!late||seen.has('catch2'))break
    const c=await journey(),first=c.box.length===1
    assert.deepEqual(c.skipped,[...earlier,...first?[1,2]:[2],...borrow?[]:[3]])
    if(first)viridian=c
    await shot('late-offer-'+c.box.length)
    if(borrow&&first){
     await cmd('explore')
     await wait('.oak-trip-tip')
     const notice=await text('.brief-team')
     assert.match(notice,/2 on field · 0 in reserve.+Oak’s Pidgey will cover your throws.+returns to Oak after each outing/)
     assert.match(notice,/Catch a partner with Oak first/)
     assert.equal((await journey()).box.length,1,'The loan never joins the collection')
     await shot('late-wild-warning')
     await cmd('oakTrip');await cmd('returnBrief')
     await wait('.oak-trip-tip')
    }else if(!first)await cmd('oak')
    await cmd('oakTrip')
    const target=first?16:cfg.pick
    await wait('routeCatch:'+target)
    await shot('late-choice-'+c.box.length)
    await cmd('routeCatch:'+target);await wait('enterBattle')
    await reload('enterBattle')
    assert.equal((await read()).ctx.routeCatch,target)
    await cmd('enterBattle')
    continue
   }
   let key
   if(view.dialog){
    const lesson=buttons.find(k=>k.startsWith('oakBegin:'))
    if(borrow&&lesson==='oakBegin:relay'){
     assert.match(await page.locator('#modal').innerText(),/lend you Pidgey and Rattata/)
     await shot('late-relay-brief')
    }else if(late&&lesson){
     await cmd('oakSkip')
     await cmd('skipOakYes:'+lesson.split(':')[1])
     continue
    }
    if(lesson==='oakBegin:catch2'&&cfg.pick===69)await cmd('pickTracks:69')
    key=lesson||buttons.find(k=>['enterBattle','review','cityDo'].includes(k))
    key??=buttons.find(k=>/^(switchPick|switchYes|replacePick|sendNext):/.test(k))
    key??=['world','back','close'].find(k=>buttons.includes(k))
    if(key==='review'){
     const d=await read()
     const name=d.b.tutorial
     assert.ok(d.b.end==='win'||name==='duel',name+' · '+d.b.end)
     assert.equal(d.c.done.length,late&&(returning||seen.size)?4:seen.size+1)
     const keep=1+Number(name==='catch'||seen.has('catch'))+Number(name==='catch2'||seen.has('catch2'))
     assert.deepEqual(d.c.box.map(m=>m.id),[cfg.partner,16,cfg.pick].slice(0,keep))
     if(borrow&&name==='relay'){
      assert.equal(d.b.coach.swapped,true)
      assert.equal(d.b.playerCount,3)
      assert.equal(d.b.reward.growth.length,1)
      assert.ok(checkedLoans)
     }
     await shot('03-'+name)
     if(name==='catch'){
      await remember('pidgey')
      await reload('review')
     }
     seen.add(name)
     log('Oak',name,'→',d.c.box.map(m=>m.id).join(', '))
    }
   }else if(borrow&&cue==='switch'&&!checkedLoans){
    const d=await read()
    assert.deepEqual(d.b.units.filter(v=>v.nickname?.startsWith('Oak’s ')).map(v=>v.id),[16,19])
    assert.equal(d.c.box.length,1)
    await shot('late-relay-switch')
    await reload('.oak-coach')
    checkedLoans=true
    continue
   }else if(cue)key=cue
   else if(point){
    if(mobile)await page.touchscreen.tap(...point)
    else await page.mouse.click(...point)
    continue
   }
   assert.ok(key,'Unknown control '+JSON.stringify(view))
   if(key===prev&&key==='cityDo')await pause(140)
   prev=key
   await cmd(key)
  }
  await map()
  const c2=await journey()
  if(late){
   assert.deepEqual([...seen],[...returning?[]:['duel'],...borrow?['relay']:[],'catch','catch2'])
   assert.deepEqual(c2.skipped,borrow?[]:[...earlier,3])
   for(const prop of ['bag','coins','done','wins','day','hour','seed','hunt'])assert.deepEqual(c2[prop],viridian[prop])
   assert.ok(!await has('oakTrip'))
  }else{
   assert.deepEqual([...seen],['duel','catch','catch2','relay'])
   assert.deepEqual(c2.skipped,[])
  }
  assert.equal(c2.place,'viridian')
  assert.equal(c2.cityStep,returning?viridian.cityStep:5)
  await shot('04-viridian')
  await remember('viridian')
  await reload('.k-world')
  await checkpoint()
 }
 async function visit(place,how='walk'){
  for(let i=0;i<48;i++){
   await map()
   const c=await journey()
   if(c.place===place)return
   const plan=travelPlan(c,place,how)
   assert.ok(plan.to&&!plan.blocked,'No way from '+c.place+' to '+place+' · '+plan.blocked)
   await cmd('destinations')
   await cmd('locate:'+place)
   await cmd('go:'+place+(how==='walk'?'':':'+how))
   if(plan.puzzle){
    await wait('.k-board')
    for(const [i,step] of solutions[plan.to].entries()){
     await cmd('puzzle:'+step)
     if(i===0)await remember('puzzle-'+plan.to)
    }
   }
   await map()
   assert.equal((await journey()).place,plan.to)
  }
  assert.fail('Interrupted trip to '+place)
 }
 async function brief(key){
  const q=catalogByKey[key]
  const c=await journey()
  assert.ok(q&&!complete(c,q)&&q.place===c.place,'Unavailable mission '+key)
  if(!await has('mission:'+key)){
   await cmd('local:'+q.place)
   await wait('mission:'+key)
  }
  await cmd('mission:'+key)
  await wait('deploy')
 }
 try{
  if(!state)assert.deepEqual(await context.cookies(),[])
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await wait('.opening-menu')
  assert.equal(await page.evaluate(()=>typeof window.game),'undefined')
  assert.match(await page.title(),/The Kanto Journey/)
  if(state){await cmd('continueSlot:1');await map()}
  else if(name==='adventure'&&flag('from-victory')){
   // Revisit an earned loss on the actual site or ZIP through the normal
   // file picker. Finish the original boulder puzzle from its saved step.
   const file=resolve('tests/fixtures/pikachu-road.json')
   const original=JSON.parse(readFileSync(file,'utf8'))
   assert.ok(validSave(original)&&original.c.puzzle.id==='victory')
   assert.equal(cfg.partner,original.c.trainer.first)
   assert.equal(cfg.group,original.c.commitment)
   await settings()
   await cmd('saveMenu')
   const [chooser]=await Promise.all([page.waitForEvent('filechooser'),cmd('import:1')])
   await chooser.setFiles(file)
   await cmd('restoreSlot')
   await wait('.k-board')
   assert.deepEqual((await read()).c,original.c)
   for(const step of solutions.victory.slice(1))await cmd('puzzle:'+step)
   await map()
   await checkpoint()
  }else if(!flag('menu'))await intro()
  await run({page,context,saved,cfg,history,out,log,mobile,errors,button,has,cmd,any,first,pick,click,text,shot,wait,pause,read,journey,remember,checkpoint,map,reload,visit,brief,intro,lessons})
  portraits?.report()
  if(readStory)log('Kanto copy checked before',panels,'inputs')
  assert.deepEqual(errors,[])
 }catch(e){
  await shot('last-screen').catch(()=>{})
  const summary=await page.locator('body').innerText({timeout:3000}).catch(()=>'')
  log(summary.slice(-750))
  if(errors.length)log('Page errors',errors.slice(0,6))
  throw e
 }finally{
  await context.close()
  await browser.close()
  server?.close()
 }
}
