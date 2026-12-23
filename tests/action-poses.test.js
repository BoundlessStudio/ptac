import {livingIdle} from '../src/pose-fx.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {moves} from '../src/rules.js'
import {attackMotion,availablePose,castPose,glance,hitMotion,restingPose,statusAccents,stepPose} from '../src/action-motion.js'
import {decodeMotions,extraNames,fieldMotions,clearMotions} from '../src/motion-library.js'
import {plainFight} from './combat-fixture.mjs'
const models=JSON.parse(readFileSync('assets/manifest.json'))
const bank=JSON.parse(readFileSync('tools/action-sources.json'))
const compressed=id=>Buffer.from(readFileSync(bank[id].file,'utf8').split('"')[1],'base64')
const payload=id=>gunzipSync(compressed(id))

test('Base rigs · optional actions degrade to installed poses, 27 shared attacks now have a distinct casting motion',()=>{
 const ids=Object.keys(bank).map(Number)
 assert.deepEqual(ids,Array.from({length:151},(_,i)=>i+1))
 const coverage={},duplicates=[],shared=[]
 let bytes=0
 for(const model of ids){
  const base=models[model].clips,record=bank[model]
  bytes+=record.bytes
  const actions={...base,...record.sources}
  const actor={actions,model}
  for(const name of extraNames){
   if(record.sources[name])coverage[name]=(coverage[name]||0)+1
   assert.ok(base[availablePose(base,name)])
   assert.ok(actions[availablePose(actions,name)])
  }
  if(base.melee===base.cast){
   duplicates.push(model)
   const cast=attackMotion(actor,{name:'Water Gun'}),melee=attackMotion(actor,{name:'Tackle'})
   assert.notEqual(actions[melee],actions[cast],model)
  }
  if(base.hit===base.faint)shared.push(model)
  for(const name of ['Water Gun','Ember','Thunderbolt','Hypnosis','Thunder Wave','Sleep Powder']){
   const ev={name,i:48,to:49}
   assert.equal(castPose(ev),'cast')
   assert.equal(castPose({...ev,to:51}),'cast')
   assert.notEqual(attackMotion(actor,ev),'melee')
   assert.ok(base[attackMotion({model,actions:base},ev)])
  }
  for(const m of Object.values(moves)){
   const ev={name:m.name,delayed:!!m.delay}
   assert.ok(actions[attackMotion(actor,ev,true)])
   assert.ok(base[attackMotion({model,actions:base},ev,true)])
   if(m.category!=='Physical')assert.notEqual(castPose(ev),'melee',m.name)
  }
  assert.equal(!!record.sources.eat,model!==11&&model!==14)
 }
 assert.equal(duplicates.length,27)
 assert.deepEqual(shared,[14,140])
 assert.ok(bytes<14*1024*1024)
 assert.equal(coverage.eat,149)
 assert.equal(coverage.land,149)
 assert.equal(coverage.walk,149)
 assert.equal(coverage.daze,97)
 assert.ok(coverage.doze>=110)
 assert.equal(coverage.nap,65)
 for(const [name,count] of Object.entries({glide:10,flight:9,paddle:22,swim:21,launch:3,brake:3,rise:97,nibble:52,blast:22})){
  assert.equal(coverage[name],count,name)
 }
 assert.equal(Object.values(coverage).reduce((s,x)=>s+x,0),2080)
})
test('Pose reader · mismatched rigs, bad clips, oversized or damaged keys are discarded',async()=>{
 const bytes=payload(25)
 assert.ok(decodeMotions(25,bytes).length)
 assert.throws(()=>decodeMotions(26,bytes))
 assert.throws(()=>decodeMotions(25,new Uint8Array(4_000_001)))
 assert.throws(()=>decodeMotions(25,bytes.subarray(0,18)))
 assert.throws(()=>decodeMotions(25,bytes.subarray(0,-2)))
 const offset=bytes.readUInt32LE()+4
 function changed(fn){
  const head=JSON.parse(bytes.subarray(4,offset))
  fn(head)
  const str=Buffer.from(JSON.stringify(head))
  const size=Buffer.alloc(4)
  size.writeUInt32LE(str.byteLength)
  return Buffer.concat([size,str,bytes.subarray(offset)])
 }
 for(const mutate of [h=>h[0]++,h=>h[2].push(h[2][0]),h=>h[3][0][1]='0.8',h=>h[3][0][3][0][0]='0',h=>h[3][0][3][0][1]='1',h=>h[2][0]='other.bone',h=>h[3][0][0]='imaginary',h=>h[3][0][1]=0,
  h=>h[3][0][2]=80,h=>h[3][0][3][0][0]=30000,h=>h[3][0][3][0][1]=7,h=>h[3][0][3][0][2]=0,
  h=>h[3].push(h[3][0]),h=>h[3].pop()])assert.throws(()=>decodeMotions(25,changed(mutate)))
 const truncated=Buffer.from(bytes);truncated[offset]=100
 assert.throws(()=>decodeMotions(25,truncated))
 for(const n of [0,152,2501,'25',NaN,-25])assert.deepEqual(await fieldMotions(n),[])
})
test('Optional pose loading retries a missing file, shares concurrent requests and releases retired banks',async()=>{
 const saved=globalThis.document
 let hits=0
 globalThis.document={createElement:()=>({remove(){}}),head:{appendChild(s){
  hits++
  if(hits===1)return s.onerror()
  s.motion=hits===2?'AAAA':compressed(25).toString('base64')
  s.onload()
 }}}
 try{
  clearMotions()
  assert.deepEqual(await fieldMotions(25),[])
  assert.deepEqual(await fieldMotions(25),[])
  const a=fieldMotions(25),b=fieldMotions(25)
  assert.strictEqual(a,b)
  assert.ok((await a).length)
  clearMotions([25])
  assert.strictEqual(fieldMotions(25),a)
  clearMotions()
  assert.notStrictEqual(fieldMotions(25),a)
  await fieldMotions(25)
  assert.equal(hits,4)
  // A previous battle's late failure cannot evict a newer request.
  const queue=[]
  globalThis.document.head.appendChild=s=>queue.push(s)
  clearMotions()
  const old=fieldMotions(25)
  clearMotions()
  const current=fieldMotions(25)
  queue[0].onerror()
  assert.deepEqual(await old,[])
  assert.strictEqual(fieldMotions(25),current)
  queue[1].motion=compressed(25).toString('base64')
  queue[1].onload()
  assert.ok((await current).length)
 }finally{clearMotions();if(saved)globalThis.document=saved;else delete globalThis.document}
})
test('Persistent poses respect sleep, paralysis, charge, guarding, low HP and every status accent',()=>{
 const {u}=plainFight()
 const status=u.status={sleep:1,paralysis:1,recharge:1,guard:1,burn:1,poison:1,snare:1,aquaRing:1}
 u.stages={attack:1,spDefense:-1}
 u.hp=15
 assert.deepEqual(statusAccents(u,true),['sleep','daze','recharge','charge','guard','burn','poison','snare','regen','up','down','low'])
 assert.equal(restingPose(u,true),'doze')
 delete status.sleep
 assert.equal(restingPose(u,true),'daze')
 delete status.paralysis
 assert.equal(restingPose(u,true),'windup')
 assert.equal(restingPose(u,false),'nap')
 delete status.recharge
 assert.equal(restingPose(u,false),'windup')
 delete status.guard
 assert.equal(restingPose(u,false),'rest')
 u.hp=u.max
 assert.equal(restingPose(u,false),'idle')
 assert.equal(hitMotion({amount:10,mult:2,max:123}),'flinch')
 assert.equal(hitMotion({amount:10,mult:.5,max:123},true),'hit')
 assert.equal(hitMotion({amount:54,mult:1,max:123}),'flinch')
 assert.equal(hitMotion({amount:54,prevented:60,max:123}),'hit')
 assert.equal(hitMotion({amount:-4}),'refresh')
 for(const [id,weather,name]of [[54,'Sun','curious'],[132,'Rain','look'],[143,'Clear','nap'],[144,'Snow','snarl'],[145,'Thunder','snarl'],[146,'Sun','snarl']])
  assert.equal(glance({id,wild:true},weather,3),name)
})
test('Short steps, long runs, elevation, swimming, flight, burrowing, cover, forced movement and warp select distinct paths',()=>{
 const {b,u}=plainFight()
 const take=(mode,path,style)=>stepPose(b,{...u,mode},{path,style})
 const short=[48,37],path=[48,37,26,15,4]
 assert.equal(take('walk',short).pose,'walk')
 assert.equal(take('walk',path).pose,'run')
 assert.deepEqual(take('burrow',path).trails,['earth','earth','earth','earth'])
 assert.deepEqual(take('phase',path,'warp').trails,['','','',''])
 assert.equal(take('walk',short,'push').pose,'flinch')
 assert.equal(take('walk',short,'hop').pose,'spring')
 for(const [j,k]of ['grass','sand','snow','water','water'].entries())b.tiles[path[j]].kind=k
 assert.deepEqual(take('walk',path).trails,['sand','snow','splash','wake'])
 assert.ok(take('swim',path).swim)
 assert.ok(take('fly',path).fly)
 assert.deepEqual(take('fly',path).trails,['','','',''])
 assert.deepEqual(take('swim',path.toReversed()).trails,['wake','emerge','sand','grass'])
 b.tiles[37].h=2
 assert.ok(take('walk',short).land)
 assert.equal(take('walk',short).pose,'spring')
})

test('Storm, sunlight and snow elicit one display on arrival or a weather change, including a copied bird',()=>{
 for(const [model,sky]of [[144,'Snow'],[145,'Thunder'],[146,'Sun']]){
  const plays=[]
  const a={model,root:{userData:{}},settled:true,motion:'idle',u:{id:132,transformed:model,hp:150,max:150,status:{}},actions:{},play:n=>plays.push(n)}
  const f={settings:{},b:{weather:sky}}
  livingIdle(a,0,f)
  a.actions.snarl=true
  for(const block of ['playing','editor','covered','shot']){
   f[block]=true;livingIdle(a,.1,f);f[block]=false
  }
  f.settings.reduced=true;livingIdle(a,.2,f);f.settings.reduced=false
  a.u.status.sleep=1;livingIdle(a,.3,f);delete a.u.status.sleep
  a.aura={};livingIdle(a,.4,f);a.aura=null
  assert.deepEqual(plays,[])
  livingIdle(a,1,f);livingIdle(a,2,f)
  assert.deepEqual(plays,['snarl'])
  f.b.weather='Clear';livingIdle(a,3,f)
  f.b.weather=sky;livingIdle(a,4,f)
  assert.deepEqual(plays,['snarl','snarl'])
 }
})
