import {fieldParty} from './kanto-fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {createMon,ids,species} from '../src/roster.js'
import {effectiveness,actions,forecast} from '../src/combat.js'
import {newCampaign,encounter} from '../src/campaign.js'
import {suggestedLead,battleHint,compareTypes,typeOptions,setOrder,swapLeads} from '../src/matchups.js'
import {storyline,requests,catalogByKey,contextOf} from '../src/story.js'
import {matchupAction,switchTypes} from '../src/matchup-ui.js'

test('Cinnabar keeps Ember at 1× by type and explains Thick Fat in the table, tooltip and spoken row',()=>{
 const c=fieldParty(483,[143,86,87,149,122,124],33),preview=contextOf(catalogByKey.coach6)
 const tank=c.box[c.order[0]]
 tank.nickname='Tank'
 const before=structuredClone(c),b=encounter(c,preview),fox=b.units.find(v=>v.side),defender=b.units[0]
 const {back}=compareTypes(tank,fox)
 assert.equal(back.move.name,'Ember')
 assert.equal(back.mult,1)
 const notes=[]
 const hit=forecast(b,fox,back.move,defender,undefined,null,notes)
 assert.equal(hit.mult,1)
 assert.ok(notes.includes('Thick Fat −50%'))
 const app={c,home:true,page:'brief',preview,settings:{difficulty:1},modal:{querySelector(){return {}}},
  dialog(page,title,body){this.page=page;this.body=body}}
 assert.ok(matchupAction(app,'matchups'))
 assert.match(app.body,/aria-label="Lead 1 · Tank · [^"]*Facing Ember 1× by type · Thick Fat halves damage"/)
 assert.match(app.body,/title="Ember · Fire · Special · Neutral type matchup · Thick Fat halves damage"/)
 assert.match(app.body,/Ember<\/span><strong>1×<\/strong><\/span><small class="match-defense">Thick Fat halves damage/)
 assert.doesNotMatch(app.body,/Normal damage|Facing Quick Attack 1× by type · Thick Fat/)
 assert.deepEqual(c,before)
})

test('ability notes follow the chosen hit and current HP, and skip fixed damage',()=>{
 const c=fieldParty(483,[143,86,87,149,122,124],33)
 const b=encounter(c,contextOf(catalogByKey.coach6)),fox=b.units.find(v=>v.side)
 const against=(id,move)=>switchTypes([{...fox,moves:[move]}],b.units.find(v=>v.id===id))
 assert.match(against(87,'Ice Beam'),/Resisted · Thick Fat halves damage/)
 assert.doesNotMatch(against(143,'Quick Attack'),/Thick Fat/)
 assert.match(against(124,'Ember'),/Super effective · Dry Skin adds 25% damage/)
 assert.match(against(122,'Shadow Ball'),/Super effective · Filter cuts damage by 25%/)
 assert.doesNotMatch(against(149,'Seismic Toss'),/Multiscale/)
 assert.match(against(149,'Thunderbolt'),/Multiscale halves damage at full HP/)
 b.units.find(v=>v.id===149).hp--
 assert.doesNotMatch(against(149,'Thunderbolt'),/Multiscale/)
})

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
 assert.equal(suggestedLead(c,{...d,limit:1}).from,1)
 d.draft.set(4,{...c.box[4],moves:['Tackle','Tail Whip','Protect','Bite']})
 assert.equal(suggestedLead(c,d),undefined)
 assert.deepEqual(c,start)
})

test('The Collector keeps Pikachu’s 4× and the backup Steel Wing when Weepinbell starts',()=>{
 const mon=(id,...moves)=>({...createMon(id,22),moves})
 const c={box:[mon(17,'Steel Wing'),mon(70,'Vine Whip'),mon(25,'Trailblaze'),mon(38,'Snarl')],order:[2,0,3,1]}
 const other=[mon(95,'Rock Throw'),mon(112,'Earthquake','Rock Throw'),mon(53,'Bite'),{...mon(115,'Fire Punch'),reserve:true}]
 const d={order:c.order.slice(),other,draft:new Map(),limit:3,weather:'Sun'}
 const before=structuredClone({c,d})
 for(const focus of other.keys()){
  const tip=suggestedLead(c,{...d,focus})
  assert.equal(tip.replaced,c.box[3])
  assert.equal(tip.m,c.box[1])
  const order=swapLeads(d.order,tip.from,tip.slot)
  assert.deepEqual(order,[2,0,1,3])
  assert.equal(suggestedLead(c,{...d,order}),undefined)
 }
 assert.deepEqual({c,d},before)
})

test('a unique answer to the third active foe survives a swap until its move is changed or that foe is in reserve',()=>{
 const mon=(id,move)=>({...createMon(id,22),moves:[move]})
 const c={box:[mon(25,'Thunderbolt'),mon(17,'Steel Wing'),mon(38,'Snarl'),mon(70,'Vine Whip')],order:[0,1,2,3]}
 const other=[95,112,16].map(id=>mon(id,'Tackle'))
 const d={order:[1,2,0,3],other,draft:new Map(),limit:3,weather:'Clear'}
 assert.equal(suggestedLead(c,d).from,1)
 d.draft.set(0,mon(25,'Quick Attack'))
 assert.equal(suggestedLead(c,d).from,2)
 d.draft.clear()
 other[2].reserve=true
 other.push(mon(53,'Tackle'))
 assert.equal(suggestedLead(c,d).from,2)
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
