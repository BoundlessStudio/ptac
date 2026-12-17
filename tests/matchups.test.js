import test from 'node:test'
import assert from 'node:assert/strict'
import {createMon,ids,species} from '../src/roster.js'
import {effectiveness,actions} from '../src/combat.js'
import {newCampaign,encounter} from '../src/campaign.js'
import {battleHint,compareTypes,typeOptions,setOrder,swapLeads} from '../src/matchups.js'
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
 const c=newCampaign(),start=structuredClone(c)
 const routes=[...storyline.map(q=>({main:q.n})),...requests.map(q=>({side:q.n}))]
 assert.equal(routes.length,88)
 for(const ctx of routes){
  const b=encounter(c,ctx)
  const foes=b.units.filter(v=>v.side&&v.index!=null)
  const {best}=battleHint(c,foes,b.fieldLimit)
  if(best){
   assert.ok(best.m.moves.includes(best.move.name))
   assert.ok(best.hit.every(v=>effectiveness(best.move,v)>1))
  }
  if(ctx.main===19)assert.equal(best.m.id,7)
  assert.deepEqual(c,start)
 }
})
test('A lead swap only accepts a permutation of the same active party',()=>{
 const c=newCampaign(),base=structuredClone(c)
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
 assert.deepEqual(c.order,[2,1,0,3])
})

