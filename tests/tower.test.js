import {viridian} from './kanto-path.mjs'
import {postgame} from './kanto-fixtures.mjs'
import {saveTag} from '../src/saves.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {act,where,forecast,fieldSize,projectImpact,goalTitle,goalHelp} from '../src/combat.js'
import {auto} from '../src/ai.js'
import {newCampaign,party,encounter,expedition,prepareExpedition,revealExpedition,openField} from '../src/campaign.js'
import {newRun,modes,prizeFor,runBattle,stageFor,customBattle,setup} from '../src/challenges.js'
import {guardians} from '../src/collection.js'
import {createMon,derive,getLearn,health,ids,species} from '../src/roster.js'
import {moves,items,gear} from '../src/rules.js'
import {validSave,restoreSave} from '../src/saves.js'
import {shinyRates} from '../src/wild-odds.js'
import {towerFloors,towerLevel,towerFee,rentalsFor,pickRental,beginTower,activeTower,leaveTower,swapTower,
 opponentsAt,offersFor,recruitTower,suppliesAt,takeSupply,towerEquip,campHeal,canKeep,campaignPartner,claimTower} from '../src/tower.js'
import {clearFloor,draftPair,reachFloor} from './tower-fixture.mjs'

const json=d=>JSON.parse(JSON.stringify(d))
const preview=c=>{
 const run=newRun(c,'tower')
 pickRental(run,0);pickRental(run,1);run.phase='preview'
 return run
}
const saved=(c,run)=>({...saveTag,c,b:runBattle(run),home:false,ctx:{kind:'tower',run}})
const check=d=>{
 const raw=json(d)
 assert.ok(validSave(raw))
 assert.deepEqual(restoreSave(structuredClone(raw)),raw)
 return raw
}
const sameTeam=c=>json({order:c.order,box:c.box,bag:c.bag,seen:c.seen,caught:c.caught,seed:c.seed,day:c.day,hunt:c.hunt})
const frozenOnFalse=(value,fn)=>{
 const before=structuredClone(value)
 assert.ok(!fn())
 assert.deepEqual(value,before)
}

test('The opening goal, log, objective help and victory describe battling trainers, while wild encounters still allow catches',()=>{
 const c=postgame(497),r=draftPair(c,[4,1]),b=runBattle(r)
 assert.equal(b.wild,false)
 assert.equal(goalTitle(b),'Defeat the opposing team')
 assert.match(goalHelp(b),/invite one rival/)
 assert.ok(b.log.some(s=>s.includes(goalTitle(b))))
 assert.doesNotMatch(b.log.join(' '),/captur|catch/i)
 for(let t=0;t<100&&!b.end;t++)auto(b)
 assert.equal(b.end,'win')
 assert.equal(b.reason,goalTitle(b))
 assert.match(goalHelp({...b,mode:'Skirmish'}),/cannot be captured/)
 assert.match(goalTitle({...b,wild:true}),/capture/)
 assert.match(goalHelp({...b,wild:true}),/capture/)
})

test('One Tower, six different rentals at one level, two distinct picks, no party shortcut',()=>{
 assert.equal(Object.values(modes).filter(([,title])=>title==='Battle Tower').length,1)
 const c=postgame(38)
 c.box.push(createMon(144,55),createMon(151,55))
 c.order=[5,4,3,2,1,0]
 const before=structuredClone(c)
 const r=newRun(c,'tower',false),rentals=rentalsFor(r)
 assert.deepEqual(r,newRun(c,'tower',true))
 assert.equal(r.phase,'draft')
 assert.equal(rentals.length,6)
 assert.equal(new Set(rentals.map(m=>m.id)).size,6)
 assert.ok(rentals.every(m=>m.floor===0&&m.level===25&&m.held===''&&m.condition===1&&!guardians.includes(m.id)))
 assert.deepEqual(rentalsFor(newRun(c,'tower')),rentals)
 for(const k of [-1,6,'2',1.5,undefined,null,NaN])frozenOnFalse(r,()=>pickRental(r,k))
 assert.ok(pickRental(r,1));assert.ok(pickRental(r,5))
 frozenOnFalse(r,()=>pickRental(r,3))
 assert.ok(pickRental(r,1));assert.ok(pickRental(r,4))
 assert.deepEqual(r.squad,[rentals[5],rentals[4]])
 assert.throws(()=>runBattle(r))
 frozenOnFalse(c,()=>beginTower(c,r))
 assert.deepEqual(c,before)
 r.phase='preview'
 assert.ok(swapTower(r,0,1))
 assert.deepEqual(r.squad,[rentals[4],rentals[5]])
 const shown=runBattle(r)
 assert.deepEqual(c,before)
 assert.ok(beginTower(c,r))
 assert.deepEqual(runBattle(r),shown)
 assert.deepEqual(r.pack,{Potion:2,Revive:1,Ether:1,'Full Restore':1})
 assert.equal(runBattle(r).playerCount,2)
 assert.equal(r.limit,12)
 assert.equal(c.coins,before.coins)
 assert.notDeepEqual(rentalsFor(newRun(c,'tower')),rentals)
 assert.ok(!pickRental(r,0))
 assert.equal('recoveries' in r,false)
})

test('Every opening pair and lead order previews the same two foes, weather and field across reload',()=>{
 for(const seed of [0,1,23,483,4294967295]){
  const c=postgame(seed),first=preview(c),stage=stageFor(first)
  for(let a=0;a<6;a++)for(let b=0;b<6;b++)if(a!==b){
   const player=json(c),r=draftPair(player,[a,b])
   assert.deepEqual(stageFor(r),stage)
   const d=check(saved(player,r))
   assert.deepEqual(d.b.units.filter(v=>!v.side).map(v=>v.slot),[a,b])
   assert.deepEqual(d.b.units.filter(v=>v.side).map(v=>v.id),stage.foes)
   assert.equal(d.b.weather,stage.weather)
   assert.equal(d.b.id,stage.map)
   assert.equal(d.b.units.length,4)
  }
 }
})

test('Twelve authored floors vary their rosters by run, preserving the themes and three guardian slots',()=>{
 const seen=towerFloors.map(()=>new Set())
 for(let seed=0;seed<96;seed++){
  const c=postgame(seed),r=draftPair(c)
  for(const [n,floor] of towerFloors.entries()){
   const q=stageFor({...r,n}),team=opponentsAt(r,n)
   assert.deepEqual(team.map(m=>m.id),q.foes)
   assert.deepEqual(q.foes,stageFor({...json(r),n}).foes)
   assert.equal(q.map,floor.map);assert.equal(q.objective,floor.objective)
   assert.equal(q.foes.length,floor.count)
   assert.equal(new Set(q.foes).size,floor.count)
   assert.equal(!!q.edict,(n+1)%4===0)
   if(q.edict){
    assert.equal(q.foes[0],{3:151,7:145,11:150}[n])
    assert.ok(!team[0].luminous)
    if(n===7){
     assert.deepEqual(team[0].moves,['Storm Call','Thunder Wave','Thunder Shock','Drill Peck'])
     assert.ok(team[0].moves.every(k=>getLearn(team[0]).includes(k)))
    }
   }
   const recruits=offersFor({...r,n:n+1,phase:'recruit'})
   assert.ok(recruits.length)
   assert.deepEqual(recruits.map(m=>m.id),q.foes.slice(q.edict?1:0))
   for(const m of recruits){
    assert.ok(floor.pool.includes(m.id)&&!guardians.includes(m.id))
    assert.equal(m.held,'');assert.equal(m.level,towerLevel)
    assert.deepEqual(m.moves,team[m.slot].moves)
    assert.ok(m.moves.every(k=>getLearn(m).includes(k)))
   }
   seen[n].add(q.foes.join('/'))
  }
 }
 assert.ok(seen.every(s=>s.size>=4))
})

test('First attempt is free, a loss or withdrawal consumes it, and committing a new draft costs exactly 50 ₽',()=>{
 for(const outcome of ['loss','leave']){
  const c=postgame(17)
  c.coins=0;c.tower=12
  assert.equal(towerFee(c),0)
  const r=preview(c),stale=json(r)
  assert.ok(beginTower(c,r))
  assert.ok(activeTower(c,r))
  frozenOnFalse(c,()=>beginTower(c,stale))
  assert.equal(towerFee(c),50)
  const d=saved(c,r)
  if(outcome==='loss'){
   d.b.end='loss'
   assert.ok(!prizeFor(c,d.b,d.ctx).next)
   check(d)
  }else assert.ok(leaveTower(c,r))
  assert.ok(!activeTower(c,r))
  const draft=preview(c)
  for(const value of [0,1,49]){
   c.coins=value;frozenOnFalse(c,()=>beginTower(c,draft))
  }
  c.coins=50
  const copy=json(draft)
  assert.ok(beginTower(c,draft));assert.equal(c.coins,0)
  assert.equal(draft.attempt,2)
  for(const candidate of [r,stale,draft,copy])frozenOnFalse(c,()=>beginTower(c,candidate))
  check(saved(c,draft))
  assert.equal(c.coins,0)
 }
})

test('A paid run refunds once on clearing floor four, never on entry or a loss, even with duplicate results',()=>{
 for(const paid of [false,true]){
  const c=postgame(77),balance=c.coins
  if(paid)leaveTower(c,draftPair(c))
  const r=reachFloor(c,3)
  assert.equal(c.coins,balance-(paid?50:0))
  const d=saved(c,r),loss=json(d),duplicate=json(d)
  loss.b.end='loss'
  prizeFor(loss.c,loss.b,loss.ctx)
  assert.equal(loss.c.coins,c.coins)
  d.b.end=duplicate.b.end='win'
  const reward=prizeFor(c,d.b,d.ctx)
  assert.equal(c.coins,balance)
  assert.equal(c.tower,4)
  assert.equal(/refunded/.test(reward.text),paid)
  const snapshot=check(d)
  assert.equal(prizeFor(c,d.b,d.ctx),reward)
  assert.ok(!prizeFor(c,duplicate.b,duplicate.ctx).next)
  assert.deepEqual(c,snapshot.c)
  const loaded=restoreSave(snapshot)
  prizeFor(loaded.c,loaded.b,loaded.ctx)
  assert.equal(loaded.c.coins,balance)
  assert.ok(leaveTower(c,reward.next))
  assert.equal(c.coins,balance)
 }
})
test('Wins preserve exact HP for active, fainted and reserve slots. Only floor eight restores half to everyone',()=>{
 const c=postgame(12),before=sameTeam(c)
 let run=draftPair(c)
 while(run.n<12){
  const d=saved(c,run)
  const live=d.b.units.filter(m=>!m.side&&!m.npc)
  for(const [index,v] of live.entries())v.hp=index===0?v.max-1:index===1?0:Math.floor(v.max*.26)
  d.b.end='win'
  const next=prizeFor(c,d.b,d.ctx).next
  assert.equal(next.phase,'recruit')
  assert.equal(next.n,run.n+1)
  check(d)
  const copy=json(next.squad)
  let i=0
  for(const [j,m] of run.squad.entries()){
   const v=m.condition?live[i++]:null,expected=next.n===8?Math.min(1,(v?v.hp/v.max:0)+.5):v?v.hp/v.max:0
   assert.equal(next.squad[j].condition,expected)
   if(next.n!==8)assert.equal(health(next.squad[j])||0,v?.hp||0)
  }
  const offer=offersFor(next)[0]
  assert.ok(recruitTower(next,offer.slot,next.squad.length===6?5:undefined))
  assert.equal(next.squad.at(-1).condition,1)
  for(let j=0;j<Math.min(copy.length,5);j++)assert.deepEqual(next.squad[j],copy[j])
  if(next.phase==='supply')assert.ok(takeSupply(next,1))
  check(d)
  run=next
 }
 assert.deepEqual(sameTeam(c),before)
})
test('A recruit is a rival from the actual roster. Bosses, guest Pokémon, travelers and temporary move copies cannot join',()=>{
 const c=postgame(43)
 for(let n=0;n<12;n++){
  const guest=json(c),run=reachFloor(guest,n),before=sameTeam(guest)
  const {next,state}=clearFloor(guest,run,b=>{
   const rival=b.units.find(v=>v.side&&!v.boss)
   rival.hp=0;rival.status.burn=2;rival.moves=['Transform'];rival.held='Expert Belt'
   b.units.push({...rival,index:undefined,uid:++b.serial,id:19,npc:true})
  })
  const offers=offersFor(next)
  assert.deepEqual(offers.map(v=>v.id),stageFor(run).foes.filter(id=>!guardians.includes(id)))
  assert.ok(offers.every(v=>v.held===''&&v.condition===1&&v.moves.length===4&&!v.status&&!v.boss))
  if(n%4===3)frozenOnFalse(next,()=>recruitTower(next,0,next.squad.length===6?0:undefined))
  const keep=json(next)
  assert.ok(recruitTower(keep,-1))
  assert.deepEqual(keep.squad,next.squad)
  frozenOnFalse(keep,()=>recruitTower(keep,-1))
  for(const slot of [-2,6,null,NaN,undefined,.7,'0'])frozenOnFalse(next,()=>recruitTower(next,slot))
  for(const offer of offers){
   const copy=json(next),full=copy.squad.length===6
   if(!full)frozenOnFalse(copy,()=>recruitTower(copy,offer.slot,0))
   assert.ok(recruitTower(copy,offer.slot,full?2:undefined))
   assert.deepEqual(copy.squad[full?2:copy.squad.length-1],offer)
   assert.ok(copy.squad.length<=6)
   frozenOnFalse(copy,()=>recruitTower(copy,offer.slot))
   assert.deepEqual(sameTeam(guest),before)
  }
  assert.equal(state.b.reward.next,next)
 }
})
test('At six, every exact replacement is optional. HP, identity and equipment stay with the other five',()=>{
 const c=postgame(12),r=reachFloor(c,4)
 assert.equal(r.squad[1].id,r.squad[2].id)
 assert.notEqual(r.squad[1].floor,r.squad[2].floor)
 r.squad[1].condition=0;r.squad[3].condition=.29
 assert.ok(towerEquip(r,2,0))
 const {next,state}=clearFloor(c,r)
 const offer=offersFor(next)[0],held=next.squad[2].held
 for(const i of [-1,6,'2',2.2,NaN,undefined])frozenOnFalse(next,()=>recruitTower(next,offer.slot,i))
 for(let i=0;i<6;i++){
  const d=json(state),a=d.b.reward.next
  assert.ok(recruitTower(a,offer.slot,i))
  assert.equal(a.squad.length,6)
  assert.deepEqual(a.squad[i],offer)
  for(let j=0;j<6;j++)if(i!==j)assert.deepEqual(a.squad[j],next.squad[j])
  assert.deepEqual(a.locker,i===2?[held]:[])
  check(d)
 }
 const team=json(next.squad)
 assert.ok(recruitTower(next,-1));assert.deepEqual(next.squad,team)
 check(state)
})
test('Swaps target exact teammates even with duplicates and gaps. Entering battle skips only the fainted slots',()=>{
 const c=postgame(12),r=reachFloor(c,4),before=sameTeam(c)
 assert.equal(r.squad[1].id,r.squad[2].id)
 r.squad[0].condition=0;r.squad[1].condition=.2;r.squad[2].condition=.7;r.squad[4].condition=0
 towerEquip(r,1,0)
 const original=json(r.squad)
 for(const bad of [[0,2],[4,5],[5,5],[-1,3],[3,6],[1,'3'],[null,2]])frozenOnFalse(r,()=>swapTower(r,...bad))
 assert.ok(swapTower(r,1,5))
 assert.deepEqual(r.squad,[0,5,2,3,4,1].map(i=>original[i]))
 const {b}=check(saved(c,r))
 assert.equal(b.units.find(v=>v.id===12).passive,'Tinted Lens')
 assert.ok(!b.events.some(e=>e.type==='hp'&&e.source==='Renewal'))
 assert.deepEqual(b.units.filter(v=>!v.side).map(v=>[v.index,v.floor,v.slot,v.held,v.hp+(b.events.find(e=>e.type==='hp'&&e.uid===v.uid)?.amount||0),!!v.reserve]),
  [5,2,3,1].map((i,k)=>[k,original[i].floor,original[i].slot,original[i].held,health(original[i]),k>=fieldSize(b.level)]))
 assert.deepEqual(sameTeam(c),before)
})
test('Three distinct supply choices only on floors 3, 6 and 9. Held gear moves through the Tower locker and stays out of campaign',()=>{
 const c=postgame(390),before=sameTeam(c)
 let r=draftPair(c)
 for(let n=1;n<=12;n++){
  const {next,state}=clearFloor(c,r)
  frozenOnFalse(next,()=>takeSupply(next,1))
  assert.ok(recruitTower(next,-1))
  const list=suppliesAt(next)
  if(![3,6,9].includes(n)){
   assert.deepEqual(list,[])
   frozenOnFalse(next,()=>takeSupply(next,0))
  }else{
   assert.equal(next.phase,'supply')
   assert.equal(new Set(list).size,3)
   assert.equal(list[2],'Revive')
   assert.deepEqual(list,suppliesAt(check(state).b.reward.next))
   for(const k of [-1,3,1.5,undefined,'1'])frozenOnFalse(next,()=>takeSupply(next,k))
   for(const k of [0,1,2]){
    const d=json(state),a=d.b.reward.next
    assert.ok(takeSupply(a,k))
    frozenOnFalse(a,()=>takeSupply(a,k))
    assert.equal(a.pack.Revive,next.pack.Revive+Number(k===2))
    if(k<2)assert.equal(a.locker.at(-1),list[k])
    check(d)
   }
   assert.ok(takeSupply(next,n===9?2:0))
   if(n===3){
    assert.ok(towerEquip(next,0,0))
    assert.equal(next.squad[0].held,list[0])
    assert.equal(runBattle(next).units[0].held,list[0])
    assert.ok(!Object.hasOwn(runBattle(next).bag,list[0]))
    frozenOnFalse(next,()=>towerEquip(next,1,0))
    assert.ok(towerEquip(next,0,-1))
    assert.equal(next.squad[0].held,'')
    assert.ok(towerEquip(next,1,0))
   }
   if(n===6)assert.ok(towerEquip(next,0,0))
  }
  check(state)
  assert.deepEqual(sameTeam(c),before)
  r=next
 }
})
test('Focus Sash is a single-use held item in both the Tower and the campaign. Forecast is pure and Sturdy takes precedence',()=>{
 const c=postgame(483),r=reachFloor(c,3,{supply:1})
 assert.deepEqual(r.locker,['Focus Sash'])
 assert.equal(gear['Focus Sash'],items['Focus Sash']);assert.equal(items['Focus Sash'][1],65)
 assert.ok(towerEquip(r,0,0))
 const d=check(saved(c,r)),{b}=d
 const v=b.units[0],u=b.units.at(-1)
 assert.equal(v.held,'Focus Sash')
 u.i=v.i+1;u.attack=800;u.energy=u.cap;u.moves[0]='Tackle';b.cur=u.uid
 const prev=v.passive
 v.passive='Sturdy';assert.equal(forecast(b,u,moves.Tackle,v).stopped,'Sturdy');v.passive=prev
 v.hp--;assert.equal(forecast(b,u,moves.Tackle,v).stopped,'');v.hp++
 const copy=json(b),hit=forecast(b,u,moves.Tackle,v)
 assert.equal(hit.power,v.max-1)
 assert.equal(hit.stopped,'Focus Sash')
 assert.equal(forecast(b,u,moves['False Swipe'],v).stopped,'False Swipe')
 const projected=projectImpact(b,u,moves.Tackle,where(b,v))
 assert.equal(projected.units[0].hp,1)
 assert.equal(projected.units[0].held,'')
 assert.deepEqual(json(b),copy)
 assert.ok(act(b,moves.Tackle,v.i))
 assert.equal(v.hp,1);assert.equal(v.held,'')
 assert.ok(b.log.some(s=>s.includes('Focus Sash')))
 v.hp=v.max
 assert.equal(forecast(b,u,moves.Tackle,v).stopped,'')
 b.end='win'
 const next=prizeFor(d.c,b,d.ctx).next
 assert.equal(next.squad[0].held,'')
 assert.deepEqual(next.locker,[])
 check(d)
 const campaign=json(d)
 campaign.c.box[0].held='Focus Sash'
 assert.ok(validSave(campaign))
 campaign.c.box[0].held='Unlisted item'
 assert.ok(!validSave(campaign))
})

test('Custom slots and campaign fields allow Focus Sash and still reject unknown gear, even with a misleading battle label',()=>{
 const c=postgame(483)
 for(const kind of ['sandbox','skirmish']){
  const rules=setup(kind)
  for(const [side,team] of rules.teams.entries())for(const [i,id] of team.entries())rules.custom[side+'-'+i]=createMon(id,25,i)
  const data=check({...saveTag,c,b:customBattle(rules),ctx:{kind,rules},home:false})
  for(const key of Object.keys(rules.custom)){
   const copy=json(data)
   copy.ctx.rules.custom[key].held='Focus Sash'
   assert.ok(restoreSave(json(copy)))
   copy.ctx.rules.custom[key].held='Unlisted item'
   assert.equal(restoreSave(copy),null,kind+' custom '+key)
  }
 }
 const ctx={expedition:expedition(c)}
 const story=check({...saveTag,c,b:encounter(c,ctx),ctx,home:false})
 story.b.mode='Battle Tower'
 story.b.units[0].held='Focus Sash'
 assert.ok(restoreSave(json(story)))
 story.b.units[0].held='Unlisted item'
 assert.equal(restoreSave(story),null)
 const tower=saved(c,draftPair(c))
 tower.resume={b:story.b,ctx:story.ctx}
 assert.equal(restoreSave(json(tower)),null)
})
test('Only the equipped rental can hold its Sash on the field and battle supplies cannot exceed the pack',()=>{
 const c=postgame(483),r=reachFloor(c,3,{supply:1})
 assert.ok(towerEquip(r,0,0))
 const state=check(saved(c,r))
 const used=json(state)
 used.b.bag.Potion--
 used.b.units[0].held=''
 check(used)
 for(const corrupt of [
  d=>d.b.units[1].held='Focus Sash',d=>d.b.units.at(-1).held='Focus Sash',
  d=>d.b.bag.Potion++,d=>d.b.bag['Ultra Ball']=1,d=>delete d.b.bag.Ether
 ]){
  const copy=json(state);corrupt(copy)
  assert.equal(restoreSave(copy),null,String(corrupt))
 }
})
test('An open entry requires its actual Tower battle, while a closed run allows a fresh draft',()=>{
 const c=postgame(483),r=draftPair(c)
 const home={...saveTag,c,home:true}
 const ctx={expedition:expedition(c)}
 const story={...saveTag,c,home:false,b:encounter(c,ctx),ctx}
 const draft={...home,towerDraft:{picks:[],preview:false}}
 const hybrid=saved(c,r)
 check(hybrid)
 hybrid.ctx.main=0
 for(const d of [home,draft,story,hybrid])assert.equal(restoreSave(json(d)),null)
 assert.ok(leaveTower(c,r))
 for(const d of [home,draft,story])check(d)
})
test('At the summit the same species can be an ineligible rental and an eligible recruit. A replacement withdraws eligibility',()=>{
 const c=postgame(12),r=reachFloor(c,11)
 const {next,state}=clearFloor(c,r)
 assert.equal(next.squad[1].id,next.squad[2].id)
 const removed=next.squad[2]
 assert.ok(!claimTower(c,next,-1))
 assert.ok(recruitTower(next,1,2))
 check(state)
 assert.ok(!canKeep(next,removed))
 assert.ok(!canKeep(next,next.squad[1]))
 assert.ok(canKeep(next,next.squad[2]))
 assert.equal(next.squad[2].floor,12)
 for(const i of [-2,0,1,6,NaN,null,'2'])frozenOnFalse(state,()=>claimTower(c,next,i))
 for(const id of guardians){
  const bad=json(state),r=bad.b.reward.next
  r.squad[2].id=id
  assert.ok(!validSave(bad))
  frozenOnFalse(bad,()=>claimTower(bad.c,r,2))
 }
 assert.ok(claimTower(c,next,2))
 assert.equal(c.box.at(-1).met.tower,12)
 check(state)
})

test('The final reward is exclusive and one-time across reload, stale copies, double clicks and later runs',()=>{
 for(const index of [-1,2]){
  const c=postgame(483),before=json(c)
  const {next,state}=clearFloor(c,reachFloor(c,11))
  assert.equal(c.coins,before.coins)
  assert.equal(c.tower,12)
  assert.ok(!claimTower(c,next,index))
  assert.ok(recruitTower(next,-1))
  const stale=json(next)
  assert.ok(claimTower(c,next,index))
  assert.equal(c.coins,before.coins+(index<0?600:0))
  assert.equal(c.box.length,before.box.length+Number(index>=0))
  assert.equal(c.log.length,1)
  const settled=check(state)
  for(const a of [-1,2,4])for(const r of [next,stale])frozenOnFalse(state,()=>claimTower(c,r,a))
  assert.deepEqual(prizeFor(settled.c,settled.b,settled.ctx),settled.b.reward)
  assert.deepEqual(settled.c,json(c))
  const newRun=draftPair(c)
  assert.ok(activeTower(c,newRun))
  frozenOnFalse(c,()=>claimTower(c,stale,index))
 }
 const c=postgame(900),start=c.coins,r=reachFloor(c,12,{offer:-1})
 assert.equal(r.squad.length,2)
 for(let i=0;i<2;i++)assert.ok(!claimTower(c,r,i))
 assert.ok(claimTower(c,r,-1))
 assert.equal(c.coins,start+600)
})
test('A campaign recruit keeps its nature, IVs and color at a legal party level. All Tower-only state stays behind',()=>{
 for(const roster of [[1,4,8,9],[55,54,52,51,50,55]]){
  const c=postgame(219)
  c.order=roster.map((_,i)=>i);c.box=roster.map((level,i)=>createMon(i+1,level))
  for(const {id} of c.box){if(!c.caught.includes(id))c.caught.push(id);if(!c.seen.includes(id))c.seen.push(id)}
  const home=json(c),level=Math.round(roster.reduce((a,v)=>a+v,0)/roster.length)
  const r=reachFloor(c,11)
  const index=2
  assert.ok(towerEquip(r,index,0))
  r.squad[index].condition=0
  const {state,next}=clearFloor(c,r)
  assert.ok(recruitTower(next,-1))
  const candidate=next.squad[index]
  assert.ok(candidate.held&&candidate.skills.length&&candidate.luminous&&!candidate.condition)
  const projection=campaignPartner(c,next,index)
  const seen=check(state)
  assert.deepEqual(projection,campaignPartner(seen.c,seen.b.reward.next,index))
  assert.ok(claimTower(c,next,index))
  const kept=c.box.at(-1)
  assert.equal(kept.level,level)
  assert.equal(kept.nature,candidate.nature)
  assert.deepEqual(kept.iv,candidate.iv)
  assert.equal(kept.luminous,true);assert.equal(kept.id,candidate.id)
  assert.deepEqual(kept,projection)
  assert.deepEqual(kept.skills,[]);assert.equal(kept.held,'');assert.equal(kept.xp,0);assert.equal(kept.bond,10)
  assert.equal(health(kept),derive(kept).max)
  assert.equal(kept.moves.length,4)
  assert.ok(kept.moves.every(k=>getLearn(kept).includes(k)))
  for(const k of ['condition','floor','slot','status','berryUsed','original','legacy','copy','form'])assert.ok(!(k in kept),k)
  assert.equal(kept.met.day,c.day);assert.equal(kept.met.tower,1)
  assert.equal(c.order.length,Math.min(6,roster.length+1))
  assert.deepEqual(c.order,roster.length<6?[...home.order,roster.length]:home.order)
  assert.deepEqual(c.box.slice(0,-1),home.box)
  assert.ok(c.caught.includes(kept.id)&&c.seen.includes(kept.id))
  assert.deepEqual(c.bag,home.bag);assert.equal(c.coins,home.coins)
  check(state)
 }
})
test('Old Tower saves are incompatible even with a suspended story or completed victory',()=>{
 for(const resume of [false,true])for(const finished of [false,true])for(const rental of [false,true]){
  const c=postgame(483)
  c.tower=finished?12:6
  if(finished)c.coins+=600
  const run={kind:'tower',limit:12,n:finished?11:6,rental,record:0,recoveries:1,
   squad:party(c).map(m=>({...m,level:27,condition:1})),pack:{Potion:2,Revive:2,Ether:1,'Full Restore':1}}
  const b=customBattle(setup('skirmish'))
  b.mode='Battle Tower'
  if(finished){b.end='win';b.reward={text:'All floors cleared!  +600 ₽'}}
  const paused=resume?{b:openField(c),ctx:{main:0}}:null
  const d=json({version:2,c,home:false,b,ctx:{kind:'tower',run},resume:paused})
  for(const data of [d,{...d,...saveTag}]){
   const old=structuredClone(data)
   assert.equal(validSave(data),false)
   assert.equal(restoreSave(data),null)
   assert.deepEqual(data,old)
  }
 }
})
test('Tower entry requires the championship and never consumes a fee or free attempt early',()=>{
 const c=viridian()
 const draft=preview(c)
 frozenOnFalse(c,()=>beginTower(c,draft))
 assert.equal(towerFee(c),0)
 assert.equal(c.towerEntry,undefined)
})
test('A stale or parallel draft, result or copy from another campaign cannot charge, refund or redeem',()=>{
 const a=postgame(9),b=postgame(10),start=a.coins
 const live=draftPair(a)
 frozenOnFalse(a,()=>beginTower(a,preview(a)))
 const other=draftPair(b)
 assert.ok(!activeTower(a,other)&&!activeTower(b,live))
 const d=saved(b,other)
 d.b.end='win'
 assert.ok(!prizeFor(a,d.b,d.ctx).next)
 assert.equal(a.tower,0)
 assert.equal(a.coins,start)
 for(const c of [a,b]){
  const d=preview(c)
  d.squad[1]=d.squad[0]
  assert.ok(leaveTower(c,c===a?live:other))
  frozenOnFalse(c,()=>beginTower(c,d))
 }
})
test('Reject corrupted sources, loadouts, equipment, ledger, pending actions and unsupported formats',()=>{
 const c=postgame(483),r=reachFloor(c,4)
 const {state,next}=clearFloor(c,r)
 next.choice=offersFor(next)[0].slot;next.comparing=true;next.replace=2
 check(state)
 const invalid=[
  r=>r.format=4,r=>r.kind='tournament',r=>r.n++,r=>r.attempt++,r=>r.seed++,r=>r.phase='claimed',r=>r.phase='supply',
  r=>r.charm='yes',r=>r.choice=88,r=>r.comparing='true',r=>r.replace=-1,r=>delete r.choice,
  r=>r.squad[0].floor=-1,r=>r.squad[0].slot=6,r=>r.squad[0].id=144,
  r=>r.squad[0].iv[0]=8,r=>r.squad[0].moves.pop(),r=>r.squad[0].level=54,r=>r.squad[0].luminous=true,
  r=>r.squad.push(r.squad[1]),r=>r.squad[1]=r.squad[0],r=>r.squad[4]=r.squad[2],
  r=>r.squad[0].held=r.locker[0],r=>r.gifts.push('Revive'),r=>r.locker.push('Eviolite'),
  r=>r.pack.Revive+=1,r=>r.pack['Great Ball']=18,r=>delete r.pack.Potion,r=>r.squad[2].condition=-1
 ]
 for(const corrupt of invalid){
  const copy=json(state)
  corrupt(copy.b.reward.next)
  assert.ok(!validSave(copy),String(corrupt))
  assert.equal(restoreSave(copy),null)
 }
 for(const corrupt of [
  d=>d.c.towerEntry.id=2,d=>d.c.towerEntry.closed=true,d=>d.c.towerEntry.cleared--,d=>d.c.tower=0,
  d=>d.c.towerEntry=null,d=>d.c.seed++,d=>d.b.units[0].slot++,d=>d.ctx.run.n=0,
  d=>d.b.reward.atCamp='yes',d=>d.towerReset=true,d=>d.towerDraft={picks:[0,1],preview:true}
 ]){
  const copy=json(state);corrupt(copy);assert.ok(!validSave(copy),String(corrupt))
 }
 const home={...saveTag,c:postgame(32),home:true}
 for(const t of [{preview:true,picks:[0,1]},{preview:false,picks:[]},{preview:false,picks:[1]}])check({...home,towerDraft:t})
 for(const t of [{preview:true,picks:[1]},{preview:false,picks:[5,5]},{preview:true,picks:[-1,6]},{picks:[1]},true,null])assert.ok(!validSave({...home,towerDraft:t}))
})

test('A locked wild encounter, its exact Pokémon, the party and all trial records survive a Tower run for money',()=>{
 const c=postgame(204),done=c.done.slice(),side=c.side.slice()
 c.trail=13
 const q=prepareExpedition(c)
 revealExpedition(c,q)
 const group=expedition(c),ctx={expedition:group},b=encounter(c,ctx)
 const frozen={b:json(b),ctx:json(ctx)},before=sameTeam(c)
 const {state,next}=clearFloor(c,reachFloor(c,11))
 state.resume={ctx,b}
 check(state)
 assert.ok(recruitTower(next,1,2))
 assert.ok(claimTower(c,next,-1))
 const after=check(state)
 assert.deepEqual(after.resume,frozen)
 assert.deepEqual(sameTeam(c),before)
 assert.deepEqual(expedition(c),group)
 assert.deepEqual(c.done,done);assert.deepEqual(c.side,side)
 assert.equal(c.expeditions,0)
})
test('The result uses the same rarity rules, with one saved Charm roll and no reroll for declining, hovering or previewing',()=>{
 assert.deepEqual(shinyRates,{wild:512,leader:256,event:64,legendary:4096})
 const c=postgame(219),shiny=reachFloor(c,11)
 assert.ok(shiny.squad[2].luminous)
 const {next}=clearFloor(c,shiny)
 recruitTower(next,-1)
 const color=next.squad.map(m=>m.luminous)
 for(const i of [3,2,4,0,2,1,5,3,2]){
  const candidate=campaignPartner(c,next,i)
  if(candidate)assert.equal(candidate.luminous,color[i])
 }
 assert.deepEqual(next.squad.map(m=>m.luminous),color)
 const full=postgame(219);full.caught=ids.slice()
 const bonus=draftPair(full)
 assert.ok(bonus.charm)
 assert.ok(opponentsAt(bonus,0)[0].luminous)
})
