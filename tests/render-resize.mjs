// GL readPixels succeeds even when the composited WebKit page is blank.
// Compare visible screenshots against the same page without the canvas.
import {chromium,firefox,webkit} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {preview} from '../tools/server.mjs'
import {browserState} from './browser-state.mjs'

const directory='.work/kanto/resize'
mkdirSync(directory,{recursive:true})
const only=process.argv.find(p=>p.startsWith('--engine='))?.split('=')[1]
const engines=[webkit,chromium,firefox].filter(e=>!only||e.name()===only)
assert.ok(engines.length)
const site=await preview(process.argv.includes('--distribution')?'.work/kanto/candidate/dist':undefined)
const origin='http://127.0.0.1:'+site.address().port
const pixels=image=>sharp(image).removeAlpha().raw().toBuffer()
const portrait={width:390,height:844},landscape={width:844,height:390}
async function run(engine){
 const browser=await engine.launch(engine===chromium?{channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']}:{}),errors=[]
 try{
  const saved=browserState('route')
  const store={'ptac-kanto-3-1':JSON.stringify(saved),'ptac-kanto-3-slot':'1'}
  const page=await browser.newPage({viewport:landscape,deviceScaleFactor:1,
   storageState:{cookies:[],origins:[{origin,localStorage:Object.entries(store).map(([name,value])=>({name,value}))}]},
   hasTouch:true,isMobile:engine!==firefox,reducedMotion:'reduce'})
  const name=engine.name()
  page.setDefaultTimeout(36000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(/WebGL.*INVALID_/i.test(m.text()))errors.push(m.text())})
  const press=key=>page.locator('[data-act="'+key+'"]:visible').last().tap()
  function difference(a,b){
   assert.equal(a.length,b.length)
   let changed=0
   for(let i=0;i<a.length;i+=3)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>75)changed++
   return changed*3/a.length
  }
  const inspect=async(title,viewer=false)=>{
   const selector=viewer?'.viewer canvas':'#stage'
   const canvas=page.locator(selector).last()
   await canvas.waitFor()
   await page.waitForFunction(isViewer=>{
    const active=isViewer?game.viewer:game.stage
    return active?.gfx.info.render.calls>0&&(!isViewer||active.actor)
   },viewer)
   await page.waitForTimeout(510)
   const box=await canvas.boundingBox()
   assert.ok(box&&box.width>65&&box.height>65,title+' canvas size')
   const path=directory+'/'+name+'-'+title
   const frame=viewer?canvas:page
   const sample=await frame.screenshot({path:path+'.png'})
   const empty=await frame.screenshot({style:selector+'{opacity:0!important}'})
   const [a,b]=await Promise.all([pixels(sample),pixels(empty)])
   const fraction=difference(a,b)
   console.log(name,title,Math.round(fraction*1000)/10+'% visible')
   if(fraction<(viewer ? .012 : .075)){
    writeFileSync(path+'-empty.png',empty)
    assert.fail(name+' '+title+' missing visible 3D image')
   }
   return a
  }
  await page.goto(origin+'/#test')
  await page.locator('.opening-menu').waitFor()
  for(const q of ['Low','High','Balanced','Low']){
   await press('settings')
   await page.locator('[data-opt="quality"]').selectOption(q)
   await press('back')
   await inspect('menu-'+q)
  }
  await press('continueSlot:1')
  for(const action of ['skills','aim:Thunderbolt','aimAt:7'])await press(action)
  const b=await page.evaluate(()=>JSON.stringify([game.b,game.skill.name,game.target]))
  for(const view of [landscape,portrait,landscape]){
   await page.setViewportSize(view)
   const initial=await inspect('battle-'+view.width)
   await page.evaluate(()=>game.stage.rotate(1))
   const rotated=await inspect('battle-rotate-'+view.width)
   const delta=difference(initial,rotated)
   console.log(name,'rotation',Math.round(100*delta)+'% changed')
   assert.ok(delta>.10,name+' field froze on rotation')
   assert.equal(await page.evaluate(()=>JSON.stringify([game.b,game.skill.name,game.target])),b)
  }
  await page.evaluate(()=>game.entry(25,'moves'))
  for(const view of [landscape,portrait,landscape]){
   await page.setViewportSize(view)
   const initial=await inspect('dex-'+view.width,true)
   await page.evaluate(()=>{game.viewer.angle+=Math.PI*.75})
   const next=await inspect('dex-rotate-'+view.width,true)
   assert.ok(difference(initial,next)>.025,name+' viewer froze on rotation')
  }
  assert.deepEqual(await page.evaluate(()=>game.b),saved.b)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
try{for(const engine of engines)await run(engine)}finally{site.close()}
