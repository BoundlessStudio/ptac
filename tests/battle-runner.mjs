// Run the real trainer planner on both sides. Reject an illegal action
// immediately, even if auto() would fall back to a legal Wait or Guard.
// At checkpoints, make the same decision on an independent restored field.
import assert from 'node:assert/strict'
import {invariant} from './battle-invariants.mjs'
import {active,actions,act,move,wait,switchPokemon,withReplacementChoice,replacements,sendReplacement} from '../src/combat.js'
import {rememberWild} from '../src/kanto/wild-tactics.js'
import {plan,auto,shouldGuard} from '../src/ai.js'
import {validSave,restoreSave} from '../src/saves.js'

export function strictAction(b,a){
 const u=active(b)
 if(a.switch){assert.ok(switchPokemon(b,a.switch),'illegal recall');return}
 rememberWild(b,u,a)
 if(a.i!==u.i)assert.ok(move(b,a.i),'illegal movement')
 if(b.end||b.replacement||active(b)!==u||!u.hp)return
 if(a.m){
  assert.ok(a.m.item||actions(u,b).some(m=>m.name===a.m.name),'move outside four slots')
  assert.ok(act(b,a.m,a.target,a.passenger),'rejected '+a.m.name+' from '+u.i+' to '+a.target)
 }else assert.ok(wait(b,shouldGuard(b,u),a.dir,a),'illegal end turn')
}

export function battleRun({full=false,trace=false,inspect}={}){
 const used=new Set(),history=[]
 const report={battles:0,wins:0,losses:0,turns:0,throws:0,switches:0,prompts:0,charges:0,recharges:0,reloaded:0,late:0}
 const clean=value=>JSON.parse(JSON.stringify(value))
 function reload(d){
  const saved=clean(d)
  assert.ok(validSave(saved),'invalid save')
  const loaded=restoreSave(saved)
  assert.ok(loaded,'failed to load')
  assert.deepEqual(loaded.b,clean(d.b),'reload changed the battle')
  report.reloaded++
  return loaded
 }
 function play(d,policy){
  const {b}=d
  if(trace){
   console.log(b.label,b.objective,b.weather,'goal',b.goal,b.tiles.map(t=>t.i%b.w===0?'\n'+(t.i+'').padStart(2,' ')+': ':'').map((s,i)=>s+(b.tiles[i].kind==='void'?'.':b.tiles[i].prop?'#':b.tiles[i].h)).join(''))
   for(const v of b.units)console.log(v.uid,v.name,v.hp,v.held,v.types,v.moves.join('/'))
  }
  history.length=0
  const ask=policy==='auto'?fn=>fn():fn=>withReplacementChoice(b,fn)
  const checked=new Set()
  let n=0
  invariant(b)
  assert.ok(validSave(d),'invalid opening')
  while(!b.end){
   assert.ok(n++<1000,'action budget exceeded')
   const u=active(b),tick=b.time
   const recovering=!checked.has('recharge')&&b.units.some(v=>v.status.recharge)
   const check=n===1||!full&&n%17===0||!checked.has('charge')&&b.casts.length>0||recovering
   if(recovering)checked.add('recharge')
   if(b.casts.length)checked.add('charge')
   const before=check?JSON.stringify(b):null
   inspect?.(d)
   const a=plan(b)
   if(trace)console.log(b.round,b.time,u.uid,u.name,u.hp,u.energy,u.i,'>',a.i,a.switch||a.m?.name||'wait',a.target??'','progress',b.progress,Object.keys(u.status).join('/'))
   if(check)assert.equal(JSON.stringify(b),before,'planner changed the field')
   history.push([b.round,tick,u.uid,u.i,a.i,a.m?.name||a.switch||'wait',a.target])
   if(history.length>8)history.shift()
   if(a.m)used.add(a.m.name)
   if(a.m?.target==='wild')report.throws++
   if(a.m?.delay)report.charges++
   if(a.m?.recharge)report.recharges++
   if(a.switch)report.switches++
   let cpu
   if(check){
    cpu=reload(d).b
    const replay=plan(cpu)
    assert.deepEqual(clean(replay),clean(a),'replay decision')
    const execute=()=>auto(cpu,replay)
    if(policy==='auto')execute();else withReplacementChoice(cpu,execute)
   }
   ask(()=>strictAction(b,a))
   if(cpu)assert.deepEqual(clean(b),clean(cpu),'Auto vs replay')
   assert.ok(b.time>=tick)
   let sends=0
   while(b.replacement){
    assert.ok(policy!=='auto'&&++sends<=6,'unexpected replacement loop')
    const choices=replacements(b)
    assert.ok(choices.length>1)
    const saved=reload(d)
    assert.deepEqual(choices,replacements(saved.b))
    const selected=policy==='quickest'?choices.toSorted((v,w)=>v.ticks-w.ticks)[0]:choices.at(policy==='last'?-1:0)
    assert.ok(sendReplacement(b,selected.uid))
    assert.ok(sendReplacement(saved.b,selected.uid))
    assert.deepEqual(clean(b),clean(saved.b),'replacement replay changed result')
    report.prompts++
   }
   b.events=[]
   invariant(b)
   if(!full||n%9===0)assert.ok(validSave(d),'invalid turn save')
  }
  assert.ok(['win','loss'].includes(b.end)&&b.reason)
  assert.ok(validSave(d),'invalid final save')
  if(b.round>=48){
   report.late++
   assert.fail('time limit '+b.label+' · '+b.reason+' · '+b.units.filter(v=>v.hp).map(v=>v.name+' '+v.i+' '+v.hp+'HP '+v.energy+'EP').join(', '))
  }
  report.turns+=n;report.battles++
  if(b.end==='win')report.wins++;else report.losses++
 }
 return {play,report,used,history}
}
