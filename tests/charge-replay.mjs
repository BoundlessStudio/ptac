// Validate every suggested counter through real battle actions. One
// opposing turn in the window, everyone else after the impact. No UI.
import assert from 'node:assert/strict'
import {ids,createMon} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {actions,active,act,move} from '../src/combat.js'
import {possibleBreaks} from '../src/orders.js'
import {repliesSetup} from './charge-fixture.mjs'
const totals={cases:0,suggestions:0,walks:0,stayed:0,cause:{},elapsed:[]}
const conditions=['Clear','Sun','Rain','Thunder','Snow','Sandstorm']
for(const id of ids)for(const [index,weather] of conditions.entries()){
 const {b,u,v}=repliesSetup(id,'Magnetic Tug',1+(id*67+index*53)%151)
 const foe=createMon(id,20,id*17)
 v.moves=foe.moves.slice()
 const m=moves['Sky Attack']
 u.moves[0]=m.name
 b.weather=weather
 v.i=index%2===1?53:50
 if(index===2)for(const n of [48,49,50])b.tiles[n].kind='water'
 if(index===4)b.tiles[47].prop='rock'
 if(index%3===0)u.hp=5
 // A fresh Ditto has no second or fourth slot. It cannot interrupt a
 // charge until it has taken a form with an actual counter.
 if(id!==132&&index===1)v.moves[3]='Magnetic Tug'
 if(id!==132&&index===5)v.moves[1]='Flame Burst'
 const target=50
 const start=performance.now(),prior=JSON.stringify(b)
 const options=possibleBreaks(b,u.uid,m,target)
 totals.elapsed.push(performance.now()-start)
 totals.cases++
 assert.equal(JSON.stringify(b),prior)
 assert.ok(act(b,m,target))
 assert.equal(active(b),v)
 assert.ok(options.length<=1)
 if(id===132)assert.deepEqual(options,[])
 const q=options[0]
 if(!q)continue
 const context=JSON.stringify({id,weather,q})
 assert.equal(q.uid,v.uid,context)
 assert.equal(q.tick,b.time,context)
 assert.ok(q.tick<m.delay,context)
 assert.ok(b.casts.some(c=>c.uid===u.uid),context)
 if(q.step){assert.ok(move(b,q.from),context);totals.walks++}
 else totals.stayed++
 const action=actions(v,b).find(a=>a.name===q.move)
 assert.ok(action&&!action.delay,context)
 assert.ok(act(b,action,q.aim),context)
 assert.ok(!b.casts.some(c=>c.uid===u.uid),context)
 assert.ok(b.log.some(s=>s.includes(u.name+' lost its charge.')),context)
 totals.suggestions++
 totals.cause[q.cause]=(totals.cause[q.cause]||0)+1
}
const times=totals.elapsed.sort((a,b)=>a-b)
delete totals.elapsed
assert.equal(totals.cases,906)
assert.ok(totals.walks>=100&&totals.stayed>=50)
console.log(JSON.stringify({...totals,median:times[452],p95:times[860],worst:times.at(-1)}))
