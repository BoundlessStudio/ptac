// Offline cold start. Hold only the optional <script> while real base
// models animate, then release it partway through a paid attack.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve,sep} from 'node:path'
import {pathToFileURL} from 'node:url'

const dir=resolve('.work/kanto/acting')
mkdirSync(dir,{recursive:true})
const file=resolve(dir,'offline-actions.html')
writeFileSync(file,'<!doctype html><base href="'+pathToFileURL(resolve('.')+sep).href+'"><body></body>')
const bundle=await build({stdin:{resolveDir:resolve('.'),contents:`
 import {modelFor} from './src/models.js'
 import {fieldSetup} from './src/framing.js'
 import {species} from './src/roster.js'
 import {livingIdle,eatBerry,burst,statusFX,stepFX} from './src/pose-fx.js'
 window.rigs={load:id=>modelFor(id,fieldSetup(species[id])),livingIdle,eatBerry,burst,statusFX,stepFX}
`},define:{__HOSTED__:'false'},format:'iife',bundle:true,write:false})
const browser=await chromium.launch({channel:process.env.BROWSER==='bundled'?undefined:process.env.BROWSER||'chrome'})
try{
 const errors=[]
 const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'})
 page.on('pageerror',error=>errors.push(error.message))
 await page.goto(pathToFileURL(file).href)
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 await page.evaluate(()=>{
  const append=document.head.appendChild.bind(document.head)
  window.requests={models:[],motions:[]}
  document.head.appendChild=node=>{
   const match=node.src?.match(/\/(models|motions)\/(\d+)\.js$/)
   if(match){
    const id=+match[2],list=requests[match[1]]
    list.push(id)
    if(match[1]==='motions'&&list.indexOf(id)===list.length-1){
     if(id===25){window.deliver=()=>append(node);return node}
     if(id===95){queueMicrotask(()=>node.onerror());return node}
     if(id===122){node.motion='!';queueMicrotask(()=>node.onload());return node}
    }
   }
   return append(node)
  }
  window.all=[]
  Promise.all([25,25,25,95,122].map(rigs.load)).then(actors=>{window.all=actors})
 })
 await page.waitForFunction(()=>all.length===5&&typeof deliver==='function',null,{timeout:12000})
 const before=await page.evaluate(async()=>{
  const [active,asleep,gone,onix,mime]=all
  const action=active.play('strike',.8)
  active.update(.21)
  asleep.settle('doze')
  gone.dispose()
  const missing=await Promise.all([onix.ready,mime.ready])
  onix.play('walk',.35)
  mime.play('flinch',.25)
  return {models:requests.models.sort(),motions:requests.motions.sort(),missing,
   attack:active.motion,position:action.time/action.getClip().duration,
   fallback:[asleep.fallback,onix.motion,mime.motion]}
 })
 assert.deepEqual(before.models,[122,25,95])
 assert.deepEqual(before.motions,before.models)
 assert.deepEqual(before.missing,[false,false])
 assert.equal(before.attack,'melee')
 assert.ok(Math.abs(before.position-.21/.8)<.00001)
 assert.deepEqual(before.fallback,['doze','run','hit'])
 const after=await page.evaluate(async()=>{
  const [active,asleep,gone]=all
  deliver()
  const ready=await Promise.all([active.ready,asleep.ready,gone.ready])
  const first=[active.motion,asleep.motion,!!gone.actions.eat]
  active.update(.57)
  const midway=active.motion
  active.update(.03)
  const idle=active.motion
  active.play('strike',.8)
  const retry=await Promise.all([25,95,122].map(rigs.load))
  all.push(...retry)
  return {ready,first,midway,idle,second:active.motion,success:await Promise.all(retry.map(a=>a.ready)),
   motions:requests.motions.sort(),models:requests.models.sort(),scripts:document.querySelectorAll('script[src]').length}
 })
 assert.deepEqual(after,{ready:[true,true,false],first:['melee','doze',false],midway:'melee',idle:'idle',second:'strike',
  success:[true,true,true],motions:[122,122,25,95,95],models:before.models,scripts:0})
 const reduced=await page.evaluate(async()=>{
  const a=all[5],field={settings:{reduced:matchMedia('(prefers-reduced-motion: reduce)').matches},b:{}}
  a.u={uid:3,id:132,max:60,hp:60,wild:true,status:{}}
  a.model=25
  a.lookAt=1
  rigs.livingIdle(a,10,field)
  let calls=0
  const tween=()=>{calls++}
  await rigs.eatBerry(field,a,{name:'Sitrus Berry'},400,tween)
  await rigs.burst(field,a,'strong',300,tween)
  const steps=rigs.stepFX(field,['grass'],[],a)
  const quiet=a.motion
  a.u.status={paralysis:2,poison:2,burn:1}
  rigs.statusFX(a)
  a.accents.paint(.36)
  const group=a.root.getObjectByName('Conditions')
  const condition=[a.motion,group.visible,group.getObjectByName('Condition stack').userData.kinds]
  a.u.status={}
  rigs.statusFX(a)
  const clear=a.motion
  field.settings.reduced=false
  rigs.livingIdle(a,11,field)
  const resumed=a.motion
  for(const actor of all)if(actor!==all[2])actor.dispose()
  return [calls,!!steps,quiet,condition,clear,resumed]
 })
 assert.deepEqual(reduced,[0,false,'idle',['daze',true,['daze','burn','poison']],'idle','look'])
 assert.deepEqual(errors,[])
 console.log('Offline rigs passed delayed, missing and corrupt motion packs, retry, mid-attack completion, disposal, Transform and reduced motion.')
}finally{await browser.close()}
