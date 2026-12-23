import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {createMon,wildMon,ids,species,passives,getLearn} from '../src/roster.js'
import {moves,gear} from '../src/rules.js'
import {effectiveness} from '../src/combat.js'
import {fieldTechniques} from '../src/field-moves.js'
import {moveNames,itemNames} from '../src/community/tables.js'
import {loanMoves} from '../src/tower.js'

const data=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url)))
const old=data('legacy-catalog'),plan=data('retired-moves')
const ref=data('reference-moves'),dex=data('reference-identity')
const active=Object.keys(moves),retired=[...plan.removed,...plan.consolidated]
const original=new Set(old.moveNames)
const techniques=['wall','vines','ferry','shift','swap','pit','pull','weather']

test('All 257 former moves are accounted for. Only eight named grid actions sit outside the move reference',()=>{
 assert.deepEqual([original.size,plan.removed.length,plan.consolidated.length,new Set(retired).size],[257,65,45,110])
 assert.deepEqual(fieldTechniques,plan.techniques)
 assert.deepEqual(fieldTechniques.map(k=>moves[k].effect),techniques)
 assert.equal(moves['Storm Call'].arg,'Thunder')
 assert.deepEqual([Object.keys(ref).length,active.length,plan.added.length],[184,192,45])
 for(const k of retired){
  assert.ok(original.has(k),k)
  assert.ok(!Object.hasOwn(ref,k)&&!Object.hasOwn(moves,k),k)
 }
 assert.deepEqual(new Set(active),new Set([...Object.keys(ref),...fieldTechniques]))
 assert.deepEqual(new Set(active.filter(k=>!original.has(k))),new Set(plan.added))
 for(const k of Object.keys(ref)){
  const {type,category,name}=moves[k]
  assert.equal(k,name)
  assert.deepEqual([type,category],ref[k].slice(0,2),k)
 }
 assert.deepEqual([moves['Shock Wave'].type,moves['Shock Wave'].category],['Electric','Special'])
 for(const k of ['Wisp','Call wisp','Colony','Shockwave','Vault'])assert.ok(retired.includes(k))
 assert.ok(!active.some(k=>moves[k].effect==='summon'))
 assert.deepEqual(dex.entries['Sticky Web'],[])
 assert.equal(moves['Sticky Web'],undefined)
 assert.deepEqual(new Set(active.filter(k=>moves[k].delay)),new Set(['Solar Beam','Sky Attack','Skull Bash','Future Sight']))
 assert.deepEqual(new Set(active.filter(k=>moves[k].recharge)),new Set(['Hyper Beam','Giga Impact','Blast Burn']))
})

test('No species loses a continuing move. Every new assignment is compatible, including legal earlier forms',()=>{
 let kept=0,added=0,familiar=0
 const seen=new Set(),openers=new Set()
 for(const id of ids){
  const {learn,levels,name}=species[id]
  assert.equal(learn.length,new Set(learn).size,name)
  assert.equal(learn.length,levels.length)
  assert.ok(levels.every((n,i)=>Number.isInteger(n)&&n>=1&&n<=55&&(!i||n>=levels[i-1])),name)
  const previous=old.kits[id-1].learn
  for(const k of previous)if(!retired.includes(k)){
   assert.ok(learn.includes(k),name+' lost '+k)
   kept++
  }
  for(const k of learn){
   assert.ok(moves[k],name+' '+k)
   if(!previous.includes(k))added++
   if(!fieldTechniques.includes(k)){
    assert.ok(ref[k].slice(2).includes(id),name+' cannot learn '+k)
    familiar++
   }
   seen.add(k)
  }
  const kit=learn.slice(0,4).sort().join('/')
  assert.ok(!openers.has(kit),name+' · duplicate default set')
  openers.add(kit)
 }
 assert.deepEqual([kept,added,familiar,openers.size],[2112,870,2850,151])
 assert.deepEqual(seen,new Set(active))
 assert.deepEqual(species[132].learn,['Transform'])
 assert.ok(species[151].learn.includes('Transform')&&species[151].learn.length>4)
 for(const [id,kit] of Object.entries(loanMoves)){
  assert.equal(kit.length,new Set(kit).size)
  for(const k of kit)assert.ok(getLearn(createMon(+id,25)).includes(k),id+' rental · '+k)
 }
})

test('All 8,305 partner builds and 33,220 seeded wild builds respect unlocks, Transform and the four-move limit',()=>{
 let builds=0,wild=0
 for(const id of ids)for(let level=1;level<=55;level++){
  const partner=createMon(id,level),open=getLearn(partner)
  const check=(m,ep)=>{
   const kit=m.moves
   assert.ok(kit.length&&kit.length<=4&&kit.length===new Set(kit).size)
   assert.ok(kit.every(k=>open.includes(k)),species[id].name+' at '+level)
   if(id===132)assert.deepEqual(kit,['Transform'])
   else assert.ok(kit.some(k=>k!=='False Swipe'&&moves[k].p>0&&moves[k].c<=ep),species[id].name+' needs an affordable finisher')
  }
  check(partner,1)
  builds++
  for(const roll of [0,.25,.5,.999999]){
   check(wildMon(id,level,.21,roll===0,roll),2)
   wild++
  }
 }
 assert.deepEqual([builds,wild],[8305,33220])
})

test('Default opponents can break every mutual immunity except two Transform-only Ditto',()=>{
 const canHurt=(i,j)=>createMon(i).moves.some(k=>moves[k].p>0&&effectiveness(moves[k],species[j])>0)
 const pairs=[]
 for(const i of ids)for(const j of ids)if(!canHurt(i,j)&&!canHurt(j,i))pairs.push([i,j])
 assert.deepEqual(pairs,[[132,132]])
})

test('All species use a compatible Ability and every evolutionary path keeps its real requirement',()=>{
 const found=new Set(),paths={}
 for(const id of ids){
  const {passive,evolutions,name}=species[id]
  assert.ok(dex.abilities[id-1].includes(passive)&&passives[passive],name+' · '+passive)
  found.add(passive)
  for(const [child,...rule] of evolutions){
   assert.equal(species[child].parent,id)
   assert.equal(paths[child],undefined)
   if(rule[0]==='Level')assert.ok(rule[1]>0&&rule[1]<=55)
   paths[child]=rule
  }
 }
 assert.deepEqual(found,new Set(Object.keys(passives)))
 assert.equal(found.size,47)
 assert.deepEqual(paths,dex.evolutions)
 assert.equal(Object.keys(paths).length,72)
})

test('Challenge Cards only reference the current moves and held items. Retired equipment is unavailable',()=>{
 const equipment=Object.keys(gear)
 assert.deepEqual(moveNames,active)
 assert.deepEqual(itemNames,['',...equipment])
 assert.equal(equipment.length,47)
 const spinOffs=equipment.filter(k=>!dex.items.includes(k.toLowerCase().replace('é','e').replaceAll(' ','-')))
 assert.deepEqual(spinOffs,['Magic Balloon','Charging Charm','Buddy Barrier','Rescue Hood'])
 for(const k of Object.keys(old.gear))if(!gear[k])assert.ok(!itemNames.includes(k))
})

import {tmFor,legalMovePool} from '../src/kanto/care.js'
import {legalMoves as onCard} from '../src/community/design.js'
import {validSave,restoreSave} from '../src/saves.js'
import {fresh,save} from './kanto-path.mjs'
import {postgame,withParty} from './kanto-fixtures.mjs'

test('The box and Challenge Cards allow earned TM and prior-form history, never a forged incompatible slot',()=>{
 for(const level of [1,5,16,36,55])for(const id of ids){
  const mon=createMon(id,level)
  const expected=new Set()
  for(let ancestor=id;species[ancestor];ancestor=species[ancestor].parent){
   for(const k of getLearn(createMon(ancestor,level)))expected.add(k)
   for(const k of active)if(tmFor(ancestor,k))expected.add(k)
  }
  assert.deepEqual(legalMovePool(mon),expected)
  assert.deepEqual(new Set(onCard(mon)),expected)
 }
 const c=postgame()
 withParty(c,[3,6,9,26,65,132],55)
 for(const m of c.box){
  m.legacy=[...legalMovePool(m)]
  m.moves=m.legacy.slice(-4)
 }
 const d=save(c)
 assert.ok(validSave(d))
 const loaded=restoreSave(JSON.parse(JSON.stringify(d)))
 assert.deepEqual(loaded.c.box.map(m=>m.moves),c.box.map(m=>m.moves))
 assert.ok(validSave(loaded))
 for(const [id,k] of [[132,'Scratch'],[1,'Water Gun'],[25,'Seismic Toss']]){
  const z=fresh(id===132?1:id)
  z.box[0]=createMon(id,5)
  const initial=save(z)
  if(id===132){
   initial.c=structuredClone(c)
   initial.c.box=initial.c.box.map(m=>m.id===132?createMon(132,55):m)
  }
  assert.ok(validSave(initial))
  const m=initial.c.box.find(m=>m.id===id)
  assert.ok(!onCard(m).includes(k))
  m.legacy=[k]
  assert.equal(validSave(initial),false)
 }
})
