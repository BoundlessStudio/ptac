// Diagnostic faults in disposable pages only. The public touch journeys
// do not alter the DOM or access the game's internal test interface.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium,webkit,devices} from 'playwright'
import sharp from 'sharp'
import {preview} from '../tools/server.mjs'
import {encounter} from '../src/campaign.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {fresh,viridian,helper,clear,save,verify,visit} from './kanto-path.mjs'
import {controls,observe,tap,photographs} from './ipad-checks.mjs'
import {candidateIdentity,requireCandidate,failureEvidence} from './ipad-evidence.mjs'

const out=resolve(process.env.IPAD_OUTPUT||'.work/ipad-qa/visual-faults')
mkdirSync(out,{recursive:true})
const site=resolve(process.env.IPAD_CANDIDATE||'.work/kanto/candidate/dist')
const build=candidateIdentity(site)
const server=await preview(site)
const base='http://127.0.0.1:'+server.address().port+'/'
const device=devices['iPad (gen 7)']
const options={...device,viewport:{width:810,height:1080},screen:{width:810,height:1080}}
const reports=[]
async function surface(browser,report){
 const page=await browser.newPage(options)
 try{
  await page.setContent('<meta name="viewport" content="width=device-width"><style>body{margin:0;background:#050506}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>')
  // Record the raw WebGL result AND the composited frame. On the Windows
  // WebKit port these can disagree after a drawing buffer resize. That
  // outcome never excuses a blank board in a game check.
  await page.evaluate(()=>{
   const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2')
   if(!gl)throw Error('No WebGL2 context')
   window.paint=async(rgb)=>{
    canvas.width=innerWidth*devicePixelRatio
    canvas.height=innerHeight*devicePixelRatio
    const pixel=new Uint8Array(4)
    for(let i=0;i<6;i++){
     await new Promise(requestAnimationFrame)
     gl.viewport(0,0,canvas.width,canvas.height)
     gl.clearColor(rgb[0]/255,rgb[1]/255,rgb[2]/255,1)
     gl.clear(gl.COLOR_BUFFER_BIT)
     gl.readPixels(20,20,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    }
    return {raw:[...pixel].slice(0,3),platform:navigator.platform,vendor:navigator.vendor,error:gl.getError()}
   }
  })
  const frames=[[810,1080,[34,173,86]],[1080,810,[47,127,210]],[810,1080,[213,93,45]]]
  for(const [i,[width,height,rgb]] of frames.entries()){
   if(i)await page.setViewportSize({width,height})
   const data=await page.evaluate(rgb=>window.paint(rgb),rgb)
   assert.equal(data.error,0)
   assert.deepEqual(data.raw,rgb)
   await page.waitForTimeout(300)
   const picture=await page.screenshot({path:resolve(out,report.engine+'-webgl-'+i+'.png'),scale:'css'})
   const seen=[...await sharp(picture).resize(1,1).removeAlpha().raw().toBuffer()]
   const visible=rgb.every((v,j)=>Math.abs(v-seen[j])<8)
   report.control.push({width,height,...data,seen,visible})
   if(!visible){
    assert.ok(i>0&&report.engine==='webkit'&&process.platform==='win32','Unexpected compositor loss '+JSON.stringify(report.control))
    console.warn('Windows WebKit control lost the visible frame after resize',width,height,'raw',data.raw,'composited',seen)
   }
  }
 }finally{await page.close()}
}
function fixture(board){
 const c=board?fresh(25,483):viridian(25,46)
 if(!board){
  visit(c,'cerulean');helper(c,129,6);clear(c,'coach1');c.box[0].condition=0
  verify(c)
  return save(c)
 }
 const ctx=contextOf(catalogByKey.duel),b=encounter(c,ctx)
 verify(c,b,ctx)
 return save(c,b,ctx)
}
async function verifyDetection(browser,report,board){
 const id=report.engine+'-'+(board?'field':'map')
 const page=await browser.newPage(options)
 page.setDefaultTimeout(45000)
 const diagnose=failureEvidence(page,out,id)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 try{
  await observe(page)
  await page.addInitScript(data=>{
   if(location.protocol!=='http:')return
   localStorage.setItem('ptac-kanto-3-slot','1')
   localStorage.setItem('ptac-kanto-3-1',JSON.stringify(data))
   localStorage.setItem('pwt-options',JSON.stringify({sound:false,reduced:true,speed:2.5,quality:'High'}))
  },fixture(board))
  await page.goto(base)
  await page.locator('#boot.gone').waitFor({state:'attached'})
  await page.locator('#boot').waitFor({state:'hidden'})
  assert.deepEqual(errors,[])
  const item=controls(page)
  await tap(page,item('continueSlot:1'),'continueSlot:1')
  const marker=board?'.oak-coach':'.k-world'
  const shot=photographs(page,id,out)
  const check=name=>shot(name,marker,board,board?'invite-turn':'care-map')
  await check('healthy')
  const reject=async(name,content,message)=>{
   const style=await page.addStyleTag({content})
   try{
    await assert.rejects(()=>check(name),{code:'ERR_ASSERTION',message})
    report.caught.push(name)
    console.log('DETECTED',id,name)
   }finally{await style.evaluate(node=>node.remove())}
  }
  if(board){
   await reject('empty-field','#stage{visibility:hidden!important}',/empty-field missing battlefield/)
   await reject('wrong-hint','.oak-coach:after{content:"";position:absolute;inset:0;background:#ff00db;z-index:999}',/invite-turn region/)
  }else{
   await reject('loading-overlay','body:after{content:"Loading";position:fixed;inset:0;z-index:2147483647;background:#102030;color:white}',/loading-overlay marker missing/)
  }
  await check('restored')
  assert.deepEqual(errors,[])
 }catch(error){
  report.failure={id,message:error.message,errors}
  await diagnose(error)
  throw error
 }finally{await page.close()}
}
try{
 for(const engine of [chromium,webkit]){
  if(process.argv.some(k=>k.startsWith('--engine='))&&!process.argv.includes('--engine='+engine.name()))continue
  // A broken control must not share its GPU process with the game.
  const launch=()=>engine.launch(engine===chromium?{channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']}: {})
  const control=await launch()
  const report={engine:engine.name(),version:control.version(),build,control:[],caught:[],complete:false}
  reports.push(report)
  try{await surface(control,report)}finally{await control.close()}
  const browser=await launch()
  try{
   assert.equal(browser.version(),report.version)
   await verifyDetection(browser,report,false)
   await verifyDetection(browser,report,true)
   assert.deepEqual(report.caught,['loading-overlay','empty-field','wrong-hint'])
   report.complete=true
   console.log('PASS',report.engine,'healthy game before and after all visual faults')
  }finally{await browser.close()}
 }
 assert.equal(reports.length,process.argv.some(k=>k.startsWith('--engine='))?1:2)
 requireCandidate('visual faults',candidateIdentity(site),build)
}finally{
 server.close()
 writeFileSync(resolve(out,'visual-faults.json'),JSON.stringify(reports,null,2)+'\n')
}
