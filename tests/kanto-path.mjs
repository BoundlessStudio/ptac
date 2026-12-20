// Fixtures for testing transitions independently of the battle AI.
// These do NOT play out combat. The simulator covers actual wins and losses.
import assert from 'node:assert/strict'
import {newCampaign,encounter,need,settle,travel,claimPartner,decide,skipLesson,contract} from '../src/campaign.js'
import {unmet,pendingChoice,worldOpen} from '../src/kanto/progress.js'
import {leagueContext,enterLeague} from '../src/kanto/league.js'
import {requests,storyline,contextOf,catalogByKey,complete} from '../src/story.js'
import {createMon} from '../src/roster.js'
import {choosePartner} from '../src/trainer.js'
import {recruit} from '../src/kanto/rewards.js'
import {puzzleMove,startPuzzle,travelPlan} from '../src/kanto/travel.js'
import {saveTag,restoreSave} from '../src/saves.js'
import {unit} from '../src/combat.js'
export const save=(c,b,ctx)=>({...saveTag,c,home:!b,ctx:ctx||null,b:b||null,saved:1})
export function verify(c,b,ctx){
 const data=save(c,b,ctx)
 assert.ok(restoreSave(JSON.parse(JSON.stringify(data))),'Invalid save · '+c.place+' '+(b?.label||'map')+' '+(b?.end||'')+' '+c.done+' / '+c.side)
}
export function fresh(starter=1,seed=43){
 const c=newCampaign(seed)
 assert.ok(choosePartner(c,{first:starter,name:'Rin',number:56781}))
 return c
}
export function viridian(starter=1,seed=43){
 const c=fresh(starter,seed)
 for(const key of ['duel','catch','catch2','relay'])assert.ok(skipLesson(c,key))
 return c
}
export function helper(c,id,level=5){
 return recruit(c,createMon(id,level))
}
export const solutions={rock:['light',16,11,6],grove:[12,'cut'],seafoam:['right','up'],victory:['up','right','right']}
export function visit(c,id,check=false){
 for(let i=0;c.place!==id&&i<70;i++){
  const p=travelPlan(c,id)
  assert.ok(p.to&&!p.blocked,'No route from '+c.place+' to '+id+' · '+p.blocked)
  if(p.puzzle){
   assert.ok(startPuzzle(c,p.to))
   for(const turn of solutions[p.to]){
    if(check)verify(c)
    assert.ok(puzzleMove(c,turn),p.to+' step '+turn)
   }
   assert.ok(c.opened.includes(p.to))
  }
  assert.ok(travel(c,id))
  if(check)verify(c)
 }
 assert.equal(c.place,id)
}
export function clearBattle(c,ctx,{check=true,loss=false}={}){
 const q=contract(c,ctx)
 assert.equal(need(c,q),'',q?.key+' '+need(c,q))
 const b=encounter(c,ctx)
 if(check)verify(c,b,ctx)
 b.end=loss?'loss':'win'
 if(q.objective==='capture'&&!loss){
  const u=unit(b,b.mark)
  u.hp=0;u.captured=true;u.caughtIn='Poké Ball';u.left=true;b.captured.push(b.mark)
 }
 const r=settle(c,b,ctx)
 if(check){
  verify(c,b,ctx);verify(c)
  const old=JSON.stringify(c)
  assert.equal(settle(c,b,ctx),r)
  assert.equal(JSON.stringify(c),old)
 }
 return {q,b,r,ctx}
}
export function clear(c,key,opts={}){
 const data=catalogByKey[key]
 if(worldOpen(c))visit(c,data.place,opts.check!==false)
 const result=clearBattle(c,contextOf(data),opts)
 const pending=pendingChoice(c)
 if(!opts.hold&&pending){
  if(pending.pick)assert.ok(claimPartner(c,pending.key,pending.pick[opts.second?1:0]))
  else assert.ok(decide(c,pending.n,pending.key==='takeover'?opts.group||'Research':opts.path||'Research'))
  if(opts.check!==false)verify(c)
 }
 return result
}
export const rocketRoute=['west','riverside','ship','harbor','fossils','bridge','raid','scope','fuji','farewell','lift','employees','signal','takeover']
export function eight(c,opts={}){
 for(const i of opts.order||[0,1,2,3,4,5,6])for(const k of ['coach','gym'])clear(c,k+i,opts)
 for(const k of [...rocketRoute,'coach7','gym7','boulder','gate','summit'])clear(c,k,opts)
 visit(c,'indigo')
 return c
}
export function champion(c,opts={}){
 if(!c.badges.length)eight(c,opts)
 assert.ok(enterLeague(c))
 for(let i=0;i<5;i++)clearBattle(c,leagueContext(c),opts)
 return c
}
export function allContent(c,opts={}){
 const jobs=[...storyline,...requests]
 for(let step=0;step<jobs.length;step++){
  const job=jobs.find(q=>!unmet(c,q)&&!travelPlan(c,q.place).blocked||q.place===c.place&&!unmet(c,q))
  if(!job)break
  clear(c,job.key,opts)
 }
 assert.deepEqual(jobs.filter(q=>!complete(c,q)).map(q=>[q.key,unmet(c,q)]),[])
 return c
}
