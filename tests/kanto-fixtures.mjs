// Filled journeys for tests that exercise a field or shop, separate from
// opening progression tests. The first starter stays at PC index zero.
import {viridian,champion,visit,save,allContent,verify,clear} from './kanto-path.mjs'
import {createMon} from '../src/roster.js'
import {setup} from '../src/challenges.js'
import {register} from '../src/campaign.js'
import {freshSeed} from '../src/wild-odds.js'

export function withParty(c,team=[25,4,7,1],level=5){
 const order=[]
 for(const [i,id] of team.entries()){
  const slot=id===c.trainer.first&&!order.includes(0)?0:c.box.length
  c.box[slot]=createMon(id,level,11+i*31)
  register(c,id)
  order.push(slot)
 }
 c.order=order
 return c
}
export function fieldParty(seed=freshSeed(),team,level){
 const c=withParty(viridian(1,seed),team,level)
 Object.assign(c.bag,{'Great Ball':3,'Ultra Ball':1,Potion:6,'Full Restore':2,Ether:3,Revive:2,'Leftovers':1,'Heavy-Duty Boots':1})
 c.log=[]
 return c
}
let cleared
export function postgame(seed=43){
 if(!cleared){
  cleared=champion(fieldParty(43),{check:false})
  visit(cleared,'viridian')
  cleared.log=[]
 }
 return {...structuredClone(cleared),seed}
}
// The Charm requires every species including five recorded second victories.
// Use real quest completions for the legendary flags before filling dex entries.
import {ids} from '../src/roster.js'
let collector
export function charmParty(seed=43){
 if(!collector){
  const c=postgame(43)
  const order=c.order.slice()
  allContent(c,{check:false})
  visit(c,'viridian')
  c.order=order
  for(const id of ids)register(c,id)
  c.log=[]
  verify(c)
  collector=c
 }
 return {...structuredClone(collector),seed}
}
export function fieldSave(b,c=fieldParty(483)){
 const kind=b.practice?'sandbox':'skirmish'
 const rules=setup(kind,b.difficulty,b.id)
 Object.assign(rules,{objective:b.objective,weather:b.weather,level:b.level,wild:!!b.wild,
  teams:[0,1].map(side=>b.units.filter(v=>v.side===side&&!v.npc).slice(0,6).map(v=>v.id))})
 return save(c,b,{kind,rules})
}

import {battle} from '../src/combat.js'
import {party} from '../src/campaign.js'
// The same exposed double Ground weakness in a neutral, fixed-level exercise.
export const guardExercise=c=>battle({team:party(c),enemy:[23,27,56,52],level:6,seed:87,
 fieldLimit:2,objective:'guard',wild:false,map:2,campaign:true,weather:'Clear'})

import {landmarks,localPool} from '../src/kanto/atlas.js'
import {setPlace} from '../src/kanto/travel.js'
// Use a known local biome, inventory and clock. Progress tests separately
// verify a real route to every stop and all field technique gates.
export const habitats=Object.values(landmarks).filter(p=>localPool(p).length)
export function huntParty(seed=101,where='forest',full=false){
 // Use an earned League record when sampling the high pass and the cave.
 const c=full||['indigo','victory','r23','cave'].includes(where)?postgame(seed):fieldParty(seed)
 setPlace(c,where)
 return c
}

// Preserve the real weather, route and initiative from attempt 16 in
// the Expert Squirtle / League journey, including both enemy leaps.
export function harborOpening(){
 const c=fieldParty(483,[8,55,41,76,71,18],22)
 for(const gym of [3,6,2])for(const key of ['coach','gym'])clear(c,key+gym)
 visit(c,'vermilion')
 Object.assign(c,{cityStep:5,seed:3823746192,hour:7})
 verify(c)
 return c
}
