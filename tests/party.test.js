import {fieldParty,fieldSave} from './kanto-fixtures.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {levelMoves,unlockLevels} from '../src/level-moves.js'
import {dex} from '../src/species.js'
import {species,ids,createMon,derive,getLearn,learnedAt,evolutionPlan,evolve,canEvolve,skillPoints} from '../src/roster.js'
import {trainingTypes,trainingOptions,statKeys} from '../src/training.js'
import {moves,types} from '../src/rules.js'
import {newCampaign,openField,encounter} from '../src/campaign.js'
import {actions,act,alive,occupant,battle,forecast,active,move,wait,where,fieldSize,reserves,switchPlan,switchPokemon,restTicks,recallTicks,speedDelay,itemMove,affordable,undo} from '../src/combat.js'
import {plan,auto} from '../src/ai.js'
import {preview,targetPoints} from '../src/planning.js'
import {validSave,restoreSave,saveTag} from '../src/saves.js'
import {bannerState,missionUnit,occupies} from '../src/objectives.js'
import {template} from '../src/workshop.js'
import {storyline} from '../src/story.js'

const copy=v=>JSON.parse(JSON.stringify(v))
function fresh(){
 const c=fieldParty(483)
 const b=battle({team:c.order.map(i=>c.box[i]),enemy:[19,16,133],fieldLimit:2,level:5,wild:false,bag:c.bag})
 b.cur=b.units[0].uid;b.units[0].at=b.time
 return fieldSave(b,c)
}
function blank(){
 const map=template(-1).map
 map.starts=[[46,35,13,24],[49,60,51,29]]
 const b=battle({team:[25,4,7,1],enemy:[133,7,25,1],map,wild:false,fieldLimit:2})
 const [a,g,v,w,t]=b.units
 b.time=0;b.cur=a.uid;b.units.forEach((f,i)=>{f.at=i?90:0})
 return {b,a,g,v,w,t}
}
test('Pokédex facts, all base stats, move order and level gates agree across 151 species',()=>{
 assert.deepEqual(species[6].base,[78,84,78,109,85,100])
 assert.equal(species[6].weight,90.5)
 assert.equal(species[25].height,.4);assert.equal(species[25].weight,6)
 assert.equal(species[1].genus,'Seed')
 for(const id of ids){
  const s=species[id],m=createMon(id,1)
  assert.ok(s.genus&&s.height>0&&s.weight>0)
  assert.deepEqual(s.base,dex[id-1].slice(6))
  assert.equal(m.iv.length,6)
  assert.deepEqual(m.moves,s.learn.slice(0,4))
  assert.equal(new Set(m.moves).size,Math.min(4,s.learn.length))
  assert.ok(s.learn.every(k=>moves[k]&&moves[k].c>0))
  assert.ok(s.evolutions.every(([v])=>species[v].parent===id))
  for(let level=1;level<=55;level++){
   m.level=level
   const previous=levelMoves[id].split('/').filter((_,i)=>unlockLevels[id][i]<=level)
   const known=getLearn(m)
   assert.deepEqual(known,s.learn.filter((_,i)=>s.levels[i]<=level))
   for(const k of previous)assert.ok(known.includes(k),s.name+' lost '+k+' at Lv. '+level)
   assert.equal(getLearn(m).includes('False Swipe'),level>=5&&s.learn.includes('False Swipe'))
   assert.ok(getLearn(m).every(k=>learnedAt(s.learn.indexOf(k),s)<=level))
   assert.equal(skillPoints(m),Math.min(4,Math.floor(level/4)))
  }
 }
})
test('Type paths train exactly the two displayed stats on each tier, while mono types share the right branch',()=>{
 const mono=trainingOptions(['Water']).filter((_,i)=>i%2)
 const unique=new Set(types.map(t=>JSON.stringify(trainingOptions([t]))))
 assert.equal(unique.size,18)
 assert.deepEqual(trainingTypes(species[6].types),['Fire','Flying'])
 assert.deepEqual(trainingTypes(species[16].types),['Normal','Flying'])
 for(const id of ids){
  const m=createMon(id,20),s=species[id],ops=trainingOptions(s.types),before=derive(m)
  const branches=trainingTypes(s.types)
  if(s.types.length===1){
   assert.equal(branches[1],'Balance')
   assert.deepEqual(ops.filter((_,i)=>i%2),mono)
  }else assert.deepEqual(branches,s.types)
  for(let i=0;i<8;i++){
   const after=derive({...m,skills:[i]})
   assert.notDeepEqual(ops[i],ops[i^1])
   for(const k of statKeys){
    assert.equal(after[k]-before[k],ops[i].find(o=>o.key===k)?.value??0)
   }
   assert.deepEqual(actions(m),m.moves.map(k=>moves[k]))
  }
  assert.deepEqual(derive(m),before)
 }
})
test('Damage uses only the specified attacking and defending stat pair',()=>{
 const {b,a,t}=blank()
 for(const m of Object.values(moves)){
  assert.equal(m.category==='Status',m.p<=0,m.name)
  assert.ok(m.c>0&&['Physical','Special','Status'].includes(m.category))
 }
 for(const [name,atk,def,otherAtk,otherDef] of [['Quick Attack','attack','defense','spAttack','spDefense'],['Thunderbolt','spAttack','spDefense','attack','defense']]){
  const m=moves[name],base=forecast(b,a,m,t)
  assert.equal(base.offense,a[atk]);assert.equal(base.defense,t[def])
  assert.equal(forecast(b,{...a,[otherAtk]:999},m,{...t,[otherDef]:999}).power,base.power)
  assert.ok(forecast(b,{...a,[atk]:a[atk]+30},m,t).power>base.power)
  assert.ok(forecast(b,a,m,{...t,[def]:t[def]+10}).power<base.power)
 }
 assert.equal(moves['Thunder Wave'].category,'Status')
 const m=createMon(25)
 for(const [item,key,rate] of [['Wise Glasses','spAttack',1.1],['Assault Vest','spDefense',1],['Muscle Band','attack',1.1],['Eviolite','defense',1.5],['Eviolite','spDefense',1.5]]){
  assert.equal(derive({...m,held:item})[key],Math.round(derive(m)[key]*rate))
 }
 const full={...m,moves:m.moves.filter(k=>moves[k].p>0)}
 assert.equal(derive({...full,held:'Assault Vest'}).spDefense,Math.round(derive(full).spDefense*1.5))
 const evolved=createMon(26)
 assert.deepEqual(derive({...evolved,held:'Eviolite'}),derive(evolved))
})
test('Switch is a single committed action with separate recall and send costs. Bench can only restore EP',()=>{
 const s=fresh(),{b}=s,[a,g,v]=b.units
 const slot=a.i,bag=copy(b.bag),now=b.time
 a.energy=0;a.hp-=12;a.status.poison=3
 const hp=a.hp,before=copy(b)
 assert.equal(alive(b).filter(missionUnit).length,2)
 assert.equal(reserves(b,a).length,2)
 const p=switchPlan(b,a,v)
 assert.equal(p.ticks,recallTicks+Math.ceil(speedDelay(b,v)/2))
 assert.equal(switchPokemon(b,g.uid),false)
 assert.equal(switchPokemon(b,b.mark),false)
 assert.deepEqual(copy(b),before)
 assert.ok(switchPokemon(b,v.uid))
 assert.equal(a.reserve,true);assert.equal(v.reserve,undefined)
 assert.equal(v.at,now+p.ticks);assert.equal(b.actions,1)
 assert.equal(occupant(b,b.tiles[slot]),v)
 assert.equal(active(b)===v,false)
 assert.deepEqual(b.bag,bag)
 assert.ok(!alive(b).includes(a)&&!missionUnit(a)&&!occupies(b,a,b.tiles[a.i]))
 assert.deepEqual(restoreSave(copy(s)),copy(s))
 for(let i=0;i<13;i++){
  assert.ok(active(b)!==a)
  wait(b,true)
  assert.equal(a.energy,Math.min(a.cap,Math.floor((b.time-now)/restTicks)))
  assert.equal(a.hp,hp);assert.equal(a.status.poison,2)
 }
 assert.ok(a.energy>0)
 assert.ok(validSave(s))
})
test('No reserve can be attacked, conduct a chain, score on a flag, or be switched into an blocked tile',()=>{
 const {b,a,v,w,t}=blank()
 v.i=t.i;w.i=t.i
 const m=moves.Thunderbolt
 const hit=preview(b,a,m,where(b,t))
 assert.ok(hit.rows.some(r=>r.uid===t.uid))
 assert.ok(hit.rows.every(r=>![v.uid,w.uid].includes(r.uid)))
 assert.equal(targetPoints(b,a,m).has(v.uid),false)
 b.objective='control';b.goal=13;v.i=w.i=b.goal
 assert.equal(bannerState(b).held,false)
 b.casts=[{uid:a.uid,i:t.i,at:12,name:'Thunder Wave'}]
 assert.match(switchPlan(b,a,v).reason,/charge/)
 assert.ok(!switchPokemon(b,v.uid));b.casts=[]
 assert.ok(move(b,47))
 assert.match(switchPlan(b,a,v).reason,/Undo/)
 assert.ok(!switchPokemon(b,v.uid));undo(b)
 b.tiles[a.i].prop='rock'
 assert.ok(!switchPokemon(b,v.uid));assert.equal(b.actions||0,0)
})
test('Fainting fills open slots before defeat and a full-field Revive returns the fainted partner to reserve',()=>{
 const {b,a,g,v,w,t}=blank()
 a.hp=1;a.status.poison=1;a.at=0;g.at=91
 b.cur=t.uid;t.at=0
 assert.ok(wait(b))
 assert.equal(a.hp,0);assert.ok(!b.end)
 assert.equal(v.reserve,undefined)
 assert.equal(alive(b).filter(missionUnit).length,2)
 // The incoming partner leaves the tile free for the Revive.
 v.i=45;g.i=35;b.cur=g.uid
 assert.ok(act(b,itemMove('Revive'),a.i))
 assert.equal(a.hp,Math.ceil(a.max/2));assert.equal(a.reserve,true)
 assert.equal(alive(b).filter(missionUnit).length,2)
 assert.ok(reserves(b,g).includes(w))
})
test('No surprise fifth action, even with empty energy. AI swaps a tired partner and Wait restores energy without a bench',()=>{
 const {b,a}=blank();a.energy=0
 assert.equal(actions(a).length,4)
 assert.ok(actions(a).every(m=>!affordable(a,m)))
 const choice=plan(b)
 assert.ok(choice.switch)
 auto(b,choice);assert.equal(a.reserve,true)
 const solo=battle({team:[25],enemy:[19],fieldLimit:2,wild:false})
 const u=active(solo);u.energy=0
 wait(solo,false)
 assert.equal(u.energy,2)
})
test('Every story encounter limits leads by mission level and keeps all six accessible',()=>{
 for(const count of [0,1,4,7]){
  const c=fieldParty(43,[25,4,7,1,95,133])
  c.badges=Array.from({length:count},(_,i)=>i)
  for(const q of storyline){
   const b=encounter(c,{main:q.n})
   const front=alive(b).filter(missionUnit)
   const intro=q.tutorial==='duel'
   assert.equal(front.length,intro?1:fieldSize(b.level),q.title)
   assert.equal(front.length+reserves(b,front[0]).length,intro?1:6,q.title)
   assert.ok(alive(b).filter(u=>u.side).length<=3)
  }
 }
})

test('Held stones support every Eevee branch. Preview and cancellation keep the party and bag untouched',()=>{
 for(const e of species[133].evolutions){
  const m=createMon(133,18),c=newCampaign()
  m.held=e[2];m.skills=[0,3,4,7]
  const old=copy(m),bag=copy(c.bag)
  assert.ok(canEvolve(m,e,c))
  const p=evolutionPlan(m,e,c)
  assert.equal(p.id,e[0]);assert.equal(p.held,'')
  assert.deepEqual(m,old);assert.deepEqual(c.bag,bag)
  c.bag[e[2]]=2;assert.ok(evolve(m,e,c))
  assert.deepEqual(m,p);assert.equal(c.bag[e[2]],2)
  assert.equal(m.moves.length,4)
  assert.ok(getLearn(old).every(k=>getLearn(m).includes(k)))
 }
})
test('Old role saves are rejected even if relabeled as a new journey',()=>{
 const {c}=fresh()
 for(const m of c.box){
  m.role='Striker';m.mastery={Scout:3};m.inherit='Scout';m.skills=[1];m.iv=m.iv.slice(0,3)
 }
 const old={version:2,c,home:true}
 const before=copy(old)
 assert.equal(validSave(old),false)
 assert.equal(restoreSave(old),null)
 assert.deepEqual(copy(old),before)
 assert.equal(restoreSave({...old,...saveTag}),null)
 for(const bad of [{role:'Other'},{mastery:{Scout:4}},{inherit:'Guardian'},{iv:[0,1,2,3]}]){
  const s=copy(old);Object.assign(s.c.box[0],bad);assert.equal(restoreSave(s),null)
 }
})
test('Reject forged party stats, time, overdeployment, multiple training selections and active reserves',()=>{
 for(const edit of [
  s=>s.b.units[0].spAttack=-5,s=>s.b.units[0].spDefense=null,
  s=>s.b.units[0].reserve=true,s=>s.b.units[2].restAt=500,s=>s.b.units[2].reserve=false,
  s=>s.b.casts.push({uid:3,i:50,name:'Hydro Pump',at:100}),
  s=>s.c.box[0].skills=[1,0],s=>s.c.box[0].skills=[7],s=>s.c.box[0].iv.pop()
 ]){
  const s=fresh();edit(s);assert.equal(validSave(s),false,edit.toString())
 }
})
test('Every four-row choice survives evolution and applies the displayed boosts of the new types',()=>{
 let paths=0,transitions=0
 for(const id of ids){
  const s=species[id]
  for(const e of s.evolutions){
   paths++
   const c={badges:Array(8).fill(true),bag:e[1]==='Item'?{[e[2]]:1}:{},hour:22}
   for(let mask=0;mask<16;mask++){
    const skills=[0,1,2,3].map(t=>2*t+((mask>>t)&1))
    const m={...createMon(id,55),skills,bond:100}
    const before=copy(m)
    const next=evolutionPlan(m,e,c)
    assert.deepEqual(m,before)
    assert.ok(next,s.name)
    assert.deepEqual(next.skills,skills)
    assert.deepEqual(next.moves,m.moves)
    assert.equal(skillPoints(next),0)
    const after=derive(next),base=derive({...next,skills:[]})
    const options=trainingOptions(species[e[0]].types)
    for(const i of skills)for(const {key,value} of options[i])base[key]+=value
    assert.deepEqual(after,base)
    transitions++
   }
  }
 }
 assert.equal(paths,72)
 assert.equal(transitions,1152)
})

