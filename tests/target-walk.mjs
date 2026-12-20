import assert from 'node:assert/strict'
import {battle,move,active,unit,validTarget,affected} from '../src/combat.js'
import {compareOpponent} from '../src/opponent.js'
import {planPositions,comparePositions} from '../src/positions.js'
import {preview} from '../src/planning.js'
import {ids} from '../src/roster.js'
import {skies} from '../src/rules.js'
import {battlefields} from '../src/boards.js'
const totals={boards:battlefields.length,choices:0,walk:0,direct:0,throws:0,blocked:0,support:0}
const boards=new Set()
for(const {id:map} of battlefields)for(let pass=0;pass<8;pass++){
 const i=map<40?pass*40+map:320+8*(map-40)+pass
 const id=pass===7?6:ids[i%ids.length],foe=ids[(i*37+13)%ids.length]
 const b=battle({map,team:[id,7],enemy:[foe,4],level:19,fieldLimit:2,weather:skies[(i+pass)%6],wild:true,seed:i*31+1})
 const [a,g,v,w]=b.units
 b.cur=a.uid;b.time=0;a.at=0;a.turns=1;a.energy=a.cap
 g.at=69;v.at=72;w.at=85
 b.events=[]
 const initial=JSON.stringify(b)
 const sheet=compareOpponent(b,v)
 assert.equal(JSON.stringify(b),initial)
 for(const row of [...sheet.rows,sheet.ball]){
  totals.choices++
  if(!row.walk){
   if(row.support)totals.support++
   else if(row.blocked)totals.blocked++
   else totals.direct++
   continue
  }
  const label=b.name+' '+a.name+' → '+v.name+' '+row.m.name
  const plan=planPositions(b,row.m)
  const set=comparePositions(plan,v.uid)
  const best=set?.featured[0]
  assert.ok(best,label)
  assert.notEqual(best.i,a.i,label)
  const f=structuredClone(b),actor=active(f),foe=unit(f,v.uid)
  assert.ok(move(f,best.i),label)
  assert.ok(actor.hp&&active(f)===actor&&!f.end,label)
  const aim=f.tiles[best.aim]
  assert.ok(validTarget(f,actor,row.m,aim),label)
  assert.ok(affected(f,actor,row.m,aim).includes(foe),label)
  const p=preview(f,actor,row.m,aim)
  assert.deepEqual(p,best.impact,label)
  assert.ok(p.rows.some(hit=>hit.uid===foe.uid),label)
  assert.equal(JSON.stringify(b),initial)
  totals.walk++;boards.add(map)
  if(row.m.item)totals.throws++
 }
}
assert.ok(totals.walk>100)
assert.ok(totals.throws>15)
assert.equal(boards.size,battlefields.length)
console.log({...totals,boardsWithApproaches:boards.size,missing:battlefields.map(m=>m.id).filter(k=>!boards.has(k))})

