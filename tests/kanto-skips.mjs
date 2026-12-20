// Exercise the real opening, including optional catch-up visits. One bit
// per skipped lesson, from the duel to the relay. Follow Oak after skips.
import assert from 'node:assert/strict'
import {opening,follow} from './kanto-guide.mjs'
import {verify} from './kanto-path.mjs'
import {encounter,missedCatch,settle} from '../src/campaign.js'
import {contextOf} from '../src/story.js'

let runs=0,returned=0,relays=0,loans=0
for(const seed of [1,787,92353])for(let mask=0;mask<16;mask++)
 for(const starter of [1,4,7,25])for(const pick of [19,69])for(const difficulty of ['Relaxed','Standard','Expert']){
  const {c,stats}=opening(starter,seed,pick,difficulty,seed===1,mask)
  assert.equal(c.done.length,4)
  if(!(mask&8)){
   assert.equal(stats.results.relay,'win')
   assert.ok(stats.swaps)
   loans+=3-c.box.length
   relays++
  }
  const original=structuredClone(c)
  for(let q=missedCatch(c);q;q=missedCatch(c)){
   const ctx={...contextOf(q),routeCatch:q.key==='catch'?16:pick}
   const b=encounter(c,ctx,difficulty)
   for(let n=0;!b.end;n++){
    assert.ok(n<100,'Oak field trip stalled')
    if(seed===1)verify(c,b,ctx)
    follow(b)
   }
   assert.equal(b.end,'win')
   const r=settle(c,b,ctx)
   assert.equal(r.arrivals.length,1)
   assert.equal(c.box.at(-1).id,ctx.routeCatch)
   assert.ok(!c.skipped.includes(q.n))
   verify(c,b,ctx)
   returned++
  }
  for(const k of ['bag','coins','wins','done','day','hour','seed'])assert.deepEqual(c[k],original[k])
  assert.deepEqual(c.box.map(m=>m.id).sort(),[starter,16,pick].sort())
  assert.ok(c.box.every(m=>!m.nickname))
  assert.equal(c.place,'viridian')
  runs++
 }
assert.deepEqual([runs,returned,relays,loans],[1152,1152,576,576])
console.log({runs,returned,relays,loans})
