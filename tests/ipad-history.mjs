// Paired 2.1 release / candidate checks, using shipped files in separate
// browser contexts. Never check out the old tree, edit a bundle or write
// to a user's browser. A setup problem cannot count as reproduction.
import assert from 'node:assert/strict'
import {release,baseline} from './contract/release.mjs'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium,webkit,devices} from 'playwright'
import {preview} from '../tools/server.mjs'
import {scannedGym} from './ipad-qr.mjs'
import {withTabletBrowsers} from './ipad-devices.mjs'
import {encounter,prepareExpedition} from '../src/campaign.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {fresh,viridian,save,verify,clear,helper,visit} from './kanto-path.mjs'
import {observe,events,assertTouch,tap,controls,traces,traceTargets,soloLoss,comparisonChoices,completeControls,composedPhoto} from './ipad-checks.mjs'
import {candidateIdentity,requireCandidate,archivedPhoto,failureEvidence} from './ipad-evidence.mjs'

const args=process.argv.slice(2)
const flag=key=>args.find(v=>v.startsWith('--'+key+'='))?.split('=')[1]
const root=resolve(process.env.IPAD_CANDIDATE||'.work/kanto/candidate/dist')
const build=candidateIdentity(root)
const out=resolve(process.env.IPAD_OUTPUT||'.work/ipad-qa/history')
mkdirSync(out,{recursive:true})
const files=['assets/game.js','assets/game.css']
const original=await baseline(root)
for(const file of files)assert.ok(!original[file].equals(readFileSync(resolve(root,file))),'Missing candidate changes in '+file)
const server=await preview(root)
const url='http://127.0.0.1:'+server.address().port+'/'
const hash=scannedGym()
const raw=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')))
const results=[]
const phases={
 first:['first','end','target'],name:['invitation','name'],range:['range'],relay:['recall'],
 care:['heal'],loss:['advice'],taps:['tap-0','tap-1','tap-2','tap-3','tap-4'],
 tour:['choice','reply'],rental:['rental'],winners:['team']
}
const markers={
 first:'.oak-coach',end:'.palette.skills',target:'.target-choices',range:'.palette.skills',
 invitation:'[role="dialog"]',name:'#trainerName',recall:'.switch-forecast',
 heal:'[data-act="deploy"]',advice:'[role="dialog"]',choice:'[data-act="cityDo"]',
 reply:'[role="dialog"]',rental:'[data-act="club:start"]',team:'.badge-award'
}
const contexts={
 first(){return [fresh(25,483),'duel']},
 name(){return [null,null,hash]},
 range(){
  const c=fresh(4,3)
  clear(c,'duel');clear(c,'catch');c.grassPick=69
  return [c,'catch2']
 },
 relay(){
  const c=fresh(4,43)
  for(const k of ['duel','catch','catch2'])clear(c,k)
  return [c]
 },
 care(){
  const c=viridian(25,46)
  visit(c,'cerulean');helper(c,129,6);clear(c,'coach1')
  c.box[0].condition=0
  return [c]
 },
 loss(){
  const c=viridian(25,46)
  visit(c,'cerulean')
  return [c,'coach1']
 },
 taps(){
  const c=viridian(25,46)
  visit(c,'cerulean');clear(c,'coach1',{loss:true})
  const ctx={expedition:prepareExpedition(c),intro:false}
  assert.deepEqual(ctx.expedition.enemy,[129,79])
  return [c,ctx]
 },
 tour(){return [{...viridian(25,483),cityStep:0}]},
 rental(){return [viridian(7,483),null,hash]},
 winners(){
  const c=viridian(4,483)
  visit(c,'celadon');helper(c,16,6);c.box[1].nickname='Waffles';clear(c,'coach3')
  return [c,'gym3']
 }
}
function checkpoint(c,key){
 if(!c)return null
 const ctx=typeof key==='string'?contextOf(catalogByKey[key]):key
 const b=ctx?encounter(c,ctx):null
 verify(c,b,ctx)
 return save(c,b,ctx)
}
async function compare(browser,task,layout,old){
 const engine=browser.browserType().name()
 const run=[engine,layout,task,old?release:'candidate'].join('-')
 const inputs=traces[layout]
 const [width,height]=inputs.viewport,view={width,height}
 const page=await browser.newPage({...devices['iPad (gen 7)'+(width>height?' landscape':'')],viewport:view,screen:view})
 const log={run,task,layout,engine,old,build:old?release:build,checks:[],photos:[],errors:[],served:[]}
 const diagnose=failureEvidence(page,out,run)
 results.push(log)
 const put=()=>writeFileSync(resolve(out,run+'.json'),JSON.stringify(log,null,2))
 const photo=async(key,selector=markers[key])=>{
  const path=resolve(out,run+'-'+key)
  const board=['first','end','target','range'].includes(key)
  const {evidence}=await composedPhoto(page,path,key,selector,board)
  archivedPhoto(path+'.jpg',evidence.sha256)
  log.photos.push(evidence)
 }
 const check=(key,seen,before=false,after=true)=>{
  assert.notDeepEqual(before,after,key+' does not distinguish the defect')
  log.checks.push({key,seen,before,after})
  assert.deepEqual(seen,old?before:after,key+' · '+run)
 }
 page.setDefaultTimeout(45000)
 const item=controls(page),dialog=page.getByRole('dialog')
 const hit=k=>tap(page,item(k),k,130)
 const shown=s=>page.locator(s+':visible').first().waitFor()
 const text=s=>page.locator(s+':visible').first().innerText()
 const wait=ms=>page.waitForTimeout(ms)
 page.on('pageerror',e=>log.errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)log.errors.push(r.status()+' '+r.url())})
 try{
  await observe(page)
  await page.route(/\/assets\/game\.(js|css)(\?|$)/,async route=>{
   const path=new URL(route.request().url()).pathname.slice(1)
   assert.ok(files.includes(path))
   log.served.push(path)
   if(old)return route.fulfill({body:original[path],contentType:path.endsWith('css')?'text/css':'text/javascript'})
   return route.continue()
  })
  const [c,key,link='']=contexts[task]()
  await page.addInitScript(d=>{
   localStorage.setItem('pwt-options',JSON.stringify({sound:false,reduced:true,speed:2.5,quality:'High'}))
   if(d){
    localStorage.setItem('ptac-kanto-3-slot','1')
    localStorage.setItem('ptac-kanto-3-1',JSON.stringify(d))
   }
  },checkpoint(c,key))
  await page.goto(url+link,{timeout:60000})
  await page.locator('#boot.gone').waitFor({state:'attached'})
  await page.locator('#boot').waitFor({state:'hidden'})
  assert.deepEqual([...new Set(log.served)].sort(),files.slice().sort(),run+' asset routing')
  if(c&&!link)await hit('continueSlot:1')
  if(task==='first'){
   await shown('.oak-walk')
   await wait(430)
   const boxes=await page.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect()
    const a=rect('.oak-coach'),b=rect('.obj')
    return {clear:a.bottom<=b.y||a.y>=b.bottom||a.right<=b.x||a.x>=b.right,
     hints:[...document.querySelectorAll('.dock .keyhint')].filter(e=>e.offsetWidth).length}
   })
   await photo('first')
   const label=async k=>(await item(k).innerText()).trim().replace(/^\d+\s+/,'')
   check('distinct movement command',await label('move'),'Move','Walk')
   assert.equal(await label('skills'),'Moves')
   check('keyboard shortcuts hidden',boxes.hints===0)
   check('hold explanation',(await text('.oak-coach')).includes('Hold a blue tile'))
   if(layout==='landscape')check('unobstructed objective',boxes.clear)
   await hit('oakWalk:39')
   await shown('.oak-coach[data-cue="wait"]')
   await shown('.palette.skills')
   await wait(450)
   assert.match(await text('.palette.skills'),/Iron Tail/)
   const visible=await item('wait').count()
   if(layout==='portrait')check('End Turn with Moves open',visible,0,1)
   else assert.equal(visible,1)
   await photo('end')
   if(!visible)await hit('back')
   await hit('wait')
   await hit('oakWalk:41')
   await hit('aim:Iron Tail')
   await shown('.target-choices')
   const instruction=await text('.oak-coach')
   assert.match(instruction,/Eevee/)
   check('Target portrait',instruction.includes('picture next to Target'))
   await photo('target')
  }
  if(task==='name'){
   await dialog.waitFor()
   assert.equal(await item('club:start').count(),0)
   assert.equal(await raw(page),null)
   const label=await dialog.innerText()
   check('invitation identity',/Storm Gym/.test(label)&&/Storm Badge/.test(label))
   await photo('invitation')
   await hit('firstGame');await hit('storySkip')
   await shown('#trainerName')
   check('nickname privacy',/nickname.*Friends/.test(await text('.name-start')))
   await photo('name')
  }
  if(task==='range'){
   await hit('oakWalk:39')
   await shown('.palette.skills')
   assert.match(await text('.palette.skills'),/Bellsprout/)
   assert.match(await item('aim:False Swipe').innerText(),/Out of reach/)
   assert.match(await item('aim:Ember').innerText(),/−57 HP/)
   const message=await text('.oak-coach')
   if(old)assert.match(message,/Just out of reach/)
   check('name the short move and valid alternative',/False Swipe can’t reach[\s\S]*Check Ember/.test(message))
   await photo('range')
  }
  if(task==='relay'){
   await hit('oakBegin:relay')
   await hit('enterBattle')
   await shown('.oak-coach')
   const {b}=await raw(page)
   assert.equal(b.units[0].id,4)
   check('real energy to recover',b.units[0].energy,6,4)
   await hit('switch');await hit('switchPick:3')
   await shown('.switch-forecast')
   check('lead with opposing turns',/They get \d+ turns? before/.test(await text('.switch-forecast')))
   check('timing calculations in details',await page.locator('details.switch-timing summary:visible').count(),0,1)
   await photo('recall')
  }
  if(task==='care'){
   await hit('mission:gym1')
   await item('deploy').waitFor()
   assert.match(await dialog.innerText(),/Magikarp/)
   check('free heal next to Battle',await item('deploy').evaluate(el=>el.previousElementSibling?.dataset.act==='healBrief'))
   await photo('heal')
  }
  if(task==='loss'){
   await hit('auto')
   await item('world').waitFor({timeout:120000})
   const {b}=await raw(page)
   assert.equal(b.end,'loss')
   check('solo loss advice names partner hunt',(await page.locator('body').innerText()).includes('Bring a teammate'))
   check('direct local hunt',await item('findPartner').count(),0,1)
   await photo('advice')
   if(!old){
    // Isolated regressions from the first draft of the new advice panel.
    // A rendering exception, missing control or failed setup cannot qualify.
    await soloLoss(page)
    const face=dialog.locator('.retry-party>.face')
    await face.evaluate(node=>node.after(node.cloneNode(true)))
    await assert.rejects(()=>soloLoss(page),{code:'ERR_ASSERTION',message:/solo loss shows exactly one portrait/})
    await face.last().evaluate(node=>node.remove())
    await soloLoss(page)
    await item('world').evaluate(node=>node.classList.replace('secondary','gold'))
    await assert.rejects(()=>soloLoss(page),{code:'ERR_ASSERTION',message:/solo loss has only one gold action/})
    await item('world').evaluate(node=>node.classList.replace('gold','secondary'))
    await soloLoss(page)
    log.caught=['duplicate portrait','second gold action']
   }
  }
  if(task==='taps'){
   await item('move').waitFor()
   await wait(900)
   const {b}=await raw(page)
   assert.deepEqual(b.units.map(v=>[v.id,v.i]),[[25,47],[129,42],[79,18]])
   assert.equal(b.weather,'Rain')
   log.taps=[]
   const records=inputs[engine==='webkit'?'WebKit':'Chromium']
   for(const [i,{xy}] of records.entries()){
    await page.waitForFunction(([x,y])=>document.elementFromPoint(x,y)?.id==='stage',xy,{timeout:15000})
    await events(page,true)
    await page.touchscreen.tap(...xy)
    await wait(400)
    const touches=await events(page,true)
    const clicks=touches.filter(e=>e.type==='click'&&e.action?.startsWith('tryMove:'))
    const count=await page.locator('[data-act^="tryMove:"]:visible').count()
    log.taps.push({xy,touches,count})
    assertTouch(touches.filter(e=>!old||!clicks.includes(e)),'tap '+i,true,old)
    if(clicks.length){
     assert.equal(clicks.length,1)
     assert.equal(count,0)
     await item('takePosition').waitFor()
     await photo('tap-'+i,'[data-act="takePosition"]')
     await hit('back')
    }else{
     assert.equal(count,5)
     await photo('tap-'+i,'[data-act="tryMove:ball"]')
     if(!old){
      await comparisonChoices(page,traceTargets[layout][i])
      const options=page.locator('[data-act^="tryMove:"]:visible')
      await completeControls(options,5)
      if(!i){
       // Recreate the small landscape crop while keeping the center
       // tappable. A center-point hit alone must not pass this case.
       const ball=item('tryMove:ball')
       const centered=await ball.evaluate(el=>{
        const body=el.closest('.dialog-body').getBoundingClientRect(),r=el.getBoundingClientRect()
        el.style.setProperty('transition','none','important')
        el.style.setProperty('transform','translateY('+(body.bottom-r.bottom+15)+'px)','important')
        const shifted=el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(shifted.x+shifted.width/2,shifted.y+shifted.height/2))
       })
       assert.equal(centered,true,'Expected a tappable but clipped Net Ball')
       await assert.rejects(()=>completeControls(options,5),{code:'ERR_ASSERTION',message:/tryMove:ball clipped by dialog-body/})
       await ball.evaluate(el=>{el.style.removeProperty('transform');el.style.removeProperty('transition')})
       await completeControls(options,5)
       log.caught=['clipped Net Ball']
      }
     }
    }
    await hit('close')
   }
   const skipped=log.taps.filter(t=>!t.count).length
   check('board gesture waits for fresh choice',skipped>0,true,false)
   assert.deepEqual((await raw(page)).b,b)
  }
  if(task==='tour'){
   await item('cityDo').waitFor()
   check('offer tour first',(await item('cityDo').innerText()).trim()==='Tour town')
   await photo('choice')
   await hit('citySkip')
   for(const k of ['club:enter:gear','club:msg:2','club:accept:2'])await hit(k)
   const talk=await dialog.innerText()
   assert.match(talk,/Race you there!/)
   check('answer the rival in character',talk.includes('You’re on! See you on Route 22!'))
   if(old)assert.ok(talk.includes('I’ll follow that assignment.'))
   await photo('reply')
  }
  if(task==='rental'){
   await item('club:start').waitFor()
   assert.match(await dialog.innerText(),/Storm Gym/)
   assert.equal((await raw(page)).c.box.length,1)
   check('rental beside start',await item('club:partner:visit:loan').count(),0,1)
   await photo('rental')
  }
  if(task==='winners'){
   await hit('auto')
   await shown('.badge-award')
   assert.equal((await raw(page)).b.end,'win')
   assert.match(await text('.badge-award'),/Rainbow Badge earned/)
   check('winning team faces',await page.locator('.badge-award .badge-winners .face').count(),0,2)
   check('badge before statistics',await page.locator('.badge-award').evaluate(el=>el.parentElement.firstElementChild===el))
   await photo('team')
  }
  assert.ok(log.checks.length)
  assert.deepEqual(log.photos.map(p=>p.phase),phases[task],run+' missing screenshot')
  assert.deepEqual(log.errors,[])
  console.log(old?'REPRODUCED':'PASS',run,log.checks.length,log.taps?.filter(t=>!t.count).length??'')
 }catch(e){
  log.error=e.stack
  console.error('FAIL',run,e.message.slice(0,350),(await page.locator('body').innerText().catch(()=>'')).slice(-200))
  await diagnose(e)
  process.exitCode=1
 }finally{put();await page.close()}
}
try{
 for(const engine of [chromium,webkit]){
  if(flag('engine')&&flag('engine')!==engine.name())continue
  const jobs=[]
  for(const task of Object.keys(contexts)){
   if(flag('only')&&!flag('only').split(',').includes(task))continue
   if(!flag('only')&&engine===webkit&&!['taps','loss'].includes(task))continue
   for(const layout of ['taps','first','loss'].includes(task)?['portrait','landscape']:['portrait']){
    for(const old of [true,false])jobs.push({task,layout,old})
   }
  }
  await withTabletBrowsers(engine,jobs,(browser,{task,layout,old})=>compare(browser,task,layout,old))
 }
 assert.ok(results.length)
 requireCandidate('paired history',candidateIdentity(root),build)
 if(!flag('engine')&&!flag('only')){
  const required={first:5,name:2,range:1,relay:3,care:1,loss:2,taps:1,tour:2,rental:1,winners:2}
  assert.deepEqual(Object.keys(contexts),Object.keys(required))
  assert.equal(results.length,34,'17 paired release and candidate reproductions')
  assert.equal(new Set(results.map(d=>d.run)).size,34)
  for(const row of results){
   assert.equal(row.error,undefined,row.run+' failed')
   assert.equal(row.checks.length,required[row.task],row.run+' missing a review check')
   if(row.task==='loss'&&!row.old)assert.deepEqual(row.caught,['duplicate portrait','second gold action'])
   if(row.task==='taps'&&!row.old)assert.deepEqual(row.caught,['clipped Net Ball'])
   if(row.task==='taps')assert.equal(row.taps.length,5)
  }
  for(const old of [true,false])for(const task of ['taps','loss']){
   const layouts=results.filter(row=>row.old===old&&row.task===task).map(row=>row.engine+' '+row.layout)
   assert.deepEqual(layouts,['chromium portrait','chromium landscape','webkit portrait','webkit landscape'])
  }
 }
 for(let i=0;i<results.length;i+=2){
  if(results[i].error||results[i+1].error)continue
  assert.deepEqual(results[i].checks.map(t=>t.key),results[i+1].checks.map(t=>t.key))
 }
}finally{
 writeFileSync(resolve(out,'summary.json'),JSON.stringify(results,null,2))
 server.close()
}
