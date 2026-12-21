import {saveTag} from '../src/saves.js'
import {postgame as newCampaign} from './kanto-fixtures.mjs'
// A deterministic player for unattended Tower playthroughs. Uses the
// visible next-floor species. It cannot see AI moves or retry a lost fight.
import assert from 'node:assert/strict'
import {stageFor,newRun,runBattle,prizeFor} from '../src/challenges.js'
import {rentalsFor,pickRental,beginTower,recruitTower,offersFor,campHeal,takeSupply,towerEquip,swapTower,claimTower} from '../src/tower.js'
import {auto} from '../src/ai.js'
import {moves} from '../src/rules.js'
import {effectiveness} from '../src/combat.js'
import {derive,species} from '../src/roster.js'
import {validSave,restoreSave} from '../src/saves.js'

const score=(m,foes,strategy)=>{
 const d=derive(m)
 const coverage=foes.map(id=>Math.max(...m.moves.map(k=>moves[k].p>0?effectiveness(moves[k],species[id]):0)))
 // All styles use only the next floor's visible species and our team.
 if(strategy==='lead')return m.condition*(d.speed+100*coverage[0]+100*Math.max(...coverage))
 if(strategy==='sweep')return m.condition*(1+d.speed/120+Math.max(d.attack,d.spAttack)/100+Math.max(...coverage))
 return m.condition*(1+d.speed/300+Math.max(d.attack,d.spAttack)/100+coverage.reduce((a,b)=>a+b,0)/foes.length)
}
function planTeam(r,actions,strategy){
 if(!r.n)return
 const foes=stageFor(r).foes
 const heal=(i,k)=>{
  if(campHeal(r,i,k))actions?.push('twHeal:'+i,'twTreat:'+i+':'+k)
 }
 for(const [i,m] of r.squad.entries())if(!m.condition&&r.squad.filter(v=>v.condition>.15).length<3)heal(i,'Revive')
 if([3,7,11].includes(r.n)){
  const k=r.squad.findIndex(v=>v.condition>0&&v.condition<.45)
  if(k!==-1)heal(k,'Full Restore')
 }
 for(const [i,m] of r.squad.entries())if(m.condition>.08&&m.condition<.65)heal(i,'Potion')
 const target=r.squad.filter(m=>m.condition).sort((a,b)=>score(b,foes,strategy)-score(a,foes,strategy))
 for(const [i,m] of r.squad.entries())if(m.condition){
  const next=target.shift()
  if(next!==m){
   const j=r.squad.indexOf(next)
   assert.ok(swapTower(r,i,j))
   actions?.push('twSwap:'+i,'twSwap:'+j)
  }
  if(r.locker.length&&!r.squad[i].held){
   assert.ok(towerEquip(r,i,0))
   actions?.push('twKit:'+i,'twEquip:'+i+':0')
  }
 }
}
function decide(r,actions,strategy){
 function recruit(slot,replace){
  assert.ok(recruitTower(r,slot,replace))
  if(slot<0)actions?.push('twSkip')
  else if(replace==null)actions?.push('twSelect:'+slot,'twTake')
  else actions?.push('twSelect:'+slot,'twCompare','twTarget:'+replace,'twReplace')
 }
 if(r.n===12)return recruit(offersFor(r)[0].slot,r.squad.length===6?0:undefined)
 const foes=stageFor(r).foes
 const choice=offersFor(r).sort((a,b)=>score(b,foes,strategy)-score(a,foes,strategy))[0]
 if(r.squad.length===6){
  const worst=r.squad.slice().sort((a,b)=>score(a,foes,strategy)-score(b,foes,strategy))[0]
  if(score(worst,foes,strategy)<score(choice,foes,strategy))recruit(choice.slot,r.squad.indexOf(worst))
  else recruit(-1)
 }else recruit(choice.slot)
 if(r.phase==='supply'){
  const i=!r.pack.Revive&&r.squad.some(v=>!v.condition)?2:0
  assert.ok(takeSupply(r,i))
  actions?.push('twSupply:'+i,'twCollect')
 }
}
// One predetermined route per seed. The touch and engine playthroughs
// make the same picks and use the same visible lineup controls.
export const demoRoute=seed=>({
 535:{pair:[3,5]},
 623:{pair:[1,5],strategy:'lead',finalSwap:[0,1]},
 627:{pair:[0,4]},
 637:{pair:[1,2],strategy:'sweep'},
 713:{pair:[4,3],strategy:'lead'}
})[seed]
export function climb(seed,{check=false,keep=false,verbose=false,pair,route,onTurn,strategy,finalSwap}={}){
 let c=newCampaign(seed),r=newRun(c,'tower')
 const initial=structuredClone(c)
 const foes=stageFor(r).foes,loans=rentalsFor(r).sort((a,b)=>score(b,foes,strategy)-score(a,foes,strategy))
 const picks=pair||loans.slice(0,2).map(m=>m.slot)
 for(const slot of picks)assert.ok(pickRental(r,slot))
 route?.push([...picks.map(slot=>'twPick:'+slot),'twReview'])
 r.phase='preview';assert.ok(beginTower(c,r))
 let turns=0
 const lineups=[]
 for(let i=0;i<12;i++){
  planTeam(r,route?.at(-1),strategy)
  if(i===11&&finalSwap){
   const [a,b]=finalSwap
   assert.ok(swapTower(r,a,b))
   route?.at(-1).push('twSwap:'+a,'twSwap:'+b)
  }
  const b=runBattle(r)
  lineups.push(r.squad.map(m=>m.id))
  const state={...saveTag,c,b,ctx:{kind:'tower',run:r},home:false}
  let t=0
  while(!b.end&&t++<500){
   auto(b)
   onTurn?.(b,i+1)
   b.events=[]
   if(check)assert.ok(validSave(state),'Invalid turn '+t+' at '+b.label)
  }
  assert.ok(b.end&&b.round<48,'Stall on '+b.label+' seed '+seed)
  turns+=t
  if(verbose)console.log(b.label,b.end,t+' turns',b.reason)
  const reward=prizeFor(c,b,{run:r})
  if(check)assert.ok(validSave(state))
  if(!reward.next)break
  route?.push([])
  decide(reward.next,route?.at(-1),strategy)
  if(check){
   const restored=restoreSave(JSON.parse(JSON.stringify(state)))
   assert.ok(restored,'Failed to reload at '+b.label)
   c=restored.c;r=restored.b.reward.next
  }else r=reward.next
 }
 if(r.n===12){
  assert.ok(claimTower(c,r,keep?0:-1))
  assert.ok(!claimTower(c,r,keep?-1:0))
  assert.equal(c.coins,initial.coins+(keep?0:600))
  assert.equal(c.box.length,initial.box.length+Number(keep))
  if(keep)assert.equal(c.box.at(-1).met.tower,12)
 }else assert.equal(c.coins,initial.coins)
 assert.deepEqual(c.bag,initial.bag)
 assert.deepEqual(c.box.slice(0,initial.box.length),initial.box)
 assert.equal(c.tower,r.n)
 return {seed,cleared:r.n,turns,lineups}
}
