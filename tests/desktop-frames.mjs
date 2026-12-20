// Fresh browser profiles, not a flushed OS disk cache. The two targets
// exercise the extracted file bundle with networking off and the local
// web candidate. Count completed game draws, not display refresh callbacks.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {preview} from '../tools/server.mjs'
import {wildCase} from './kanto-wild-fixtures.mjs'
import {save,verify} from './kanto-path.mjs'

const folder=resolve('.work/kanto/acting/desktop')
mkdirSync(folder,{recursive:true})
const channel=process.env.BROWSER||'chrome'
// Optional timing budget for an otherwise idle hardware-accelerated
// desktop. Keep visibility, contrast and full geometry checks in CI too.
const timing=process.argv.includes('--timing')
const {b,c,ctx}=wildCase('r23',43,true,'play',[26,9,6,3,121,65])
verify(c,b,ctx)
const actors=b.units.filter(u=>!u.reserve).map(u=>u.id).sort((a,b)=>a-b)
assert.equal(actors.length,6)
const fixture=save(c,b,ctx)
const manifest=JSON.parse(readFileSync('assets/manifest.json'))
const outputs=[]
for(const offline of [true,false]){
 const dist=resolve(offline?'.work/kanto/packaged':'.work/kanto/candidate/dist')
 const serving=offline?null:await preview(dist)
 const origin=offline?pathToFileURL(dist+'/').href:'http://127.0.0.1:'+serving.address().port+'/'
 const bundle=createHash('sha256').update(readFileSync(resolve(dist,'assets/game.js'))).digest('hex').slice(0,16)
 const browser=await chromium.launch({channel:channel==='bundled'?undefined:channel,
  args:['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 const target=offline?'offline':'local-web'
 try{
  const context=await browser.newContext({offline,viewport:{width:1366,height:768},deviceScaleFactor:1})
  const page=await context.newPage()
  page.setDefaultTimeout(40000)
  const errors=[],motion=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('request',r=>{
   const url=r.url()
   if(!url.startsWith(origin)&&!/^(data|blob):/.test(url))errors.push('Outside package '+url)
   const m=new URL(url).pathname.match(/\/motions\/(\d+)\.(bin|js)$/)
   if(m)motion.push(Number(m[1]))
  })
  await page.addInitScript(s=>{
   localStorage.setItem('ptac-kanto-3-1',JSON.stringify(s))
   localStorage.setItem('ptac-kanto-3-slot','1')
   localStorage.setItem('pwt-options',JSON.stringify({quality:'Balanced',sound:false,speed:1}))
   window.clock={}
   document.addEventListener('click',e=>{
    if(e.target.closest('.title-choice[data-act^="continueSlot:"]'))window.clock.begin=performance.now()
   },true)
  },fixture)
  await page.goto(origin+'index.html#test',{waitUntil:'domcontentloaded'})
  const resume=page.locator('.title-choice[data-act^="continueSlot:"]').first()
  await resume.waitFor()
  await page.waitForFunction(()=>window.game?.front&&!game.entering&&document.querySelector('#boot.gone'))
  const menu=await page.evaluate(()=>Math.round(performance.now()))
  const titleCast=await page.evaluate(()=>[...game.stage.models.values()].map(a=>a.model))
  assert.deepEqual([...titleCast].sort((a,b)=>a-b),[1,4,7,16,19,25,133])
  await resume.click()
  await page.waitForFunction(()=>game.ready&&game.player()&&!game.page&&!game.acting&&
   document.querySelector('#hud [data-act=skills]')?.offsetWidth>0)
  const load=await page.evaluate(async()=>{
   const f=game.stage,models=[...f.models.values()]
   const field=Math.round(performance.now()-window.clock.begin)
   const available=await Promise.all(models.map(a=>a.ready))
   const ready=Math.round(performance.now()-window.clock.begin)
   const rigs=models.map(a=>{
    let triangles=0
    a.body.traverse(o=>{if(o.isSkinnedMesh&&!o.parent.isSkinnedMesh)triangles+=o.geometry.index.count/3})
    return [a.model,triangles]
   })
   const gl=f.gfx.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
   return {field,ready,available,rigs,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',
    quality:f.settings.quality,online:navigator.onLine}
  })
  assert.ok(load.available.length===6&&load.available.every(Boolean))
  assert.equal(load.quality,'Balanced')
  assert.equal(load.online,!offline)
  assert.deepEqual(load.rigs.map(([id])=>id).sort((a,b)=>a-b),actors)
  for(const [id,n] of load.rigs)assert.equal(n,manifest[id].triangles)
  assert.deepEqual([...motion].sort((a,b)=>a-b),[...titleCast,...actors].sort((a,b)=>a-b),'Only the title cast and deployed actors should request motion banks, once each')
  const sample=await page.evaluate(async()=>{
   const f=game.stage,b=game.b,seen=new Set(),render=f.scene.onAfterRender
   const frames=[],refreshes=[],panels=[]
   let last=f.last,previous,refresh
   const tick=()=>{refreshes.push(performance.now());refresh=requestAnimationFrame(tick)}
   refresh=requestAnimationFrame(tick)
   const light=color=>color.match(/[\d.]+/g).slice(0,3).reduce((n,v,i)=>{
    const c=v/255
    return n+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
   },0)
   f.scene.onAfterRender=function(...args){
    if(f.last!==last){
     const t=performance.now()
     frames.push(t)
     if(f.playing){
      // The engine has already planned the next actor. The HUD is still
      // showing the current turn from the pre-action snapshot.
      const actor=game.frame?.units.find(u=>u.uid===game.frame.cur)
      if(actor)seen.add(actor.uid)
      const panel=document.querySelector('#hud .commands .acting')
      if(panel&&panel!==previous){
       previous=panel
       const r=panel.getBoundingClientRect(),css=getComputedStyle(panel)
       const visible=r.width>0&&r.height>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
        panel.scrollWidth<=panel.clientWidth+1&&panel.scrollHeight<=panel.clientHeight+1&&css.visibility==='visible'&&+css.opacity>0
       panels.push({t,id:actor?.id,text:panel.innerText,width:Math.round(r.width),visible,
        contrast:+((light(css.color)+.05)/(light(css.backgroundColor)+.05)).toFixed(1),background:css.backgroundImage})
      }
     }
     last=f.last
    }
    return render.apply(this,args)
   }
   const wait=ms=>new Promise(done=>setTimeout(done,ms))
   const statistics=async(ms)=>{
    frames.length=0
    refreshes.length=0
    const t=performance.now()
    await wait(ms)
    const duration=performance.now()-t
    const times=frames.slice(1).map((v,i)=>v-frames[i]).sort((a,b)=>a-b)
    const pct=q=>Number((times[Math.floor((times.length-1)*q)]||0).toFixed(1))
    return {elapsedMs:Math.round(duration),draws:frames.length,fps:Number((frames.length*1000/duration).toFixed(1)),
     medianMs:pct(.5),p95Ms:pct(.95),worstMs:pct(1),over100:times.filter(n=>n>100).length}
   }
   try{
    await wait(450)
    const still=await statistics(2400)
    const start=b.units.reduce((n,u)=>n+u.turns,0)
    await game.dispatch('auto')
    if(game.page==='autoTrail')await game.dispatch('approveAuto')
    const active=await statistics(7200)
    const advanced=b.units.reduce((n,u)=>n+u.turns,0)-start
    // Compare browser callbacks and completed stage draws in the first
    // half-second of each panel. Report hitches without a hardware FPS gate.
    const gap=(times,t)=>{
     let worst=0
     for(let i=1;i<times.length;i++)if(times[i]>=t&&times[i-1]<t+500)worst=Math.max(worst,times[i]-times[i-1])
     return +worst.toFixed(1)
    }
    const turns=panels.map(({t,...panel})=>({...panel,drawGapMs:gap(frames,t),rafGapMs:gap(refreshes,t)}))
    return {still,active,advanced,turns,animations:seen.size,lost:!!f.lost}
   }finally{cancelAnimationFrame(refresh);f.scene.onAfterRender=render}
  })
  const row={channel,version:browser.version(),target,bundle,menu,titleCast,load,...sample}
  console.log(JSON.stringify(row))
  assert.ok(!sample.lost&&sample.still.draws>2&&sample.active.draws>2&&sample.advanced>0&&sample.animations>0)
  assert.ok(sample.turns.some(p=>p.id===6&&p.text.includes('Charizard')),'Expected Charizard’s wider acting panel')
  for(const p of sample.turns){
   assert.ok(p.visible&&p.contrast>=4.5&&p.text.trim(),JSON.stringify(p))
   assert.equal(p.background,'none','A gradient on this variable-width panel triggered a GPU raster stall on Chrome')
  }
  if(timing){
   assert.doesNotMatch(load.renderer,/swiftshader|llvmpipe|software|unknown/i,'Use a hardware-accelerated profile for this timing run')
   const first=sample.turns.find(p=>p.id===6)
   assert.ok(first.drawGapMs>0&&first.rafGapMs>0,'Measure the Charizard panel while it is visible')
   // The original paint blocked both the browser and stage for over
   // 300 ms even with 16 ms median frames. Flag another visible freeze.
   assert.ok(Math.max(first.drawGapMs,first.rafGapMs)<200,'Opening turn stalled '+JSON.stringify(first))
   assert.ok(sample.active.fps>=30&&sample.active.p95Ms<55,'Uneven action playback '+JSON.stringify(sample.active))
  }
  assert.deepEqual(errors,[])
  outputs.push(row)
 }finally{await browser.close();serving?.close()}
}
writeFileSync(resolve(folder,channel+'-frames.json'),JSON.stringify(outputs,null,2)+'\n')
