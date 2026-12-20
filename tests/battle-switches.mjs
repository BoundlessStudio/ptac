// Every permutation of a six-member party, from both sides. Every lead can
// be swapped for every reserve. Cross all five stat stages while doing so.
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {selection} from './battle-coverage.mjs'
import {invariant} from './battle-invariants.mjs'
import {changes} from '../src/battle-stats.js'
import {skies} from '../src/rules.js'
import {active,alive,occupant,unit,where,switchPlan,projectSwitch,switchPokemon,move,undo,movement} from '../src/combat.js'
import {fieldSave,fieldParty} from './kanto-fixtures.mjs'
import {validSave,restoreSave} from '../src/saves.js'
import {createMon} from '../src/roster.js'

function orders(list){
 return !list.length?[[]]:list.flatMap(k=>orders(list.filter(n=>n!==k)).map(rest=>[k,...rest]))
}
const six=[25,6,3,9,95,94]
const parties=orders(six)
assert.equal(new Set(parties.map(q=>q.join())).size,720)
const swaps=[]
for(const cap of [2,3])for(const side of [0,1])for(let from=0;from<cap;from++)for(let to=cap;to<6;to++){
 swaps.push({cap,side,from,to})
}
const size=parties.length*swaps.length
assert.equal(size,24480)
const set=selection(size)
const clocks=[1,23,24,25,47,48,49,72,96]
const buffs=['attack','defense','spAttack','spDefense','speed']
const groups=new Map()
let checks=0,invalid=0,stored=0
const snapshot=d=>JSON.stringify(d)
function attempt(index,q,order){
 const {cap,side,from,to}=q,weather=skies[index%skies.length]
 const reserveTime=clocks[index%clocks.length]
 const {b}=field({team:side?six:order,enemy:side?order:six,fieldLimit:cap,weather,seed:97+index})
 const party=b.units.filter(v=>v.side===side),u=party[from],inbound=party[to]
 const observer=b.units.find(v=>v.side!==side)
 const groupKey=[cap,side,order[from],order[to]].join('/')
 const group=groups.get(groupKey)||new Set()
 assert.ok(!group.has(order.join('/')))
 group.add(order.join('/'));groups.set(groupKey,group)
 for(const v of b.units){
  v.at=100;v.turns=0;v.energy=index%(v.cap+1)
 }
 // Only the outgoing partner is active. The other side will observe the
 // transition at a known tick before the incoming partner starts its turn.
 b.cur=u.uid;u.at=0;u.turns=1;u.status.burn=3
 buffs.forEach((stat,i)=>{
  const state=Math.floor(index/3**i)%3
  if(state)(u.stages??={})[stat]=state===1?2:-2
 })
 const tile=where(b,u),direction=u.dir,originalHP=u.hp,energy=u.energy,otherEP=inbound.energy
 const rate=inbound.speed*((weather==='Sun'&&inbound.passive==='Chlorophyll'||weather==='Rain'&&inbound.passive==='Swift Swim')?1.35:1)
 const ticks=18+Math.ceil(Math.max(37,Math.round(9500/rate))/2)
 observer.at=Math.min(reserveTime,ticks-1)
 const key=group.size
 if(key===1){
  // Rejection paths must not spend a turn, remove a drop or consume EP.
  const bad=uid=>{
   const old=snapshot(b)
   assert.equal(projectSwitch(b,uid),undefined)
   assert.equal(switchPokemon(b,uid),false)
   assert.equal(snapshot(b),old)
   invalid++
  }
  bad(u.uid);bad(observer.uid);bad(0)
  const [walk]=movement(b,u).keys()
  assert.ok(move(b,walk));bad(inbound.uid);assert.ok(undo(b))
  b.casts.push({uid:u.uid,i:observer.i,name:'Solar Beam',at:40})
  bad(inbound.uid);b.casts=[]
 }
 const info=switchPlan(b,u,inbound)
 assert.equal(info.ticks,ticks)
 assert.equal(info.recall,18)
 assert.equal(info.deploy,ticks-18)
 assert.equal(info.i,tile.i)
 const old=snapshot(b),preview=projectSwitch(b,inbound.uid)
 assert.equal(snapshot(b),old)
 assert.equal(occupant(preview,preview.tiles[tile.i]).uid,inbound.uid)
 assert.equal(unit(preview,u.uid).stages,undefined)
 assert.deepEqual(unit(preview,u.uid).status,{burn:2})
 assert.ok(switchPokemon(b,inbound.uid))
 assert.equal(b.actions,1)
 assert.equal(active(b),observer)
 assert.equal(b.time,observer.at)
 assert.equal(inbound.i,tile.i)
 assert.equal(inbound.dir,direction)
 assert.equal(inbound.at,ticks)
 assert.equal(inbound.energy,otherEP)
 assert.ok(!inbound.reserve&&u.reserve)
 assert.equal(occupant(b,tile),inbound)
 assert.equal(alive(b).length,cap*2)
 assert.deepEqual(u.status,{burn:2})
 assert.equal(u.stages,undefined)
 for(const k of Object.keys(changes))assert.ok(!u.status[k])
 assert.equal(u.hp,originalHP)
 assert.equal(u.energy,Math.min(u.cap,energy+Math.floor(b.time/24)))
 assert.equal(u.restAt,b.time-b.time%24)
 assert.equal(inbound.id,order[to])
 assert.deepEqual(inbound.moves,createMon(order[to]).moves)
 invariant(b)
 if(key===1){
  const d=fieldSave(b,fieldParty(183,order,b.level))
  const saved=JSON.parse(snapshot(d))
  assert.ok(validSave(saved))
  assert.deepEqual(restoreSave(saved).b,JSON.parse(snapshot(b)))
  stored++
 }
 checks++
}
for(const i of set){
 const q=swaps[i%swaps.length],party=parties[Math.floor(i/swaps.length)]
 try{attempt(i,q,party)}
 catch(error){
  console.error('node tests/battle-switches.mjs --case='+i,party.join('/'),q)
  throw error
 }
}
if(set.length===size){
 assert.equal(groups.size,2*2*6*5)
 for(const [group,perms] of groups){
  const cap=Number(group.split('/')[0])
  assert.equal(perms.size,24*cap*(6-cap),group)
 }
 assert.equal(checks,size)
 assert.equal(invalid,600)
 assert.equal(stored,120)
}
console.log(checks,'party switches ·',invalid,'rejected choices ·',stored,'save round trips')
