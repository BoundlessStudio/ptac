// Starting with the elementary three-partner team, compare following a
// suggested swap to leaving the party alone. Keep every failed hunt.
// Do not change the random streams or give the player extra balls or XP.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {diglettParty} from './hunt-lead.mjs'
import {verify,visit} from './kanto-path.mjs'
import {strictAction} from './battle-runner.mjs'
import {invariant} from './battle-invariants.mjs'
import {trade} from '../src/mart.js'
import {unit} from '../src/combat.js'
import {prepareExpedition,revealExpedition,expedition,encounter,canRun,leaveWild,settle,healAtCentre} from '../src/campaign.js'
import {suggestedLead,swapLeads} from '../src/matchups.js'
import {recallMove,applyLineup} from '../src/move-reminder.js'
import {catchTurn} from '../src/auto-catch.js'
import {plan} from '../src/ai.js'

const trials=160,report=[]
for(const autoCatch of ['Tracked & Shiny','All Wild']){
 const cohort=[]
 const signatures=[]
 for(const policy of ['Original','Always Bellsprout','Review']){
  const row={policy,autoCatch,offers:0,first:0,secured:0,losses:0,expeditions:0,turns:0}
  for(let i=0;i<trials;i++){
   const c=diglettParty((i+1)*757+13,false)
   c.box[0]=recallMove(c.box[0],1,'Mud Shot')
   if(policy==='Always Bellsprout')c.order=[0,2,1]
   for(let n=0;n<8;n++){
    visit(c,'vermilion')
    healAtCentre(c)
    for(const [k,max] of [['Great Ball',4],['Poké Ball',5]])while((c.bag[k]||0)<max&&trade(c,k,true,1)){}
    visit(c,'diglett')
    const q=prepareExpedition(c)
    assert.equal(q.trail,50)
    const view=encounter(c,{expedition:q},'Standard')
    const other=view.units.filter(u=>u.wild&&u.side)
    const draft={trail:q.trail,order:c.order.slice(),other,limit:view.fieldLimit,draft:new Map()}
    if(policy==='Review'){
     const tip=suggestedLead(c,draft)
     if(tip){
      draft.order=swapLeads(draft.order,tip.from,tip.slot)
      assert.ok(applyLineup(c,draft))
      row.offers++
     }
    }
    revealExpedition(c,q)
    const ctx={expedition:expedition(c)}
    const b=encounter(c,ctx,'Standard')
    const describe=foes=>foes.map(v=>[v.id,v.level,v.moves,v.luminous,v.iv,v.nature,v.i])
    const seen=describe(b.units.filter(u=>u.wild&&u.side))
    assert.deepEqual(seen,describe(other))
    if(!n){
     if(policy==='Original')signatures.push(seen)
     else assert.deepEqual(seen,signatures[i])
    }
    const app={b,c,ctx,settings:{autoCatch},autoThrows:new Map()}
    for(let j=0;!b.end&&j<500;j++){
     const shot=catchTurn(app)
     if((shot?.pause||b.captured.some(id=>unit(b,id).id===50))&&canRun(b,ctx)){
      assert.ok(leaveWild(c,b,ctx))
      break
     }
     if(shot?.catchUid)app.autoThrows.set(shot.catchUid,(app.autoThrows.get(shot.catchUid)||0)+1)
     strictAction(b,shot&&!shot.pause?shot:plan(b))
     b.events=[]
     row.turns++
    }
    invariant(b)
    assert.ok(b.end)
    row.expeditions++
    if(b.end==='loss')row.losses++
    settle(c,b,ctx)
    verify(c)
    if(c.box.some(m=>m.id===50)){
     row.secured++
     if(n===0)row.first++
     break
    }
   }
  }
  cohort.push(row)
  console.log(JSON.stringify(row))
 }
 assert.ok(cohort[2].offers>0)
 assert.ok(cohort[2].first>cohort[0].first)
 assert.ok(cohort[2].expeditions<cohort[0].expeditions)
 assert.equal(cohort[2].secured,trials)
 report.push(...cohort)
}
mkdirSync('.work/kanto',{recursive:true})
writeFileSync('.work/kanto/hunt-pairs.json',JSON.stringify({trials,report},null,1))
