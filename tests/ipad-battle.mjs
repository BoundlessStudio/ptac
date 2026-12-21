// Play a historical turn on the original web bundle and two distinct branches
// on the candidate. The fixture ends at the save. All further input is touch.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium,webkit,devices} from 'playwright'
import sharp from 'sharp'
import {preview} from '../tools/server.mjs'
import {baseline,release} from './contract/release.mjs'
import {candidateIdentity,requireCandidate,digest,archivedPhoto,failureEvidence} from './ipad-evidence.mjs'
import {observe,controls,tap,delta} from './ipad-checks.mjs'
import {withTabletBrowsers} from './ipad-devices.mjs'

const option=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.split('=')[1]

async function confirmFrame(page,file,selector,data){
 const label=page.locator(selector+':visible')
 assert.equal(await label.count(),1)
 await page.waitForTimeout(350)
 const shot=await page.screenshot({path:file,scale:'css'})
 const hidden=await page.screenshot({scale:'css',style:selector+'{opacity:0!important}'})
 const crop=async(buffer,area)=>sharp(buffer).extract(area).removeAlpha().raw().toBuffer()
 const {width,height}=page.viewportSize()
 const {x,y,width:w,height:h}=await label.boundingBox()
 const rect={top:Math.ceil(y),left:Math.ceil(x),width:Math.floor(w)-1,height:Math.floor(h)-1}
 data.label=delta(await crop(shot,rect),await crop(hidden,rect))
 assert.ok(data.label.mean>1.4&&data.label.fraction>.008,'hidden '+selector)
 const field={top:Math.floor(height*.24),left:Math.floor(width*.1),width:Math.floor(width*.8),height:Math.floor(height*.28)}
 const noBoard=await page.screenshot({scale:'css',style:'#stage{opacity:0!important}'})
 data.field=delta(await crop(shot,field),await crop(noBoard,field))
 assert.ok(data.field.fraction>.08,'missing battlefield')
 data.sha256=digest(shot)
 archivedPhoto(file,data.sha256)
}

export async function pairedBattle(name,cases,fixture,check){
 assert.deepEqual(cases.map(v=>v.old),[true,false,false])
 const root=resolve(option('site')||process.env.IPAD_CANDIDATE||'.work/kanto/candidate/dist')
 const out=resolve(process.env.IPAD_OUTPUT||'.work/ipad-qa/'+name)
 mkdirSync(out,{recursive:true})
 const initial=candidateIdentity(root)
 const earlier=await baseline(root)
 const server=await preview(root)
 const url='http://127.0.0.1:'+server.address().port+'/'
 const results=[]
 async function play(browser,{width,height,step}){
  const engine=browser.browserType().name(),size={width,height}
  const {old,key,...conditions}=step
  const id=engine+'-'+width+'x'+height+'-'+name+'-'+(old?release:'candidate')+'-'+key
  const page=await browser.newPage({...devices['iPad (gen 7)'+(width>height?' landscape':'')],viewport:size,screen:size})
  const data={id,errors:[],old,...conditions,complete:false,build:old?release:initial}
  results.push(data)
  const diagnose=failureEvidence(page,out,id)
  const item=controls(page),press=k=>tap(page,item(k),k,130)
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')).b)
  const photo=selector=>confirmFrame(page,resolve(out,id+'.png'),selector,data)
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>data.errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)data.errors.push(r.status()+' '+r.url())})
  try{
   await observe(page)
   const served=[]
   if(old)await page.route(/\/assets\/game\.(js|css)(\?|$)/,route=>{
    const path=new URL(route.request().url()).pathname.slice(1)
    served.push(path)
    return route.fulfill({body:earlier[path],contentType:path.endsWith('.js')?'text/javascript':'text/css'})
   })
   await page.addInitScript(save=>{
    if(location.protocol!=='http:')return
    localStorage.setItem('pwt-options',JSON.stringify({sound:false,speed:2.5,askNext:false,reduced:true}))
    localStorage.setItem('ptac-kanto-3-slot','1')
    localStorage.setItem('ptac-kanto-3-1',JSON.stringify(save))
   },fixture(step))
   await page.goto(url,{timeout:60000})
   await page.locator('#boot.gone').waitFor({state:'attached'})
   await page.locator('#boot').waitFor({state:'hidden'})
   await press('continueSlot:1')
   await item('skills').waitFor()
   if(old)assert.deepEqual([...new Set(served)].sort(),['assets/game.css','assets/game.js'])
   await check({page,item,press,read,photo,data})
   assert.ok(data.prediction&&data.end&&data.sha256,'missing preview, commitment or screen')
   assert.deepEqual(data.errors,[])
   data.complete=true
   console.log(old?'REPRODUCED':'PASS',id,data.prediction,data.end)
  }catch(e){
   data.error=e.stack
   process.exitCode=1
   console.error('FAIL',id,e.message.slice(0,290))
   await diagnose(e)
  }finally{await page.close()}
 }
 try{
  for(const engine of [chromium,webkit]){
   if(option('engine')&&engine.name()!==option('engine'))continue
   const jobs=[]
   for(const [width,height] of [[810,1080],[1080,810]])for(const step of cases)jobs.push({width,height,step})
   await withTabletBrowsers(engine,jobs,play)
  }
  assert.equal(results.length,option('engine')?6:12)
  assert.equal(new Set(results.map(r=>r.id)).size,results.length)
  assert.ok(results.every(r=>r.complete))
  requireCandidate(name,candidateIdentity(root),initial)
 }finally{
  server.close()
  writeFileSync(resolve(out,name+'-'+(option('engine')||'all')+'.json'),JSON.stringify(results,null,2)+'\n')
 }
}
