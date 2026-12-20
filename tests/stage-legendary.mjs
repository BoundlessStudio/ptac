// Paired rematches at real legendary checkpoints. Earlier encounters are
// settled by the setup fixture only. Play every measured battle turn by turn.
// The three arms differ only in whether the lead replaces its fourth move.
// This checks playable options and turn flow, without asserting an AI win rate.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {postgame,withParty} from './kanto-fixtures.mjs'
import {helper,clear,visit,clearBattle,save,verify} from './kanto-path.mjs'
import {invariant} from './battle-invariants.mjs'
import {strictAction} from './battle-runner.mjs'
import {guardians,sanctuaries} from '../src/collection.js'
import {difficulties} from '../src/challenges.js'
import {contextOf} from '../src/story.js'
import {getLearn} from '../src/roster.js'
import {recallMove} from '../src/move-reminder.js'
import {party,need,contract,encounter} from '../src/campaign.js'
import {active} from '../src/combat.js'
import {plan} from '../src/ai.js'
import {restoreSave} from '../src/saves.js'

const rows=[],options=[null,'Haze','Clear Smog']
const snapshot=x=>JSON.parse(JSON.stringify(x))

function battle(c,ctx,difficulty,reset,id){
 const u=party(c)[0]
 assert.ok(getLearn(u).includes('Haze')&&getLearn(u).includes('Clear Smog'))
 if(reset)u.moves=recallMove(u,3,reset).moves
 assert.equal(u.moves.length,4)
 assert.equal(u.moves.includes(reset),!!reset)
 let b=encounter(c,ctx,difficulty)
 assert.ok(b)
 verify(c,b,ctx)
 let boss=b.units.find(v=>v.boss)
 assert.equal(boss.id,id)
 assert.equal(boss.phase,1)
 const start=snapshot(c)
 const row={key:contract(c,ctx).key,lead:u.id,difficulty,reset:reset||'Original',seed:b.seed,casts:0,
  checks:0,shutDown:0,moves:0,phases:0,win:0,heals:0,switches:0}
 while(!b.end){
  const actor=active(b)
  const cmd=plan(b),before=boss.phase
  const cast=!actor.side&&['smog','haze'].includes(cmd.m?.effect)
  if(cast){
   assert.equal(cmd.m.name,reset)
   assert.equal(actor.id,u.id)
   const saved=restoreSave(snapshot(save(c,b,ctx)))
   assert.ok(saved)
   assert.deepEqual(plan(saved.b),cmd)
   row.casts++
  }
  if(cmd.switch)row.switches++
  if(cmd.m?.p<0)row.heals++
  const boosted=Object.values(boss.stages||{}).some(n=>n>0)
  b.events=[]
  strictAction(b,cmd)
  assert.ok(++row.moves<500)
  invariant(b)
  assert.ok(boss.phase>=before&&boss.phase<=3)
  if(boss.phase>before){
   row.phases+=boss.phase-before
   // A damage hit can trigger the next phase and then remove the boost.
   // The changed terrain and the phase itself must survive a save.
   if(!b.end){
    const saved=restoreSave(snapshot(save(c,b,ctx)))
    assert.ok(saved)
    assert.deepEqual(snapshot(saved.b),snapshot(b))
    const beforeLoad=boss.phase
    b=saved.b
    boss=b.units.find(v=>v.boss)
    assert.equal(boss.phase,beforeLoad)
    row.checks++
   }
  }
  if(cast&&cmd.m.name==='Haze'&&boosted&&!b.end&&boss.phase===before)assert.ok(!boss.stages)
  if(cast&&boosted&&!b.end&&boss.hp&&!boss.stages)row.shutDown++
 }
 assert.ok(b.round<=48&&['win','loss'].includes(b.end))
 assert.ok(b.units.every(v=>!v.stages))
 assert.deepEqual(snapshot(c),start)
 row.win=Number(b.end==='win')
 if(row.win)assert.equal(row.phases,2)
 return row
}

for(const [lead,seed] of [[55,43],[94,337],[110,19]]){
 const c=withParty(postgame(seed),[lead,26,143,6,31,65],55)
 const setup={check:false}
 for(const key of ['warden','notebook','casefile','pallet0','pallet1','pallet2','research','trace'])clear(c,key,setup)
 for(const id of [95,18])helper(c,id,35)
 for(const id of guardians)for(const q of sanctuaries(id)){
  visit(c,q.place)
  const ctx=contextOf(q)
  assert.equal(need(c,contract(c,ctx)),'')
  for(const difficulty of difficulties){
   const same=options.map(move=>battle(structuredClone(c),ctx,difficulty,move,id))
   assert.equal(new Set(same.map(r=>r.seed)).size,1)
   rows.push(...same)
  }
  clearBattle(c,ctx,setup)
 }
}
assert.equal(rows.length,270)
const report={}
for(const move of ['Original','Haze','Clear Smog']){
 const games=rows.filter(r=>r.reset===move)
 const total=k=>games.reduce((s,r)=>s+r[k],0)
 assert.equal(games.length,90)
 if(move==='Original')assert.equal(total('casts'),0)
 else{
  for(const difficulty of difficulties){
   const sample=games.filter(r=>r.difficulty===difficulty)
   assert.ok(sample.some(r=>r.casts>0),move+' never used on '+difficulty)
  }
  assert.ok(total('shutDown')>0,move+' never cleared a boss boost')
 }
 assert.equal(new Set(games.map(r=>r.key)).size,10)
 assert.ok(games.every(r=>r.phases===2&&r.checks===2),'missed a transition in this fixed sample')
 report[move]={battles:games.length,wins:total('win'),turns:total('moves'),casts:total('casts'),
  cleared:total('shutDown'),phases:total('phases'),reloaded:total('checks')+total('casts')}
}
console.table(report)
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({rows,report},null,1)+'\n')
