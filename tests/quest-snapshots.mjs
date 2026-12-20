// Keep actual copies from before and after visiting every location.
// Only the outcomes are scripted. Availability, travel, cast, rewards and
// each initial battlefield are resolved by the game.
import assert from 'node:assert/strict'
import {fresh,visit,clear,champion,rocketRoute} from './kanto-path.mjs'
import {requests,storyline,complete,catalogByKey} from '../src/story.js'
import {missionAt,unmet,worldOpen} from '../src/kanto/progress.js'
import {travelPlan} from '../src/kanto/travel.js'

export function journeySnapshots(first=25,group='Research',pick=19,order=[2,0,6,1,5,3,4]){
 const c=fresh(first),rows=[]
 const opts={check:false,group,path:group,second:pick===69}
 const visitTask=key=>{
  if(key==='catch2')c.grassPick=pick
  const job=catalogByKey[key],open=worldOpen(c)
  assert.equal(unmet(c,job),'',key+' · '+unmet(c,job))
  if(open&&c.place===job.place)visit(c,c.place==='viridian'?'pallet':'viridian')
  const remote=open?structuredClone(c):null
  if(open)visit(c,job.place)
  const here=structuredClone(c),scene=missionAt(c,job)
  const result=clear(c,key,opts)
  rows.push({key,remote,here,scene,...result,after:structuredClone(c)})
 }
 for(const key of ['duel','catch','catch2','relay'])visitTask(key)
 for(const n of order)for(const label of ['coach','gym'])visitTask(label+n)
 for(const key of [...rocketRoute,'coach7','gym7','boulder','gate','summit'])visitTask(key)
 visit(c,'indigo')
 champion(c,opts)
 const jobs=[...storyline,...requests]
 while(rows.length<jobs.length){
  const next=jobs.find(q=>!unmet(c,q)&&(c.place===q.place||!travelPlan(c,q.place).blocked))
  assert.ok(next,'Unexpected lock: '+jobs.filter(q=>!complete(c,q)).map(q=>q.key+' '+unmet(c,q)))
  visitTask(next.key)
 }
 assert.deepEqual(jobs.filter(q=>!complete(c,q)),[])
 return rows
}
