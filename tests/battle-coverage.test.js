import {fresh} from './kanto-path.mjs'
import {saveTag} from '../src/saves.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {crossOptions} from './battle-coverage.mjs'
import {field} from './combat-fixture.mjs'
import {openField} from '../src/campaign.js'
import {moves} from '../src/rules.js'
import {act,forecast,where} from '../src/combat.js'
import {validSave,restoreSave} from '../src/saves.js'
import {plan} from '../src/ai.js'

test('Pairwise tests independently cover every value pair and cannot hide a skipped or repeated case',()=>{
 const axes={a:[1,2],b:['yes','no'],c:[1,2,3,4],d:[true,false],e:[1,2,3]}
 const rows=crossOptions(axes,312),replay=crossOptions(axes,312)
 const records=Array.from({length:rows.size},(_,i)=>rows.get(i))
 for(let i=0;i<records.length;i++)assert.deepEqual(replay.get(i),records[i])
 assert.ok(records.length>axes.a.length*axes.b.length)
 let expected=0
 for(const [i,[key,values]] of Object.entries(axes).entries()){
  for(const [other,choices] of Object.entries(axes).slice(i+1)){
   for(const a of values)for(const b of choices){
    assert.ok(records.some(r=>r[key]===a&&r[other]===b))
    expected++
   }
  }
 }
 assert.throws(()=>rows.pass(-1))
 assert.throws(()=>rows.get(rows.size))
 assert.throws(()=>crossOptions({all:[1,1],ok:[1,2]},27))
 for(let i=0;i<rows.size-1;i++)rows.pass(i)
 assert.throws(()=>rows.verify(),/incomplete/)
 assert.throws(()=>rows.pass(0),/Repeated/)
 rows.pass(rows.size-1)
 assert.deepEqual(rows.verify(),{trials:records.length,dimensions:5,pairs:10,valuePairs:expected})
})

test('Weather and same-type bonuses round exact half-HP ties up and keep the preview equal to the hit',()=>{
 const {b,u,v}=field({level:40,team:[124],enemy:[11],weather:'Snow'})
 Object.assign(u,{moves:['Blizzard','Ice Beam','Psychic','Fake Tears'],spAttack:76})
 Object.assign(v,{spDefense:64})
 const move=moves.Blizzard,hp=v.hp
 // Without tie correction 88.5 is stored just below the rounding boundary.
 assert.ok((31*1.84+76*.46-64*.5)*(1.18*1.25)<88.5)
 assert.equal(forecast(b,u,move,v).power,89)
 assert.ok(act(b,move,where(b,v).i))
 assert.equal(hp-v.hp,89)
})

test('Standing on a contested banner is not a reason to keep warping back onto it',()=>{
 const {b,u,v}=field({team:[94],enemy:[115],objective:'control',weather:'Rain',difficulty:'Standard'})
 u.moves=['Teleport','Shadow Ball','Hypnosis','Thunderbolt']
 b.goal=u.i;b.progress=2
 v.hp=16
 const pick=plan(b)
 assert.equal(pick.m?.name,'Thunderbolt')
 assert.equal(pick.target,v.i)
})
test('Current turn effects survive a reload. Impossible stat pairs are rejected, including Undo',()=>{
 const c=fresh(1,28),b=openField(c)
 const raw={...saveTag,c,b,ctx:{main:0},home:false},u=b.units[0]
 u.status={defenseUp:1,slow:2}
 assert.ok(validSave(raw))
 const v=restoreSave(structuredClone(raw)).b.units[0]
 assert.deepEqual(v.status,{})
 assert.deepEqual(v.stages,{defense:1,speed:-1})
 for(const k of ['attack','spAttack','defense','spDefense']){
  const impossible={[k+'Up']:1,[k+'Down']:2}
  for(const undo of [false,true]){
   const d=structuredClone(raw)
   if(undo)d.b.units[0].undo=[u.i,u.dir,u.hp,impossible]
   else d.b.units[0].status=impossible
   assert.ok(!validSave(d))
   assert.equal(restoreSave(d),null)
  }
 }
})
