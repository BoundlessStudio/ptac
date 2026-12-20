import test from 'node:test'
import assert from 'node:assert/strict'
import {diglettParty} from './hunt-lead.mjs'
import {health,createMon} from '../src/roster.js'
import {leadWarning} from '../src/matchup-ui.js'
import {huntLead,suggestedLead,swapLeads} from '../src/matchups.js'
import {prepareExpedition,encounter} from '../src/campaign.js'
import {save} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'

function preview(c){
 const ctx={expedition:prepareExpedition(c)}
 const b=encounter(c,ctx,'Standard')
 const other=b.units.filter(v=>v.side&&v.wild)
 return {ctx,b,trail:ctx.expedition.trail,order:c.order.slice(),other,limit:b.fieldLimit,draft:new Map()}
}
test('A tracked expedition can offer a healthier pair without revealing hidden traits, spending a ball or locking the group',()=>{
 const c=diglettParty(),before=structuredClone(c),d=preview(c)
 const tip=suggestedLead(c,d)
 assert.deepEqual([tip.slot,tip.from,tip.m.id,tip.replaced.id],[2,1,69,16])
 assert.equal(tip.hp,health(c.box[2]))
 assert.equal(tip.was,health(c.box[1]))
 const text=leadWarning(c,d.ctx,'Standard')
 assert.match(text,/Review leads for this hunt/)
 assert.ok(text.includes('Bellsprout has '+tip.hp+' HP. Pidgey has '+tip.was))
 assert.doesNotMatch(text,/Shiny|super effective|IVs|Nature|rare/i)
 const swapped=swapLeads(d.order,tip.from,tip.slot)
 assert.deepEqual(swapped,[0,2,1])
 assert.equal(suggestedLead(c,{...d,order:swapped}),undefined)
 assert.deepEqual(c,before)
 assert.equal(c.hunt.revealed,undefined)
 const copy=restoreSave(save({...c,order:swapped})).c
 const again=preview(copy)
 assert.deepEqual(again.ctx,d.ctx)
 const opponents=field=>field.other.map(v=>[v.id,v.moves,v.iv,v.nature,v.luminous,v.level])
 assert.deepEqual(opponents(again),opponents(d))
 assert.equal(leadWarning(copy,d.ctx,'Standard'),'')
})
test('No generic attack suggestion for tracked Pokémon. Protect the only False Swipe and respect the actual group, health and draft.',()=>{
 const c=diglettParty(),d=preview(c)
 for(const change of [{trail:undefined},{limit:3},{other:[]},{other:d.other.map(v=>({...v,wild:false}))}])
  assert.equal(huntLead(c,{...d,...change}),undefined)
 for(const change of [{condition:0},{condition:.6},{fieldAilments:{burn:1}},{level:4}]){
  d.draft.set(2,{...c.box[2],...change})
  assert.equal(huntLead(c,d),undefined)
 }
 d.draft.set(2,{...createMon(130,20)})
 const foe={...createMon(25,4),wild:true,moves:['Thunder Shock']}
 assert.equal(huntLead(c,{...d,other:[foe]}),undefined)
 d.draft.clear()
 d.draft.set(1,{...c.box[1],moves:['False Swipe']})
 assert.equal(huntLead(c,d),undefined)
 d.draft.delete(1)
 const warning=leadWarning(diglettParty(770),preview(diglettParty(770)).ctx,'Standard')
 assert.equal(warning,'')
})
test('Every partner suggestion is a two-slot exchange. No preview changes discovery, time, stock or an encounter roll',()=>{
 let seen=0,absent=0,danger=0
 for(let i=1;i<=100;i++){
  const c=diglettParty(i*757+13),before=structuredClone(c),d=preview(c)
  const tip=huntLead(c,d),warning=leadWarning(c,d.ctx,'Expert')
  assert.deepEqual(c,before)
  assert.equal(Boolean(warning),Boolean(tip))
  if(!tip)continue
  const matched=d.other.some(v=>v.id===d.trail)
  if(!matched)absent++
  if(tip.danger){
   assert.ok(d.other[tip.index].moves.includes(tip.danger.move.name))
   assert.ok(warning.includes('Watch for'))
   danger++
  }
  seen++
  assert.ok(tip.hp>tip.was&&tip.m.level>tip.replaced.level)
  const order=swapLeads(c.order,tip.slot,tip.from)
  assert.equal(order.filter((v,i)=>v!==c.order[i]).length,2)
 }
 assert.ok(seen&&absent)
 // A dangerous reserve can only be suggested if the opening partner
 // already faces at least the same number of super effective threats.
 const c=diglettParty(),d=preview(c)
 d.other=[{...createMon(144,9),wild:true,moves:['Ice Beam']}]
 const alert=huntLead(c,d)
 assert.equal(alert.danger.move.name,'Ice Beam')
 assert.equal(alert.danger.mult,2)
 assert.equal(alert.index,0)
 assert.ok(danger<=seen)
})
