// Controlled threshold checks complement the real AI games. Pin the
// resident styles so changing a species cannot silently skip its tests.
import assert from 'node:assert/strict'
import test from 'node:test'
import {field} from './combat-fixture.mjs'
import {wildIds} from './wild-reference.mjs'
import {noticeWild,habitatBias,signatureValue} from '../src/kanto/wild-sense.js'
import {rememberWild} from '../src/kanto/wild-tactics.js'
import {wildIntent} from '../src/strategy.js'

const styles={
 timid:[10,13,27,29,32,35,37,39,43,46,48,50,54,63,79,86,104,120,129,147],
 keeper:[11,14,24,28,34,45,61,62,66,67,68,71,74,75,76,80,88,89,90,91,95,98,99,103,105,108,111,112,114,127,130,143],
 pack:[12,15,16,17,18,19,20,21,22,25,26,41,42,56,57,58,59,60,72,73,77,78,81,82,84,85,100,101,102,116,117,118,119,128],
 ambush:[23,38,47,49,51,52,53,64,65,69,70,92,93,94,96,97,109,110,122,123,124,132],
 parent:[30,31,33,36,87,113,115,131,148,149],
 hunter:[44,55,83,121,125,126]
}
const residents=Object.entries(styles).flatMap(([style,list])=>list.map(id=>({id,style})))
assert.deepEqual(residents.map(r=>r.id).sort((a,b)=>a-b),wildIds)
function group(id,ally=id===10?11:10){
 const f=field({team:[1],enemy:[ally,id],wild:true,mode:'Expedition'})
 assert.equal(f.b.mode,'Expedition')
 return f
}
test('All 124 residents hear a disturbance at three tiles, never four. Only nearby Pikachu reacts to a spark',()=>{
 for(const {id} of residents){
  const {b,u,v,w}=group(id)
  const before=[b.time,b.seed,b.actions,w.hp,w.turns]
  for(const d of [1,2,3,4,5])for(const action of ['hit','throw','spark','caught']){
   delete v.notice
   delete w.notice
   w.i=v.i+d
   const key=id+' '+action+' distance '+d
   noticeWild(b,u,v,action)
   const direct=action==='spark'?'hit':action
   const nearby=action==='caught'?'caught':id===25&&action==='spark'?'spark':'help'
   assert.deepEqual(v.notice,{reason:direct,uid:u.uid,tile:v.i},key+' direct')
   assert.deepEqual(w.notice,d<=3?{reason:nearby,uid:u.uid,tile:v.i}:undefined,key+' companion')
   if(d>3)continue
   noticeWild(b,u,w,'throw')
   noticeWild(b,u,v,'hit')
   assert.equal(w.notice.reason,'throw',key+' direct hit priority')
   noticeWild(b,u,v,'caught')
   assert.equal(w.notice.reason,'caught',key+' capture priority')
   rememberWild(b,w,{i:w.i})
   assert.equal(w.notice,undefined,key+' signal spent')
   assert.deepEqual([b.time,b.seed,b.actions,w.hp,w.turns],before,key+' free action')
  }
  w.i=v.i+1
  for(const inactive of [{reserve:true},{hp:0},{wild:false},{side:0}]){
   const copy={...w,...inactive}
   noticeWild({...b,units:[u,v,copy]},u,v,'spark')
   assert.equal(copy.notice,undefined,'inactive '+id)
  }
  for(const outside of [{tutorial:'catch'},{mode:'Story'},{mode:'Skirmish'}]){
   delete v.notice
   noticeWild({...b,...outside},u,v,'caught')
   assert.equal(v.notice,undefined)
   assert.equal(w.notice,undefined)
  }
 }
})
test('All residents use the correct retreat triggers and re-evaluate after withdrawing, two quiet turns or a capture',()=>{
 for(const {id,style} of residents){
  const {b,u,v,w}=group(id)
  w.max=100
  const intent=()=>wildIntent(b,w,[w,v],[u])
  for(const hp of [37,38,100])for(const reason of ['calm','help','hit','throw','damage','missing'])
   for(const quiet of [0,1,2,3])for(const fled of [false,true]){
    const key=id+' '+hp+' HP '+reason+' quiet '+quiet+' fled '+fled
    w.hp=hp
    w.wildTurn={hp:hp+Number(reason==='damage'&&hp<100),quiet,fled,caught:0}
    w.notice=['help','hit','throw'].includes(reason)?{reason,uid:u.uid,tile:v.i}:undefined
    b.captured=reason==='missing'?[v.uid]:[]
    const observed=intent()
    const hurt=reason==='damage'&&hp<100||reason==='hit'||reason==='throw'
    const cautious=style==='timid'&&(hp===37||hurt||reason==='missing')
    const scatter=id===19&&(reason==='throw'||reason==='missing')
    const retreat=quiet<2&&!fled&&(scatter||cautious)
    assert.equal(observed.style,style,key+' style')
    assert.equal(observed.roaming,true,key+' habitat')
    assert.equal(observed.provoked,hurt,key+' provocation')
    assert.equal(observed.missing,reason==='missing',key+' missing')
    assert.equal(observed.stale,quiet>=2,key+' stale')
    assert.equal(!!observed.retreat,retreat,key+' retreat')
   }
  delete w.notice
  w.hp=100
  b.captured=[v.uid]
  rememberWild(b,w,{i:w.i,m:{p:1}})
  assert.equal(intent().missing,false,'repeated capture '+id)
  assert.equal(intent().stale,false,'forgotten attack '+id)
 }
})
test('Only Protectors defend a healthy young companion at four tiles, or an adult below 65% HP',()=>{
 for(const {id,style} of residents)for(const ally of [10,12]){
  const {b,u,v,w}=group(id,ally)
  u.i=45
  w.i=38
  v.max=100
  for(const hp of [64,65,100])for(const d of [4,5]){
   v.hp=hp
   v.i=u.i+d
   const expected=style==='parent'&&(hp===64||ally===10&&d===4)
   const intent=wildIntent(b,w,[w,v],[u])
   assert.equal(intent.ward?.uid,expected?v.uid:undefined,id+' ward '+ally+' distance '+d+' HP '+hp)
  }
 }
})
test('Cover, electricity, water and signature moves lose their attraction after two quiet turns',()=>{
 const examples=[
  [10,'grass',2,'String Shot',6],[25,'grass',2],[41,'grass',3],
  [92,'grass',3],[129,'water',4],[104,'grass',6],[11,'grass',0,'Harden',5],
  [14,'grass',0,'Harden',5],[143,'grass',0,'Rest',6]
 ]
 for(const [id,kind,bias,name,score] of examples){
  const {b,u,v,w}=group(id)
  u.i=45
  w.i=50
  b.weather='Thunder'
  b.lightning=52
  const tile=b.tiles[49]
  tile.kind=kind
  if([41,92,104].includes(id))b.tiles[38].prop='rock'
  w.max=100
  w.hp=[104,143].includes(id)?39:100
  for(const quiet of [1,2]){
   w.wildTurn={hp:w.hp,quiet}
   const intent=wildIntent(b,w,[w,v],[u])
   assert.equal(habitatBias(b,w,tile,intent),quiet===1?bias:0,'tile bonus '+id+' quiet '+quiet)
   if(name)assert.equal(signatureValue(w,{name},u,intent),quiet===1?score:0,'move bonus '+name)
  }
 }
})
