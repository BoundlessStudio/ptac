// All ordered pairs, including repeated moves, on a small neutral field.
// A turn skip, push, teleport or new obstacle is real. Wait for the
// responder and move only along a legal path, never reset the field.
import assert from 'node:assert/strict'
import {plainFight} from './combat-fixture.mjs'
import {selection} from './battle-coverage.mjs'
import {invariant} from './battle-invariants.mjs'
import {moves,moveInWeather,skies} from '../src/rules.js'
import {act,active,validTarget,targets,where,alive,wait,move,movement,unit,switchingMove} from '../src/combat.js'
import {preview,needsWarning} from '../src/planning.js'
import {followThrough} from '../src/teamwork.js'
import {supports} from '../src/assists.js'
import {dist} from '../src/boards.js'

const list=Object.values(moves),trials=selection(list.length**2)
const teammates=process.argv.includes('--partners')
const requested=process.argv.find(x=>x.startsWith('--weather='))?.slice(10)??'Clear'
const weather=requested==='all'?skies:[requested]
assert.ok(weather.every(s=>skies.includes(s)),'Unknown sky '+requested)
const mode=teammates?'--partners ':''
const bonuses=new Map()
const kit=m=>[m.name,...(teammates?['Harden','Agility','Growth','Amnesia']:['Tackle','Swift','Growl','Bubble']).filter(k=>k!==m.name).slice(0,3)]
const series={completed:0,waits:0,steps:0,charged:0,affected:0,blocked:0,withdrawn:0}
const asJson=b=>JSON.parse(JSON.stringify(b))

function point(b,u,v,m,src=where(b,u)){
 // Prefer the original opponent (or oneself for support) rather than
 // filling an area with irrelevant targets after a push.
 const wanted=!m.r||m.target==='ally'&&m.effect!=='shift'?src:where(b,v)
 if(validTarget(b,u,m,wanted,src))return wanted
 const choices=targets(b,u,m,src)
 const occupied=alive(b).map(w=>w.i)
 return choices.sort((a,z)=>dist(a,wanted)-dist(z,wanted)||
  Number(occupied.includes(z.i))-Number(occupied.includes(a.i))||a.i-z.i)[0]
}

function execute(b,u,v,m,aim,inspect){
 let t=aim??point(b,u,v,m)
 if(!t){
  for(const i of movement(b,u).keys()){
   const aim=point(b,u,v,m,b.tiles[i])
   if(!aim)continue
   assert.ok(move(b,i),'could not walk into range')
   series.steps++
   assert.equal(active(b),u,'lost turn while repositioning')
   t=aim
   break
  }
 }
 if(!t){
  // An immobilized partner cannot use every passenger move. Prove there
  // really is no valid destination, including after walking.
  for(const i of [u.i,...movement(b,u).keys()])assert.equal(targets(b,u,m,b.tiles[i]).length,0)
  const before=JSON.stringify(b)
  assert.equal(act(b,m,v.i),false)
  assert.equal(JSON.stringify(b),before)
  series.blocked++
  return false
 }
 const before=JSON.stringify(b)
 const p=preview(b,u,m,t)
 assert.ok(p)
 inspect?.(p)
 assert.equal(JSON.stringify(b),before)
 const time=b.time,n=b.actions||0
 assert.ok(act(b,m,t.i))
 assert.equal(b.actions,n+1)
 assert.ok(b.time>=time)
 invariant(b)
 if(p.delay){
  series.charged++
  assert.ok(b.casts.some(c=>c.uid===u.uid&&c.at===time+p.delay)||b.time>=time+p.delay||!u.hp)
 }
 return true
}

function exercise(index,sky){
 const first=moveInWeather(list[Math.floor(index/list.length)],sky),second=list[index%list.length]
 const relay=switchingMove(first)||switchingMove(second)
 const teams=relay?{team:[25,7,4,1,16],enemy:[133,35,19,2,8]}:{}
 const {b,u,v:foe,observer,g,w,y}=plainFight({...teams,fieldLimit:teammates||relay?3:0,weather:sky})
 assert.equal(b.weather,sky)
 const v=teammates?g:foe,aimAt=teammates?foe:u
 u.moves=kit(first);v.moves=kit(second)
 u.hp=v.hp=240
 // A wish can also heal an opponent standing on its tile. Leave enough
 // missing HP for a legal Rest on the very next activation.
 if(first.effect==='wish'&&second.effect==='rest')v.hp=100
 u.speed=72;v.speed=80
 v.at=56
 for(const x of [observer,teammates?foe:g,w,y])x.at=135+x.uid
 if(teammates){
  // Keep a third partner by the caster for Ferry. Give the responder
  // just one possible damage move to isolate the proposed combination.
  observer.moves=['Harden','Agility','Growth','Amnesia']
  // Read HP just after the response, before round-end weather can
  // add unrelated damage on tick 105 (e.g. Sandstorm into Fault line).
  observer.at=v.at+1
  observer.i=37
  // Stand off the Solar Beam line. For a pour into low ground put
  // both allies on dry tiles, outside Surf's connected area.
  if(second.r<=1){w.i=23;g.i=38}
  else if(first.effect==='weather')g.i=27
  if(first.type==='Water'&&first.p>0&&first.r>=3&&second.type==='Electric'){
   u.i=46;observer.i=35;g.i=27;w.i=23
   where(b,foe).h=0
  }
 }
 const originalPosition=v.i
 const give=teammates&&first.target==='ally'&&validTarget(b,u,first,where(b,g))
 let projected
 assert.ok(execute(b,u,foe,first,give?where(b,g):null,p=>{projected=p.follow}))
 const playOn=()=>{
  let n=0
  while(!b.end&&active(b)!==v){
   assert.ok(n++<32,'responder never got a turn')
   assert.ok(wait(b,false));series.waits++
   invariant(b)
  }
 }
 playOn()
 assert.equal(active(b),v)
 assert.ok(v.hp)
 if(v.hp!==240||Object.keys(v.status).length||v.i!==originalPosition)series.affected++
 assert.ok(v.moves.includes(second.name))
 const current=moveInWeather(second,b.weather)
 // Play a proposed partner attack at its suggested tile. Otherwise use
 // the second move normally, including repositioning and legal waits.
 const offer=teammates&&followThrough(b,v)
 if(teammates&&projected?.bonus)assert.deepEqual(offer,projected,'preview vs partner turn')
 if(offer){
  assert.equal(offer.move,second.name)
  assert.equal(offer.by,u.uid)
  assert.ok(supports(first,current)&&!current.delay)
  assert.ok(validTarget(b,v,current,b.tiles[offer.i]))
  const copy=asJson(b)
  assert.deepEqual(followThrough(copy,unit(copy,v.uid)),offer,'serialized offer')
  bonuses.set(offer.bonus,(bonuses.get(offer.bonus)||0)+1)
 }
 const beforeOffer=offer?asJson(b):null
 const check=offer?p=>{
  assert.ok(!needsWarning(p),'unsafe recommendation')
  assert.ok(offer.targets.every(uid=>p.rows.some(r=>r.uid===uid&&r.delta<0)))
  assert.equal(offer.damage,offer.targets.reduce((n,id)=>n-p.rows.find(r=>r.uid===id).delta,0))
 }:null
 if(!execute(b,v,aimAt,current,offer?b.tiles[offer.i]:null,check)){
  assert.ok(!offer,'suggested action was unavailable')
  // A forced separation can make Ferry impossible until the partner
  // moves. Wait a turn and allow the nearest partner to approach.
  let n=0
  while(n++<24){
   const a=active(b)
   if(a===v&&point(b,v,aimAt,current))break
   if(a!==v&&a.side===v.side&&!a.moved){
    const [i]=[...movement(b,a).keys()].sort((s,t)=>dist(b.tiles[s],where(b,v))-dist(b.tiles[t],where(b,v)))
    if(i!=null)assert.ok(move(b,i))
   }
   assert.ok(wait(b,false))
  }
  if(active(b)!==v||!execute(b,v,aimAt,current)){
   series.withdrawn++
   throw Error('Unresolved pairing '+first.name+' -> '+second.name)
  }
 }
 if(offer){
  assert.ok(!v.assist)
  const loss=offer.targets.reduce((n,id)=>n+unit(beforeOffer,id).hp-unit(b,id).hp,0)
  assert.equal(loss,offer.damage,'net damage differs from the proposed follow-up')
 }
 // Resolve delayed responses on the normal clock, then check that the
 // action and any new conditions survive a JSON round trip.
 for(let n=0;b.casts.length&&!b.end;n++){
  assert.ok(n<20)
  assert.ok(wait(b,false))
  invariant(b)
 }
 const persisted=asJson(b)
 invariant(persisted)
 assert.deepEqual(unit(persisted,v.uid).moves,v.moves)
 assert.deepEqual(unit(persisted,u.uid).status,u.status)
 series.completed++
}
let fails=0
for(const sky of weather){
 const before=series.completed
 bonuses.clear()
 for(const i of trials)try{exercise(i,sky)}catch(e){
  const first=list[Math.floor(i/list.length)],next=list[i%list.length]
  if(fails++<15)console.error('node tests/battle-sequences.mjs '+mode+'--weather='+sky+' --case='+i,first.name,'->',next.name,e.stack)
  if(!process.argv.includes('--diagnose'))throw e
 }
 const count=series.completed-before
 console.log(teammates?'Partner pairs':'Opposing move pairs',sky,count,Object.fromEntries(bonuses))
 // Casting Sunny Day under an existing Sun cannot speed up Solar Beam again.
 if(teammates&&trials.length>1&&count===trials.length){
  const expected=new Set(['spDefenseDown','defenseDown','power','weather','water'])
  if(sky!=='Sun')expected.add('sun')
  assert.deepEqual(new Set(bonuses.keys()),expected,sky)
 }
}
console.log('Move pair totals',series)
assert.equal(fails,0,'pairings failed')
assert.equal(series.completed,trials.length*weather.length)
if(trials.length>1)assert.equal(series.completed,192*192*weather.length)
