import {postgame} from './kanto-fixtures.mjs'
import {save} from './kanto-path.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {ids,species,createMon,evolve,evolutionPlan,levelUp,getLearn,canEvolve,costForLevel} from '../src/roster.js'
import {actions} from '../src/combat.js'
import {recallMove} from '../src/move-reminder.js'
import {newCampaign} from '../src/campaign.js'
import {restoreSave} from '../src/saves.js'

// Expected unlocks are calculated from the levels at which each form
// was actually owned, never from the highest-level ancestor's whole list.
function unlocks(id,level){
 const {learn,levels}=species[id]
 return learn.filter((_,i)=>levels[i]<=level)
}
const campaign=()=>({bag:{},badges:Array.from({length:8},(_,i)=>i),hour:20})
function qualify(m,e,c,held=false){
 const [,method,k]=e
 m.bond=100
 if(method==='Item'){
  c.bag[k]=held?0:1
  m.held=held?k:''
 }
}
function eligible(m,e){
 const [,method,k]=e
 return !['Level','Time'].includes(method)||m.level>=k
}
test('Every evolution at every level, including keep, replace, stone in Bag, held stone and invalid slots',()=>{
 let paths=0,offers=0,advanced=0
 for(const id of ids)for(const e of species[id].evolutions){
  paths++
  const [next,method,stone]=e,newMove=species[next].learn[0]
  for(let level=1;level<=55;level++)for(const held of method==='Item'?[true,false]:[false]){
   const c=campaign(),m=createMon(id,level)
   qualify(m,e,c,held)
   assert.equal(canEvolve(m,e,c),eligible(m,e))
   const snapshot=JSON.stringify([c,m])
   for(const slot of [-2,-1,0,1,2,3,4]){
    offers++
    const proposed=evolutionPlan(m,e,c,slot)
    assert.equal(JSON.stringify([c,m]),snapshot)
    const ok=eligible(m,e)&&slot>=-1&&slot<4&&(slot<0||!m.moves.includes(newMove))
    assert.equal(!!proposed,ok,[id,level,held,slot].join('/'))
    const mon=structuredClone(m),save=structuredClone(c)
    assert.equal(evolve(mon,e,save,slot),ok)
    if(!ok){
     assert.equal(JSON.stringify([save,mon]),snapshot)
     continue
    }
    advanced++
    assert.deepEqual(proposed,mon)
    const wanted=m.moves.slice()
    if(slot!==-1)wanted[slot]=newMove
    assert.deepEqual(actions(mon).map(a=>a.name),wanted)
    assert.equal(mon.id,next)
    assert.equal(mon.held,'')
    if(method==='Item')assert.equal(save.bag[stone],0)
    assert.deepEqual(new Set(getLearn(mon)),new Set([...unlocks(id,level),...unlocks(next,level)]))
   }
  }
 }
 assert.equal(paths,72)
 assert.ok(advanced>5500&&offers>25000)
})

test('All legal three-stage evolution timings preserve earlier unlocks and never borrow future ones',()=>{
 let chains=0,pairs=0
 for(const id of ids)for(const first of species[id].evolutions)for(const second of species[first[0]].evolutions){
  chains++
  for(let early=1;early<=55;early++){
   const m=createMon(id,early),c=campaign()
   qualify(m,first,c)
   if(!eligible(m,first))continue
   assert.ok(evolve(m,first,c))
   for(let late=early;late<=55;late++){
    assert.equal(m.level,late)
    qualify(m,second,c)
    if(eligible(m,second)){
     const next=evolutionPlan(m,second,c)
     assert.ok(next)
     const expected=[...unlocks(id,early),...unlocks(first[0],late),...unlocks(second[0],late)]
     assert.deepEqual(new Set(getLearn(next)),new Set(expected))
     assert.deepEqual(next.moves,m.moves)
     pairs++
    }
    if(late<55)levelUp(m,costForLevel(late))
   }
  }
 }
 assert.equal(chains,16)
 assert.ok(pairs>8000)
})

test('Every inherited-only move can be learned in every slot and retained in a restored campaign',()=>{
 const previous=new Map()
 for(const id of ids)for(const path of species[id].evolutions)previous.set(path[0],[id,path])
 const evolved=id=>{
  const step=previous.get(id)
  if(!step)return createMon(id,55)
  const [from,e]=step,m=evolved(from),c=campaign()
  qualify(m,e,c)
  assert.ok(evolve(m,e,c))
  return m
 }
 let tests=0,count=0
 const c=postgame(483)
 c.caught=ids.filter(i=>species[i].rarity!==3);c.seen=c.caught.slice()
 for(const id of ids){
  const m=evolved(id),own=species[id].learn
  for(const name of getLearn(m).filter(k=>!own.includes(k))){
   count++
   for(let i=0;i<4;i++){
    const next=recallMove({...m,moves:own.slice(0,4)},i,name)
    assert.equal(next.moves[i],name)
    c.box[1]=next
    const d=restoreSave(save(c))
    assert.equal(d?.c.box[1].moves[i],name,species[id].name+' '+name)
    assert.deepEqual(getLearn(d.c.box[1]),getLearn(next))
    tests++
   }
  }
 }
 assert.equal(count,125)
 assert.equal(tests,count*4)
})
