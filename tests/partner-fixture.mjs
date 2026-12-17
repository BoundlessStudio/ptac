import {newCampaign,encounter} from '../src/campaign.js'
import {createMon} from '../src/roster.js'
import {at} from '../src/boards.js'
import {moves} from '../src/rules.js'

// Keep the target’s trained stats and damage examples reproducible.
export function partnerSetup(first='Surf',side=0,difficulty='Standard',seed=101){
 const info={
  Surf:[9,25,'Thunder Shock'],'Sunny Day':[6,3,'Solar Beam'],'Rain Dance':[9,134,'Water Gun'],
  'Helping Hand':[133,25,'Thunder Shock'],Hail:[87,91,'Ice Beam'], 'Storm Call':[25,26,'Thunder Shock']
 }
 const [leader,partner,next]=info[first]
 const c=newCampaign(seed),ctx={main:16}
 c.done=Array.from({length:16},(_,i)=>i);c.region=4;c.badges=[0,1,2,3]
 const squad=[leader,partner,17,28,97,135]
 c.box=squad.map((id,i)=>createMon(id,24,1001+i))
 for(const [i,move] of [[0,first],[1,next]]){
  const m=c.box[i]
  m.moves=[move,...m.moves.filter(key=>key!==move)].slice(0,4)
 }
 c.caught=[...squad];c.seen=[...squad];c.order=[0,1,2,3,4,5]
 const b=encounter(c,ctx,difficulty)
 for(const t of b.tiles)Object.assign(t,{kind:'grass',prop:'',h:1})
 const [u,v,w]=b.units,[x,y,z]=b.units.slice(6)
 b.time=0;b.nextRound=100;b.weather='Clear';b.cur=u.uid;b.events=[];b.log=[];b.casts=[]
 for(const mon of b.units){
  mon.at=100;mon.status={};mon.hp=mon.max;mon.energy=mon.cap;mon.turns=0;mon.moved=false
  if(mon.reserve)mon.restAt=0
  if(side)mon.side=1-mon.side
 }
 const place=(a,i,j,t)=>Object.assign(a,{i:at(b,i,j).i,at:t})
 place(u,2,3,0);place(v,3,2,20);place(w,1,6,85)
 place(x,6,3,32);place(y,5,3,44);place(z,9,4,89)
 u.turns=1
 if(first==='Surf'){
  place(x,8,3,32)
  for(const nx of [7,8])at(b,nx,3).kind='water'
 }
 if(first==='Helping Hand')place(y,5,2,44)
 const m=moves[first],i=m.effect==='weather'?u.i:first==='Helping Hand'?v.i:y.i
 return {b,c,ctx,u,v,w,x,y,z,m,i}
}

