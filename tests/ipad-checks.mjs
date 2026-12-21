import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {digest} from './ipad-evidence.mjs'

export const byAct=key=>'[data-act="'+key+'"]'
export const controls=page=>key=>page.locator(byAct(key)+':visible').last()

// The two markers are at different squares. A dialog with the right four
// moves but the wrong opposing Pokémon must also fail the original taps.
export const traceTargets={
 portrait:['Magikarp','Magikarp','Slowpoke','Slowpoke','Magikarp'],
 landscape:['Magikarp','Slowpoke','Slowpoke','Magikarp','Slowpoke']
}
// The middle of the Net Ball button was tappable at 1024 × 768 even
// though the footer cut off the bottom of its second line. Test the
// visible scrollport and control edges before Playwright can scroll.
export async function completeControls(list,count){
 const issues=await list.evaluateAll((nodes,count)=>{
  const issues=[]
  if(nodes.length!==count)issues.push('Expected '+count+' buttons, saw '+nodes.length)
  for(const [i,el] of nodes.entries()){
   const key=el.dataset.act||'target '+el.dataset.hit,r=el.getBoundingClientRect()
   if(r.width<=0||r.height<=0||el.disabled||el.getAttribute('aria-disabled')==='true')issues.push(key+' disabled')
   if(+getComputedStyle(el).opacity===0)issues.push(key+' invisible')
   if(r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1)issues.push(key+' outside viewport')
   if(el.scrollHeight>el.clientHeight+2||el.scrollWidth>el.clientWidth+2)issues.push(key+' text overflows')
   for(let p=el.parentElement;p;p=p.parentElement){
    const box=p.getBoundingClientRect(),css=getComputedStyle(p)
    if(+css.opacity===0)issues.push(key+' invisible inside '+p.className)
    if(css.overflowY!=='visible'&&(r.top<box.top-1||r.bottom>box.bottom+1)){
     issues.push(key+' clipped by '+p.className+' at '+Math.round(box.bottom)+' (bottom '+Math.round(r.bottom)+')')
    }
    if(css.overflowX!=='visible'&&(r.left<box.left-1||r.right>box.right+1))issues.push(key+' horizontally clipped')
   }
   const center=[r.x+r.width/2,r.y+r.height/2]
   for(const [x,y] of [center,[r.left+4,center[1]],[r.right-4,center[1]],[center[0],r.top+4],[center[0],r.bottom-4]]){
    if(!el.contains(document.elementFromPoint(x,y)))issues.push(key+' covered at '+Math.round(x)+','+Math.round(y))
   }
   for(const prev of nodes.slice(0,i)){
    const b=prev.getBoundingClientRect()
    if(r.top<b.bottom-1&&r.bottom>b.top+1&&r.left<b.right-1&&r.right>b.left+1)issues.push(key+' overlaps '+prev.dataset.act)
   }
  }
  return issues
 },count)
 assert.deepEqual(issues,[],'clipped or unavailable control · '+issues.join(', '))
}
export async function comparisonChoices(page,target){
 assert.ok(['Magikarp','Slowpoke'].includes(target))
 const title=page.locator('.vs-dialog .dialog-head h2:visible')
 assert.equal(await title.innerText(),target)
 const foe=page.locator('.vs-dialog .vs-foe:visible')
 assert.equal(await foe.getAttribute('data-act'),'inspect:'+(target==='Magikarp'?2:3)+':opponent')
 const choices=page.locator('[data-act^="tryMove:"]:visible')
 const rows=await choices.evaluateAll(nodes=>nodes.map(node=>{
  const r=node.getBoundingClientRect()
  return [node.dataset.act,node.querySelector('.vs-name strong,.vs-ball b')?.innerText,
   !node.disabled&&node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))]
 }))
 const names=['Thunderbolt','Thunder Wave','Quick Attack','Thunder Shock','Net Ball']
 assert.deepEqual(rows,names.map((name,i)=>['tryMove:'+(i===4?'ball':i),name,true]),'four moves and a ball await a fresh tap')
 assert.equal(await page.locator('.position-list:visible,.aim-panel:visible').count(),0,'no move preselected')
}

export async function soloLoss(page){
 const dialog=page.getByRole('dialog')
 assert.equal(await dialog.count(),1)
 // Playwright counts transparent buttons as visible. Even reduced motion can
 // leave the dialog at zero opacity until Chromium advances the animation.
 await page.locator('#modal').evaluate(async modal=>{
  await Promise.all(modal.getAnimations().filter(a=>a.animationName==='appear').map(a=>a.finished))
 })
 assert.equal(await dialog.locator('.face:visible').count(),1,'solo loss shows exactly one portrait')
 assert.equal(await dialog.locator('.retry-party>.face:visible').count(),1,'portrait belongs to the advice')
 const choices=await dialog.locator('button:visible').evaluateAll(nodes=>nodes.map(b=>{
  const css=getComputedStyle(b)
  return {key:b.dataset.act,title:b.innerText.trim(),primary:b.classList.contains('gold'),
   fill:css.backgroundImage+' '+css.backgroundColor,disabled:b.disabled}
 }))
 const main=choices.find(b=>b.key==='findPartner')
 assert.ok(main&&!main.disabled&&main.title==='Find a partner'&&main.primary,'Find a partner is the primary action')
 assert.match(main.fill,/linear-gradient.*255, 239, 186.*239, 182, 89/,'Find a partner uses the gold fill')
 assert.ok(choices.some(b=>b.key==='world')&&choices.some(b=>b.key==='regroup'))
 assert.deepEqual(choices.filter(b=>b.primary||b.fill===main.fill).map(b=>b.key),['findPartner'],'solo loss has only one gold action')
 await completeControls(dialog.locator('.retry-actions button:visible'),2)
}

// A passive recorder only. All interaction uses the public page.
export async function observe(page){
 await page.addInitScript(()=>{
  window.tabletEvents=[]
  for(const type of ['pointerdown','pointerup','touchend','click','pointercancel']){
   document.addEventListener(type,e=>{
    const button=e.target.closest('[data-act]')
    window.tabletEvents.push({type,tag:e.target.tagName,action:button?.dataset.act,device:e.pointerType,
     id:e.target.id,cls:e.target.getAttribute('class'),trusted:e.isTrusted,time:Math.round(performance.now()),x:e.clientX,y:e.clientY})
   },true)
  }
 })
}
export const events=(page,clear=false)=>page.evaluate(clear=>clear?window.tabletEvents.splice(0):window.tabletEvents,clear)
export function assertTouch(list,label,board=false,legacy=false){
 const seen=k=>list.filter(e=>e.type===k)
 for(const k of ['pointerdown','pointerup','touchend'])assert.equal(seen(k).length,1,label+' · '+k+' '+JSON.stringify(list))
 for(const e of list){
  assert.ok(e.trusted,label+' synthetic input')
  if(e.type.startsWith('pointer'))assert.equal(e.device,'touch',label)
 }
 assert.equal(seen('pointercancel').length,0,label)
 if(board){
  assert.equal(seen('pointerup')[0].tag,'CANVAS')
  assert.equal(seen('click').filter(e=>e.action).length,0,'unintended click '+JSON.stringify(list))
  if(!legacy){
   assert.deepEqual(list.map(e=>e.type),['pointerdown','pointerup','touchend'],label+' board events')
   assert.ok(list.every(e=>e.tag==='CANVAS'),label+' left the board')
  }
 }else{
  assert.equal(seen('click').length,1,label+' click '+JSON.stringify(list))
  assert.deepEqual(list.map(e=>e.type),['pointerdown','pointerup','touchend','click'],label+' control events')
  if(label)assert.ok(list.every(e=>e.action===label),label+' wrong control '+JSON.stringify(list))
 }
}
export async function tap(page,el,key,settle=65){
 await el.waitFor()
 assert.equal(await el.count(),1,key)
 // Trial includes the same scroll and stability checks as the real tap.
 await el.tap({trial:true})
 // A centre hit alone can pass with the lower part of the button behind
 // a sticky footer. Inspect the edges of every action before the real tap.
 if(key)await completeControls(el,1)
 const box=await el.evaluate(node=>{
  const r=node.getBoundingClientRect(),{left,top,bottom,right,width:w,height:h}=r
  return {w,h,enabled:!node.disabled&&node.getAttribute('aria-disabled')!=='true',
   fits:left>=-1&&right<=innerWidth+1&&top>=-1&&bottom<=innerHeight+1,
   hit:node.contains(document.elementFromPoint(left+w/2,top+h/2))}
 })
 assert.ok(box.enabled&&box.hit&&box.fits&&box.w>0&&box.h>0,(key||String(el))+' '+JSON.stringify(box))
 await events(page,true)
 await el.tap()
 if(settle)await page.waitForTimeout(settle)
 const log=await events(page,true)
 assertTouch(log,key)
 return log
}
export async function fit(page,selectors){
 for(const selector of selectors.split(',')){
  const list=page.locator(selector+':visible')
  assert.ok(await list.count(),'Missing '+selector)
  const bad=await list.evaluateAll(list=>list.flatMap(el=>{
   const r=el.getBoundingClientRect()
   if(r.width&&r.height&&r.left>=-2&&r.right<=innerWidth+2&&r.top>=-2&&r.bottom<=innerHeight+2&&
    el.scrollWidth<=el.clientWidth+3)return []
   return [[el.className,r.toJSON(),el.scrollWidth,el.clientWidth]]
  }))
  assert.deepEqual(bad,[],selector)
 }
}
const dir=new URL('./contract/2.1/',import.meta.url)
const trace=layout=>JSON.parse(readFileSync(new URL('tap-traces'+(layout==='landscape'?'-landscape':'')+'.json',dir)))
export const traces={portrait:trace('portrait'),landscape:trace('landscape')}
const missed=[]
for(const [layout,record] of Object.entries(traces)){
 assert.deepEqual(record.viewport,layout==='portrait'?[810,1080]:[1080,810])
 for(const key of ['WebKit','Chromium']){
  assert.equal(record[key].length,5)
  for(const {xy,events} of record[key]){
   const up=events.find(e=>e[0]==='pointerup')
   assert.deepEqual(up.slice(1,4),['CANVAS',...xy])
   const unexpected=events.find(e=>e[0]==='click'&&e[4]?.startsWith('tryMove:'))
   if(unexpected)missed.push(unexpected[5]-up[5])
  }
 }
}
assert.deepEqual([missed.length,Math.min(...missed),Math.max(...missed)],[14,14,32])

export function delta(a,b){
 assert.equal(a.length,b.length)
 let changed=0,amount=0
 for(let i=0;i<a.length;i+=3){
  const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
  amount+=d
  if(d>75)changed++
 }
 return {fraction:changed*3/a.length,mean:amount/a.length}
}
const pixels=(buffer,width,height)=>sharp(buffer).resize(width,height,{fit:'fill'}).removeAlpha().raw().toBuffer()
function crop(box,view){
 const left=Math.max(0,Math.floor(box.x)),top=Math.max(0,Math.floor(box.y))
 return {left,top,width:Math.min(view.width-left,Math.ceil(box.width)),height:Math.min(view.height-top,Math.ceil(box.height))}
}
const refs=new URL('ipad-regions.json',dir)
const approved=existsSync(refs)?JSON.parse(readFileSync(refs)):null
// Compare the visible pixels with the same frame without the expected
// element and, in combat, without the canvas. The historical build needs
// this check too, even where its design deliberately differs from 2.1 today.
export async function composedPhoto(page,path,phase,selector,board=false){
 assert.ok(selector,'Missing visual checkpoint for '+phase)
 const marker=page.locator(selector+':visible').last()
 await marker.waitFor()
 await page.locator('#boot').waitFor({state:'hidden'})
 await page.evaluate(async()=>{
  await document.fonts.ready
  for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
 })
 await page.waitForTimeout(280)
 const view=page.viewportSize(),box=await marker.boundingBox()
 assert.ok(box&&box.width>5&&box.height>5&&box.y+box.height>0&&box.x+box.width>0&&box.x<view.width&&box.y<view.height,phase+' off screen')
 const area=crop(box,view)
 const buffer=await page.screenshot({scale:'css'})
 const archived=await sharp(buffer).jpeg({quality:92}).toBuffer()
 writeFileSync(path+'.jpg',archived)
 const extract=img=>sharp(img).extract(area).removeAlpha().raw().toBuffer()
 // Prove that the expected element is in the composited screenshot.
 // A DOM node behind a stale loading overlay cannot pass this comparison.
 const blank=await page.screenshot({scale:'css',style:selector+'{opacity:0!important;transition:none!important}'})
 const visible=delta(await extract(buffer),await extract(blank))
 const evidence={phase,selector,area,visible,view,sha256:digest(archived)}
 assert.ok(visible.mean>1.4&&visible.fraction>.008,phase+' marker missing '+JSON.stringify(evidence))
 if(board){
  const noCanvas=await page.screenshot({scale:'css',style:'#stage{opacity:0!important}'})
  const a=await pixels(buffer,120,120),b=await pixels(noCanvas,120,120)
  const change=delta(a,b)
  let terrain=0
  for(let j=0;j<a.length;j+=3){
   if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])<55)continue
   if(a[j+1]>a[j]+10&&a[j+1]>a[j+2]+12)terrain++
  }
  evidence.board={...change,terrain}
  if(change.fraction<.08||terrain<75){
   writeFileSync(path+'-hidden.png',noCanvas)
   assert.fail(phase+' missing battlefield '+JSON.stringify(evidence))
  }
 }
 return {evidence,buffer}
}

export function photographs(page,id,out,draft=false){
 const record=[]
 return async function shot(phase,selector,board=false,reference=phase){
  const path=resolve(out,id+'-'+phase)
  if(phase==='FAIL')return page.screenshot({path:path+'.png',scale:'css',timeout:8000})
  const {evidence,buffer}=await composedPhoto(page,path,phase,selector,board)
  const {area,view}=evidence
  evidence.reference=reference
  record.push(evidence)
  const region=await sharp(buffer).extract(area).resize(10,6,{fit:'fill'}).removeAlpha().raw().toBuffer()
  const scene=await pixels(buffer,12,12)
  const key=view.width+'x'+view.height+'/'+reference
  const signatures={key,region:region.toString('base64'),scene:scene.toString('base64')}
  if(draft)writeFileSync(path+'.sample.json',JSON.stringify(signatures))
  else{
   const ref=approved?.[key]
   assert.ok(ref,'No approved image for '+key)
   for(const [name,bytes] of Object.entries({scene,region})){
    const drift=delta(bytes,Buffer.from(ref[name],'base64'))
    evidence[name]=drift
    assert.ok(drift.mean<(name==='scene'?15:17)&&drift.fraction<.24,key+' '+name+' '+JSON.stringify(drift))
   }
  }
  writeFileSync(resolve(out,id+'-checks.json'),JSON.stringify(record,null,2))
  return evidence
 }
}
