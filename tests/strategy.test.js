import {postgame} from './kanto-fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {battle,active,unit,where,gap,effectiveness} from '../src/combat.js'
import {preview,incoming} from '../src/planning.js'
import {template} from '../src/workshop.js'
import {moves} from '../src/rules.js'
import {instincts,ids,species,getLearn} from '../src/roster.js'
import {newCampaign} from '../src/campaign.js'
import {newRun,runBattle} from '../src/challenges.js'
import {towerDraft,rentalPools,rentalsFor} from '../src/tower.js'
import {draftPair} from './tower-fixture.mjs'
import {plan,auto} from '../src/ai.js'
import {wildIntent,wildAttack,wildPosition} from '../src/strategy.js'
import {dist} from '../src/boards.js'
function field(team,enemy,starts,options={}){
 const map=template(-1).map
 map.starts=starts
 const b=battle({team,enemy,map,difficulty:'Expert',wild:false,...options})
 b.cur=b.mark;b.time=0
 return b
}
test('A real Electric follow-up changes an expert’s decision from Whirlpool to Surf',()=>{
 const b=field([143,7],[7,25],[[49,60],[46,35]])
 const [v,w,user,ally]=b.units
 user.moved=true;user.moves=['Surf','Water Gun','Bubble','Whirlpool']
 b.tiles[60].kind='water'
 const before=structuredClone(b),action=plan(b)
 assert.equal(action.m.name,'Surf')
 const hint=preview(b,user,action.m,b.tiles[action.target]).follow
 assert.equal(hint.uid,ally.uid);assert.equal(hint.foes,2);assert.ok(!hint.risk)
 assert.deepEqual(before,b)
 ally.moves=['Tackle']
 assert.equal(plan(b).m.name,'Whirlpool')
})
test('Expert opponents can transform, set weather, interrupt and choose a safe landing',()=>{
 const b=field([9],[132],[[49],[46]])
 const choice=plan(b)
 assert.equal(choice.m.name,'Transform')
 auto(b,choice)
 assert.deepEqual(b.units[1].types,b.units[0].types)
 assert.deepEqual(b.units[1].moves,b.units[0].moves)
 const storm=field([7],[135,25,26],[[53],[46,35,57]])
 const u=active(storm)
 u.moves=['Storm Call','Tackle'];u.moved=true
 assert.equal(plan(storm).m.name,'Storm Call')
 const d=field([9],[25],[[49],[46]])
 d.casts.push({uid:1,name:'Hydro Pump',i:46,at:20})
 const r=plan(d)
 assert.equal(r.m.type,'Electric')
 assert.ok(!incoming(d)[0].cells.includes(r.i))
 auto(d,r);assert.equal(d.casts.length,0)
})
test('Wild instincts cover every species and produce distinct preferences',()=>{
 assert.equal(new Set(ids.map(id=>species[id].style)).size,6)
 for(const id of ids)assert.ok(instincts[species[id].style])
 const encounter=id=>{
  const b=field([9,68],[id,10],[[49,27],[46,45]],{wild:true})
  const [v,w,u,young]=b.units
  young.hp=10;u.hp=12
  const intent=wildIntent(b,u,[u,young],[v,w])
  return {b,u,young,v,w,intent,action:plan(b)}
 }
 const timid=encounter(133)
 assert.ok(dist(timid.b.tiles[timid.action.i],where(timid.b,timid.v))>gap(timid.b,timid.u,timid.v))
 const parent=encounter(115)
 assert.equal(parent.intent.ward,parent.young);assert.equal(gap(parent.b,parent.u,parent.young,parent.b.tiles[parent.action.i]),1)
 const flock=encounter(19)
 assert.ok(wildAttack(flock.b,flock.u,flock.intent.focus,flock.b.tiles[46],flock.intent)>0)
 const den=encounter(143)
 assert.ok(wildPosition(den.b,den.u,den.b.tiles[46],den.intent)>wildPosition(den.b,den.u,den.b.tiles[25],den.intent))
 const ghost=encounter(94)
 assert.equal(ghost.intent.style,'ambush')
 assert.equal(encounter(125).intent.style,'hunter')
})
test('Flood previews warn when a pending Electric attack will reach a previously dry ally',()=>{
 const b=field([25],[9,7],[[46],[51,49]])
 b.casts=[{uid:1,name:'Thunder Shock',at:30,i:47}]
 b.tiles[47].kind='water'
 const p=preview(b,b.units[1],moves.Surf,b.tiles[48])
 assert.ok(p.exposed.some(q=>q.uid===3&&q.damage>0&&q.move==='Thunder Shock'))
})
function allRentals(kind){
 if(kind==='tournament')return newRun(newCampaign(),kind,true).squad
 const rentals=new Map()
 for(let seed=0;seed<150;seed++)for(const m of rentalsFor(towerDraft(newCampaign(seed))))rentals.set(m.id,m)
 assert.deepEqual(new Set(rentals.keys()),new Set(rentalPools.flat()))
 return [...rentals.values()]
}
test('Every rental can damage every species and every opponent it encounters, even as the last survivor',()=>{
 let checked=0
 for(const kind of ['tower','tournament']){
  const c=postgame(483),r=kind==='tower'?draftPair(c):newRun(c,kind,true),rentals=allRentals(kind)
  const foes=Array.from({length:r.limit},(_,n)=>runBattle({...r,n}).units.filter(v=>v.side)).flat()
  for(const partner of rentals){
   const attacks=partner.moves.map(k=>moves[k]).filter(m=>m.p>0)
   for(const foe of [...ids.map(id=>species[id]),...foes]){
    assert.ok(attacks.some(m=>effectiveness(m,foe)>0),[kind,species[partner.id].name,foe.name].join(' · '))
    checked++
   }
  }
  if(kind==='tower'){
   const gengar=rentals.find(m=>m.id===94)
   const lowCost=gengar.moves.map(k=>moves[k]).filter(m=>m.p>0&&m.c===1)
   for(const id of [20,18,113,143])assert.ok(lowCost.some(m=>effectiveness(m,species[id])>0),species[id].name)
  }
 }
 assert.ok(checked>2*151*6)
})
test('Both rental squads use only moves learned at level 25 and have a 1 EP option',()=>{
 for(const kind of ['tower','tournament']){
  for(const m of allRentals(kind)){
   assert.ok(m.moves.every(k=>getLearn(m).includes(k)))
   assert.ok(m.moves.some(k=>moves[k].c===1));assert.ok(m.moves.every(k=>moves[k].c>0))
  }
 }
})
