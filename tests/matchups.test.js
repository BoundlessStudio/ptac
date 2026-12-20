import {fieldParty} from './kanto-fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {createMon,ids,species} from '../src/roster.js'
import {effectiveness,actions} from '../src/combat.js'
import {newCampaign,encounter} from '../src/campaign.js'
import {suggestedLead,battleHint,compareTypes,typeOptions,setOrder,swapLeads} from '../src/matchups.js'
import {storyline,requests} from '../src/story.js'

test('Every species matchup uses only the equipped damaging moves and the live type/ability rules',()=>{
 const list=ids.map(id=>createMon(id,40))
 for(const m of list)for(const v of list){
  const choices=actions(m).filter(a=>a.p>0&&a.target!=='ally')
  const {out}=compareTypes(m,v)
  if(!choices.length){assert.equal(out,undefined);continue}
  assert.ok(choices.includes(out.move))
  assert.equal(out.mult,Math.max(...choices.map(a=>effectiveness(a,species[v.id]))))
 }
})
test('Learned but unequipped, costly and status moves cannot pretend to be a counter',()=>{
 const m=createMon(25),v=createMon(16)
 m.moves=['Thunder Wave','Synthesis','Tackle','Growl']
 assert.equal(typeOptions(m,v)[0].mult,1)
 m.moves=['Thunder Wave','Synthesis','Thunderbolt','Thunder Shock']
 assert.equal(typeOptions({...m,energy:0,status:{}},v,true).length,0)
 assert.equal(typeOptions(m,v)[0].mult,2)
 assert.equal(typeOptions(m,createMon(27))[0].mult,0)
 const levitating={types:['Poison'],passive:'Levitate'}
 assert.equal(typeOptions({...m,moves:['Earthquake']},levitating)[0].mult,0)
})
test('Checking an opponent has no campaign side effects for any chapter or request',()=>{
 const c=fieldParty(43),start=structuredClone(c)
 const routes=[...storyline.map(q=>({main:q.n})),...requests.map(q=>({side:q.n}))]
 assert.equal(routes.length,122)
 for(const ctx of routes){
  const b=encounter(c,ctx)
  const foes=b.units.filter(v=>v.side&&v.index!=null)
  const {best}=battleHint(c,foes,b.fieldLimit)
  if(best){
   assert.ok(best.m.moves.includes(best.move.name))
   assert.ok(best.hit.every(v=>effectiveness(best.move,v)>1))
  }
  if(storyline[ctx.main]?.key==='gym0')assert.ok([1,7].includes(best.m.id))
  assert.deepEqual(c,start)
 }
})
test('A lead swap only accepts a permutation of the same active party',()=>{
 const c=fieldParty(43),base=structuredClone(c)
 c.box.push(createMon(21))
 assert.equal(swapLeads(c.order,-1,3),undefined)
 for(const order of [[0,0,1,2],[0,1,2,4],[1,2],[0,1,2,3,4],null]){
  assert.equal(setOrder(c,order),false)
  assert.deepEqual(c.order,base.order)
 }
 const next=swapLeads(c.order,0,2)
 assert.deepEqual(c.order,base.order)
 assert.ok(setOrder(c,next))
 next.reverse()
 assert.deepEqual(c.order,[base.order[2],base.order[1],base.order[0],base.order[3]])
})


test('Suggested starters follow equipped moves, staged changes, fit ranks and duplicate species',()=>{
 const c=fieldParty(45)
 c.box=[16,1,1,7,7].map(id=>createMon(id,20))
 c.order=[0,1,2,3,4]
 c.box[0].condition=0
 c.box[3].condition=0
 const other=[createMon(4,20)]
 const d={draft:new Map(),order:c.order.slice(),other,weather:'Clear',limit:2}
 const start=structuredClone(c)
 const tip=suggestedLead(c,d)
 assert.equal(tip.slot,4)
 assert.equal(tip.from,1)
 assert.equal(tip.replaced,c.box[1])
 assert.equal(tip.m,c.box[4])
 assert.equal(suggestedLead(c,{...d,draft:null}),undefined)
 assert.equal(suggestedLead(c,{...d,other:[{...other[0],wild:true}]}),undefined)
 assert.equal(suggestedLead(c,{...d,order:swapLeads(d.order,tip.from,tip.slot)}),undefined)
 d.draft.set(4,{...c.box[4],moves:['Tackle','Tail Whip','Protect','Bite']})
 assert.equal(suggestedLead(c,d),undefined)
 assert.deepEqual(c,start)
})

test('Fourfold retaliation from every opposing lead prevents promoting Golem. Its actual move preview is unchanged',()=>{
 const c=fieldParty(1,[76,80],40)
 const [rock,water]=c.order.map(i=>c.box[i])
 rock.moves=['Thunder Punch','Rock Smash','Mud Shot','Earthquake']
 water.moves=['Rest','Rock Smash','Mud Shot','Future Sight']
 const foes=[55,62,87,117,130,121].map(id=>createMon(id,40))
 for(const foe of foes)foe.moves=['Surf']
 for(const foe of foes){
  const {out,back}=compareTypes(rock,foe)
  assert.ok(out.mult>=2)
  assert.equal(back.mult,4)
 }
 assert.equal(battleHint(c,foes,3).best.m.id,80)
 water.condition=0
 assert.equal(battleHint(c,foes,3).best,undefined)
 foes[1].moves=['Bulk Up']
 assert.equal(battleHint(c,foes,3).best.m.id,76)
})

test('Misty • a safe counter to a lead outranks extra coverage if every lead can punish it',()=>{
 const c=fieldParty(293,[19,20,16,38,9],40)
 for(const i of c.order.slice(0,3))c.box[i].moves=['Tackle']
 const hot=c.box[c.order[3]],safe=c.box[c.order[4]]
 hot.moves=['Ember','Sunny Day','Teleport','Energy Ball']
 safe.moves=['Water Gun','Dark Pulse','Life Dew','Aura Sphere']
 const foes=[55,62,87,121,117,130].map(id=>createMon(id,40))
 foes.forEach(m=>m.moves=['Surf'])
 const d={draft:new Map(),order:c.order.slice(),other:foes,weather:'Rain',limit:3}
 assert.equal(battleHint(c,foes,3).best.m.id,9)
 assert.equal(suggestedLead(c,d).m.id,9)
 safe.condition=0
 // The attack is still worth inspecting, but sending a fragile reserve
 // to the front is not a defensible recommendation.
 assert.equal(battleHint(c,foes,3).best.m.id,38)
 assert.equal(suggestedLead(c,d),undefined)
 safe.condition=1
 d.draft.set(c.order[4],{...safe,moves:['Tackle','Water Gun','Hydro Pump','Surf']})
 assert.equal(suggestedLead(c,d),undefined)
})
