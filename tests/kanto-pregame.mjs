import assert from 'node:assert/strict'
import {contract,encounter} from '../src/campaign.js'
import {teamTips,gymPlan,gymLesson,initialSlot,recallMove,applyLineup} from '../src/move-reminder.js'
import {suggestedLead,swapLeads} from '../src/matchups.js'

// Use the normal Type matchups panel. Apply at most one remembered move
// per partner, then the suggested swap. It spends no money or items.
export function prepare(c,ctx,difficulty,report){
 const b=encounter(c,ctx,difficulty)
 const other=b.units.filter(v=>v.side)
 const d={order:c.order.slice(),draft:new Map(),other,weather:b.weather,limit:b.fieldLimit,gymId:gymLesson(contract(c,ctx))}
 for(let n=0;n<c.order.length;n++){
  const options={box:c.box,order:c.order.filter(i=>!d.draft.has(i))}
  const tip=gymPlan(c,d)||teamTips(options,other,b.weather)[0]
  if(!tip)break
  const {index,move}=tip,m=c.box[index]
  const next=recallMove(m,initialSlot(m,move,other),move.name)
  assert.ok(next&&!d.draft.has(index))
  d.draft.set(index,next)
  report.lessons++
 }
 const swap=suggestedLead(c,d)
 if(swap){
  d.order=swapLeads(d.order,swap.from,swap.slot)
  report.swaps++
 }
 const coins=c.coins
 assert.ok(applyLineup(c,d))
 assert.equal(c.coins,coins)
}
