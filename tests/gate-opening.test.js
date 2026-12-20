import {test} from 'node:test'
import assert from 'node:assert/strict'
import {active,occupant,battle} from '../src/combat.js'
import {encounter,opponentsFor} from '../src/campaign.js'
import {gateBriefing} from '../src/field-cues.js'
import {lineup,placement,applyLineup} from '../src/formation.js'
import {plan} from '../src/ai.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {verify,viridian,visit} from './kanto-path.mjs'
import {harborOpening} from './kanto-fixtures.mjs'
import {strictAction} from './battle-runner.mjs'

const c=harborOpening()
const ctx=contextOf(catalogByKey.harbor)
function stage(team=[35,23,33]){
 const b=encounter(c,ctx,'Expert')
 const init=lineup(b)
 team.forEach((tile,i)=>{
  const shift=placement(b,b.units[i],b.tiles[tile],init)
  assert.ok(shift,'Formation placement '+tile)
  applyLineup(b,shift)
 })
 verify(c,b,ctx)
 return b
}
const firstOrders=b=>{
 const actions=[]
 while(!b.end&&active(b).side&&actions.length<6){
  const choice=plan(b)
  actions.push([active(b).name,choice.m?.name])
  strictAction(b,choice)
  b.events=[]
 }
 return actions
}
test('A defender can stop the opening Fake Tears and Quick Attack breach at Vermilion Harbor',()=>{
 const open=stage()
 assert.deepEqual(firstOrders(open),[['Persian','Fake Tears'],['Raticate','Quick Attack']])
 assert.equal(open.reason,'The gate was breached.')
 assert.equal(occupant(open,open.tiles[open.goal]).name,'Raticate')
 const defended=stage([34,23,33])
 assert.equal(defended.units[0].i,defended.goal)
 assert.deepEqual(firstOrders(defended).map(a=>a[0]),['Persian','Raticate'])
 assert.ok(!defended.end&&!active(defended).side)
 assert.equal(occupant(defended,defended.tiles[defended.goal]).name,'Wartortle')
 verify(c,defended,ctx)
})
test('Both loading gate briefings warn about a real Quick Attack user at every Badge tier',()=>{
 for(const first of [1,4,7,25]){
  const user=viridian(first,43)
  visit(user,'vermilion')
  for(let n=0;n<=8;n++){
   user.badges=Array.from({length:n},(_,i)=>i)
   for(const key of ['harbor','vermilion2']){
    const mission=contextOf(catalogByKey[key])
    const before=JSON.stringify(user)
    const message=gateBriefing(opponentsFor(user,mission))
    assert.equal(JSON.stringify(user),before)
    assert.match(message,/In Formation, place a partner on the blue gate/)
    for(const difficulty of ['Relaxed','Standard','Expert']){
     const played=encounter(user,mission,difficulty)
     const runner=played.units.find(v=>v.side&&v.moves.includes('Quick Attack'))
     assert.equal(!!runner,key==='vermilion2'||n>=3)
     if(runner)assert.ok(message.includes(runner.name+' can leap past your line with Quick Attack.'))
     else assert.doesNotMatch(message,/leap|Quick Attack|Raticate/)
    }
   }
  }
 }
})

test('Only a friendly open gate allows deployment on the objective, including a reversible swap',()=>{
 for(const objective of ['block','guard','control','siege','escort','escape','sneak','rescue']){
  const b=battle({map:6,objective,goal:34,team:[8,55,41],enemy:[53,97,20]})
  const init=lineup(b)
  assert.equal(b.goal,34)
  const change=placement(b,b.units[0],b.tiles[b.goal],init)
  assert.equal(!!change,objective==='block',objective)
  if(!change)continue
  const tile=b.tiles[b.goal]
  applyLineup(b,change)
  const swap=placement(b,b.units[1],tile,init)
  assert.equal(swap.length,2)
  applyLineup(b,swap)
  assert.equal(occupant(b,tile).name,'Golduck')
  applyLineup(b,init)
  assert.deepEqual(lineup(b),init)
  for(const invalid of [{kind:'lava'},{kind:'void'},{prop:'tree'}]){
   assert.ok(!placement(b,b.units[0],{...tile,...invalid},init))
  }
 }
})
