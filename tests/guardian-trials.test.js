import {test} from 'node:test'
import assert from 'node:assert/strict'
import {guardians,guardianProgress,sanctuaries,completeDex} from '../src/collection.js'
import {newCampaign,contract,encounter,settle,register,need,chapterFor} from '../src/campaign.js'
import {createMon,ids,species} from '../src/roster.js'
import {storyline,requests,bosses} from '../src/story.js'
import {act,unit,where} from '../src/combat.js'
import {moves} from '../src/rules.js'
import {preview} from '../src/planning.js'
import {validSave,restoreSave} from '../src/saves.js'
import {field} from './combat-fixture.mjs'

const ctxFor=q=>storyline.includes(q)?{main:q.n}:{side:q.n}
const copy=value=>JSON.parse(JSON.stringify(value))
function endgame(seed=483){
 const c=newCampaign(seed)
 c.done=storyline.slice(0,-1).map(q=>q.n)
 c.badges=[0,1,2,3,4,5,6,7]
 c.visits=c.badges.slice()
 c.box.push(createMon(95,35),createMon(18,35))
 c.order.push(4,5)
 for(const m of c.box){m.level=35;register(c,m.id)}
 return c
}
function resolve(c,q,result='win'){
 c.region=q.region
 const ctx=ctxFor(q)
 assert.equal(need(c,q),'')
 const b=encounter(c,ctx)
 const state={version:2,c,ctx,b,home:false}
 assert.ok(validSave(state))
 assert.equal(unit(b,b.mark).id,q.enemy[0])
 assert.equal(unit(b,b.mark).luminous,false)
 b.end=result
 const r=settle(c,b,ctx)
 assert.ok(validSave(state))
 const prior=copy(c)
 assert.equal(settle(c,b,ctx),r)
 assert.deepEqual(copy(c),prior)
 const saved=restoreSave(copy(state))
 assert.ok(saved)
 settle(saved.c,saved.b,saved.ctx)
 assert.deepEqual(copy(saved.c),prior)
 return {r,b,saved}
}
for(const id of guardians)for(const reverse of [false,true]){
 const pair=sanctuaries(id),[first,last]=reverse?pair.reverse():pair
 const title=species[id].name+' · '+first.title+' then '+last.title
 test('Two distinct victories in either order · '+title,()=>{
  const c=endgame()
  const before=guardianProgress(c,id),owned=c.box.length
  assert.equal(before.wins,0)
  const n=c.bag[before.gift]||0
  const loss=resolve(c,first,'loss')
  assert.equal(guardianProgress(c,id).wins,0)
  assert.ok(!c.caught.includes(id)&&!loss.r.guardian)
  assert.equal(c.bag[before.gift]||0,n)
  const a=resolve(c,first)
  assert.equal(a.b.firstEdict,undefined)
  assert.equal(a.r.respect,species[id].name)
  assert.equal(a.r.guardian,undefined)
  assert.ok(a.r.extras.includes(before.gift)&&a.r.text.includes(last.title))
  assert.equal(c.bag[before.gift],n+1)
  assert.ok(c.seen.includes(id)&&!c.caught.includes(id))
  assert.equal(c.box.length,owned)
  assert.equal(guardianProgress(c,id).wins,1)
  assert.equal(a.r.arrivals.length,0)
  const afterFirst=copy(c)
  // A duplicate settlement or replay of the same site cannot buy trust.
  const duplicate=resolve(c,first)
  assert.equal(duplicate.r.coins,0)
  assert.deepEqual(copy(c),afterFirst)
  const mid=a.saved.c
  const next=contract(mid,ctxFor(last))
  if(storyline.includes(last))assert.equal(chapterFor(mid).level,next.level)
  assert.equal(next.trial.previous,first.edict)
  assert.ok(next.level>Math.max(first.level,last.level))
  assert.equal(resolve(mid,last,'loss').r.arrivals.length,0)
  assert.equal(guardianProgress(mid,id).wins,1)
  const z=resolve(mid,last)
  assert.equal(z.b.firstEdict,first.edict)
  assert.equal(z.b.edict,last.edict)
  assert.equal(guardianProgress(mid,id).wins,2)
  assert.ok(mid.seen.includes(id)&&mid.caught.includes(id))
  assert.equal(z.r.guardian,species[id].name)
  assert.equal(mid.box.length,owned+1)
  assert.equal(mid.order.length,6)
  assert.deepEqual(z.r.arrivals,[{index:owned,first:true}])
  const m=mid.box.at(-1)
  assert.equal(m.id,id)
  assert.equal(m.level,next.level)
  assert.deepEqual(m.met,{guardian:true,map:last.map,day:afterFirst.day,level:next.level,ball:''})
  assert.equal(m.nature,unit(z.b,z.b.mark).nature)
  assert.deepEqual(m.iv,unit(z.b,z.b.mark).iv)
  const final=copy(mid)
  resolve(mid,last)
  assert.deepEqual(copy(mid),final)
  assert.equal(mid.box.filter(m=>m.id===id).length,1)
 })
 test('Existing shiny guardian stays recruited · '+title,()=>{
  const c=endgame()
  if(storyline.includes(first)){c.done.push(31);c.ending='Commons'}
  else c.side.push(first.n)
  const partner={...createMon(id,first.level,77,true),nickname:'Aurora',met:{guardian:true,map:first.map,day:1,level:first.level,ball:''}}
  c.box.push(partner);register(c,id)
  const old=restoreSave(copy({version:2,home:true,c})).c
  assert.ok(guardianProgress(old,id).joined)
  assert.equal(guardianProgress(old,id).wins,1)
  const {r,saved}=resolve(old,last)
  assert.equal(r.guardian,undefined)
  assert.equal(r.respect,undefined)
  assert.equal(r.arrivals.length,0)
  assert.deepEqual(saved.c.box.filter(m=>m.id===id),[partner])
  assert.equal(guardianProgress(saved.c,id).wins,2)
 })
 test('Trial uses the previous arena at ⅔ HP and the local finale at ⅓ HP · '+title,()=>{
  for(const phase of [1,2]){
   const {b,u,v,observer}=field({enemy:[id],objective:'boss',edict:last.edict,fieldLimit:3})
   b.firstEdict=first.edict
   v.phase=phase
   v.hp=Math.floor(v.max*(phase===1?.66:.33))+1
   u.moves[0]='Tackle'
   observer.at=1
   const target=where(b,v)
   const before=copy(b),p=preview(b,u,moves.Tackle,target)
   assert.deepEqual(copy(b),before)
   assert.ok(act(b,moves.Tackle,target.i))
   const rule=bosses[phase===1?first.edict:last.edict]
   assert.ok(b.events.some(e=>e.phase===phase+1&&e.name===rule[1]))
   assert.equal(v.phase,phase+1)
   assert.equal(p.rows.find(r=>r.uid===v.uid).phase,v.phase)
   assert.equal(p.weather??before.weather,b.weather)
   assert.equal(p.arrivals[0]?.id,rule[4])
   assert.equal(b.units.at(-1).id,rule[4])
  }
 })
}

test('A guardian can finish the Pokédex, with only the second victory awarding the last entry',()=>{
 const c=endgame(350),id=151
 c.order=[0,1,2,3]
 c.caught=ids.filter(i=>i!==id);c.seen=c.caught.slice()
 const [one,two]=sanctuaries(id)
 const a=resolve(c,one)
 assert.equal(completeDex(c),false)
 assert.equal(a.r.respect,'Mew')
 for(const m of c.box)m.level=55
 assert.equal(contract(c,ctxFor(two)).level,55)
 const {r}=resolve(c,two)
 assert.equal(completeDex(c),true)
 assert.equal(r.arrivals[0].first,true)
 assert.equal(c.box[c.order.at(-1)].id,id)
 assert.equal(c.order.length,5)
})
test('Only paired sanctuary fields accept returning guardian effects',()=>{
 const c=endgame(),q=requests[6],ctx=ctxFor(q)
 c.region=q.region
 const b=encounter(c,ctx)
 for(const firstEdict of ['missing','seed','storm','echo',null]){
  assert.ok(!validSave({version:2,c,ctx,b:{...b,firstEdict},home:false}))
 }
 const paired={version:2,c:{...c,side:[27]},ctx,b:{...b,firstEdict:'echo'},home:false}
 assert.ok(validSave(paired))
 assert.ok(!validSave({...paired,ctx:{side:27}}))
 assert.ok(!validSave({...paired,b:{...paired.b,practice:true}}))
 const initial=copy(c)
 const practice=field({enemy:[151],objective:'boss',edict:'echo',practice:true}).b
 practice.end='win'
 assert.equal(settle(c,practice,{kind:'sandbox'}).arrivals.length,0)
 assert.deepEqual(copy(c),initial)
})
