// Verify the highlighted actions really accept a tap across iPad sizes.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import {observe,tap,events,assertTouch,completeControls} from './ipad-checks.mjs'
import {gestures} from './ipad-camera.mjs'
import sharp from 'sharp'
import {chromium,webkit,devices} from 'playwright'
import {preview} from '../tools/server.mjs'
import {fresh,save,verify} from './kanto-path.mjs'
import {encounter} from '../src/campaign.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {tablets,reduced,withTabletBrowsers} from './ipad-devices.mjs'
import {candidateIdentity,requireCandidate,digest,archivedPhoto} from './ipad-evidence.mjs'

const args=process.argv.slice(2)
const out=resolve(process.env.IPAD_OUTPUT||'.work/ipad-qa/layout')
mkdirSync(out,{recursive:true})
const site=args.includes('--candidate')?resolve(process.env.IPAD_CANDIDATE||'.work/kanto/candidate/dist'):undefined
const build=site?candidateIdentity(site):null
const server=await preview(site)
const base='http://127.0.0.1:'+server.address().port+'/'
const both=[...tablets,...reduced]
const c=fresh(25,483),ctx=contextOf(catalogByKey.duel),b=encounter(c,ctx)
verify(c,b,ctx)
const sample=save(c,b,ctx)
const results=[]

async function run(browser,width,height,rotate=false){
 const type=browser.browserType().name(),wide=width>height
 const id=type+'-'+width+'x'+height+(rotate?'-rotate':'')
 const page=await browser.newPage({...devices['iPad (gen 7)'+(wide?' landscape':'')],viewport:{width,height},screen:{width,height}})
 await observe(page)
 const faults=[],photos=[]
 const report={id,version:browser.version(),faults,photos,build}
 results.push(report)
 page.setDefaultTimeout(45000)
 page.on('pageerror',e=>faults.push(e.message))
 page.on('response',r=>{if(r.status()>=400)faults.push(r.status()+' '+r.url())})
 const wait=ms=>page.waitForTimeout(ms)
 const cmd=k=>page.locator('[data-act="'+k+'"]:visible').last()
 const shot=async phase=>{
  const jpg=await page.screenshot({path:resolve(out,id+'-'+phase+'.jpg'),scale:'css',quality:88})
  // Even on WebKit ports where the HTML remains visible after a WebGL
  // resize failure, require actual terrain in the middle of the picture.
  const pixels=await sharp(jpg).resize(120,100,{fit:'fill'}).extract({left:12,top:22,width:96,height:42}).removeAlpha().raw().toBuffer()
  let trees=0
  for(let i=0;i<pixels.length;i+=3)if(pixels[i+1]>pixels[i]+12&&pixels[i+1]>pixels[i+2]+16)trees++
  photos.push({phase,trees,sha256:digest(jpg)})
  if(trees<180)faults.push(phase+' · no visible terrain')
 }
 const check=async stage=>{
  const geometry=await page.evaluate(stage=>{
   const one=s=>document.querySelector(s)
   const rect=el=>el.getBoundingClientRect()
   const oak=rect(one('.oak-coach')),goal=rect(one('.obj'))
   const moves=one('.palette.skills')
   const button=one(stage==='walk'?'.oak-walk':'.end-turn')
   const {x,y,width:w,height:h}=rect(button)
   const hit=button.contains(document.elementFromPoint(x+w*.5,y+h*.5))
   const overlay=oak.bottom>goal.top&&oak.top<goal.bottom&&oak.left<goal.right&&oak.right>goal.left
   const crop=[one('.oak-coach'),one('.dock'),one('.obj'),moves,button].filter(Boolean).filter(el=>{
    const {left,top,bottom,right}=rect(el)
    return left< -2||top< -2||right>innerWidth+2||bottom>innerHeight+2||el.scrollWidth>el.clientWidth+3
   }).map(el=>el.className)
   return {stage,w,h,hit,overlay,crop,lit:button.classList.contains('oak-lit'),
    viewport:[innerWidth,innerHeight],touch:matchMedia('(pointer:coarse)').matches,keys:[...document.querySelectorAll('.dock .keyhint')].filter(e=>e.offsetWidth).length}
  },stage)
  report[stage]=geometry
  assert.equal(geometry.touch,true)
  assert.equal(geometry.overlay,false)
  assert.deepEqual(geometry.crop,[])
  assert.equal(geometry.keys,0)
  assert.ok(geometry.hit,'Control covered · '+stage)
  if(stage!=='walk'){
   assert.ok(geometry.lit)
   assert.ok(geometry.w>=44&&geometry.h>=44,'Small End Turn · '+geometry.h)
  }
 }
 try{
  await page.addInitScript(({data,rotate})=>{
   localStorage.setItem('pwt-options',JSON.stringify({sound:false,reduced:!rotate,speed:rotate ? .7 : 2.5,quality:'High'}))
   localStorage.setItem('ptac-kanto-3-slot','1')
   localStorage.setItem('ptac-kanto-3-1',JSON.stringify(data))
  },{data:sample,rotate})
  await page.goto(base)
  await tap(page,cmd('continueSlot:1'),'continueSlot:1')
  await page.locator('.oak-walk').waitFor()
  await page.locator('#boot').waitFor({state:'hidden'})
  await wait(580)
  await check('walk')
  await shot('walk')
  if(rotate)report.camera=await gestures(page,cmd,shot)
  const walk=page.locator('.oak-walk')
  const move=await walk.getAttribute('data-act')
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')).b)
  const before=await state()
  if(rotate)await page.evaluate(()=>{
   window.walkResize=[]
   window.addEventListener('resize',e=>window.walkResize.push({
    w:innerWidth,h:innerHeight,acting:!!document.querySelector('.acting.panel'),trusted:e.isTrusted
   }))
  })
  // The underlined instruction has its own shortcut. The ordinary
  // journey exercises that button. Here the player taps the actual gold
  // footprints on the board, through the same canvas as any other tile.
  const pin=page.locator('.oak-pin:visible')
  await pin.waitFor()
  assert.equal(await pin.count(),1)
  const footprints=await pin.evaluate(el=>{
   const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
   return {x,y,width:r.width,height:r.height,hit:document.elementFromPoint(x,y)?.id}
  })
  assert.ok(footprints.width>0&&footprints.height>0)
  assert.equal(footprints.hit,'stage','Footprints are covered')
  await events(page,true)
  await page.touchscreen.tap(footprints.x,footprints.y)
  if(rotate){
   await page.setViewportSize({width:height,height:width})
   await page.waitForFunction(()=>window.walkResize.length)
   report.duringWalk=await page.evaluate(()=>window.walkResize)
   assert.ok(report.duringWalk.some(r=>r.trusted&&r.acting&&r.w===height&&r.h===width),
    'No real rotation during Walk '+JSON.stringify(report.duringWalk))
  }
  await page.locator('.oak-coach[data-cue="wait"]').waitFor()
  await page.locator('.palette.skills').waitFor()
  await wait(500)
  report.footprints={...footprints,log:await events(page,true)}
  assertTouch(report.footprints.log,'gold footprints',true)
  const stepped=await state()
  assert.equal(stepped.cur,before.cur)
  assert.equal(stepped.actions,before.actions)
  assert.notEqual(stepped.units[0].i,before.units[0].i)
  assert.equal(stepped.units[0].i,Number(move.split(':')[1]))
  await shot('wait')
  await check('wait')
  if(rotate){
   await page.setViewportSize({width,height})
   await wait(1300)
   await shot('rotated')
   await check('rotated')
   assert.deepEqual(await state(),stepped)
  }
  await tap(page,page.locator('.end-turn'),'wait')
  await page.locator('.palette.skills').waitFor({state:'hidden'})
  await page.locator('.oak-coach').waitFor()
  await page.waitForFunction(n=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')).b.time>n,before.time)
  if(rotate){
   await page.setViewportSize({width:height,height:width})
   await wait(1150)
   await shot('back')
  }
  if(!rotate&&wide&&(width===1024||width===1080)){
   // The acting portrait includes a decorative arrow outside its circle.
   await tap(page,page.locator('.order-face.first[data-act="inspect:1"]'))
   await tap(page,cmd('inspectDex:1'),'inspectDex:1')
   await page.locator('.dex-entry .viewer canvas').waitFor()
   // Check before a tap can auto-scroll the button out from under the footer.
   for(const tab of ['stats','moves','family']){
    if(tab!=='stats')await tap(page,cmd('dexTab:'+tab),'dexTab:'+tab)
    await completeControls(cmd('myPartners'),1)
    const panel=page.locator('.dex-entry .dialog-body')
    assert.ok(await panel.evaluate(el=>el.scrollHeight<=el.clientHeight+1),'Nested Pokédex scroll · '+tab)
    assert.equal(await panel.locator('.dex-marks span').count(),4)
    assert.ok(await panel.locator('.own-record').evaluate(el=>el.offsetHeight>=44))
   }
   await tap(page,cmd('myPartners'),'myPartners')
   await page.locator('.dex-owner-dialog').waitFor()
  }
  assert.deepEqual(faults,[])
  console.log('PASS',id,report.wait.w,report.wait.h)
 }catch(e){
  report.error=e.message.slice(0,350)
  console.error('FAIL',id,report.error)
  process.exitCode=1
  await shot('error').catch(()=>{})
 }finally{await page.close()}
}

try{
 for(const engine of [chromium,webkit]){
  if(args.some(k=>k.startsWith('--engine='))&&!args.includes('--engine='+engine.name()))continue
  const rotate=args.includes('--rotate')
  const views=rotate?tablets.filter(([w,h])=>!args.some(a=>a.startsWith('--size='))||args.includes('--size='+w+'x'+h)):both
  await withTabletBrowsers(engine,views,(browser,[w,h])=>run(browser,w,h,rotate))
 }
 const engines=args.some(v=>v.startsWith('--engine='))?1:2
 const cases=args.includes('--rotate')?(args.some(v=>v.startsWith('--size='))?1:10):14
 assert.equal(results.length,engines*cases,'Missing tablet layout')
 assert.equal(new Set(results.map(r=>r.id)).size,results.length,'Duplicate tablet layout')
 for(const r of results){
  assert.ok(!r.error&&r.footprints&&r.wait,r.id+' did not complete')
  const turns=args.includes('--rotate')
  const controls=r.id.startsWith('webkit-')?['zoom']:['held','pinch','drag']
  const phases=turns?['walk',...controls,'wait','rotated','back']:['walk','wait']
  assert.deepEqual(r.photos.map(v=>v.phase),phases,r.id+' missing image')
  for(const p of r.photos)archivedPhoto(resolve(out,r.id+'-'+p.phase+'.jpg'),p.sha256)
  if(turns)assert.ok(r.camera&&r.duringWalk.length&&r.rotated,r.id+' did not rotate')
 }
 if(site)requireCandidate('during layout',candidateIdentity(site),build)
}finally{
 writeFileSync(resolve(out,'layout-'+args.join('-').replaceAll('=','-')+'.json'),JSON.stringify(results,null,2))
 server.close()
}
