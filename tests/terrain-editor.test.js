import assert from 'node:assert/strict'
import test from 'node:test'
import {brush,template,fieldFor,validateMap,needsMark,readyForTest} from '../src/workshop.js'
import {setup,customBattle} from '../src/challenges.js'
import {active,act,wait,actions,objectives,movement} from '../src/combat.js'
import {save,fresh} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'
import {createMon} from '../src/roster.js'
import {challengeTemplate} from './community-fixture.mjs'
import {applyMap} from '../src/community/builder.js'
import {loaners,deployment,network} from '../src/community/design.js'
import {encodeCard,decodeCard} from '../src/community/codec.js'
import {buildMatch} from '../src/community/match.js'
import {skies} from './contract/reference.mjs'
import {safe,around,slots,kinds,props,initial,distance,walking} from './terrain-reference.mjs'
import {editor,paint,roundtrip,editorBattle,teams} from './terrain-fields.mjs'

const goals=['defeat','duel','capture','guard','escort','survive','rescue','control','block','escape','boss','siege','sneak']
const marked=new Set(['guard','block','rescue','siege','escape','sneak','escort','control'])
const blue=[47,25,69,45,67,14],red=[42,18,51,52,73,31]

test('Unmarked allies never take a marked enemy start, even with partial teams and exactly enough floor',()=>{
 for(let count=1;count<=6;count++)for(let n=0;n<count;n++){
  const chosen=blue.slice(n,count)
  const def=editor(teams[0].slice(0,count),teams[1].slice(0,count),[red.slice(0,n),chosen])
  const check=()=>{
   const b=editorBattle(roundtrip(def))
   const positions=b.units.map(v=>v.i)
   assert.equal(positions.length,count*2)
   assert.equal(new Set(positions).size,count*2)
   assert.deepEqual(positions.slice(count,count+chosen.length),chosen,'reserved foe starts '+count+'/'+n)
   assert.deepEqual(positions.slice(0,n),red.slice(0,n),'assigned ally starts')
   for(const [side,defaults] of [blue,red].entries()){
    for(let j=def.map.starts[side].length;j<count;j++){
     const preceding=positions.slice(0,side*count+j)
     const options=slots.filter(i=>safe(def.map.tiles[i])&&!preceding.includes(i)&&!chosen.includes(i))
     const best=Math.min(...options.map(i=>distance(i,defaults[j])))
     assert.equal(distance(positions[side*count+j],defaults[j]),best,'unmarked unit must land on a nearest free tile')
    }
   }
  }
  check()
  for(const i of slots)if(!red.slice(0,count).includes(i)&&!blue.slice(0,count).includes(i))brush(def,i,'void')
  check()
 }
 // Spare markers for an absent defender do not reserve a tile.
 const solo=editor([1],[4],[[],[42,47]])
 assert.deepEqual(editorBattle(solo).units.map(v=>v.i),[47,42])
})
test('Switching objectives hides a dormant goal for both deployment and validation without erasing the draft',()=>{
 for(const objective of goals.filter(s=>!marked.has(s))){
  const def=editor([25],[143],[[],[]])
  brush(def,47,'goal')
  def.objective=objective
  assert.equal(fieldFor(def).goal,undefined)
  const battle=editorBattle(roundtrip(def))
  assert.equal(battle.goal,undefined,'inactive goal '+objective)
  assert.equal(battle.units[0].i,47,'hidden goal moved ally')
  for(const i of slots)if(i!==47&&i!==42)brush(def,i,'void')
  assert.equal(readyForTest(def),undefined,'two legal starts '+objective)
  assert.deepEqual(editorBattle(roundtrip(def)).units.map(v=>v.i),[47,42])
  def.objective='control'
  assert.equal(fieldFor(def).goal,47,'lost draft destination')
  assert.match(readyForTest(def),/open tiles/)
  brush(def,48,'grass')
  assert.equal(editorBattle(roundtrip(def)).goal,47)
 }
})

test('Workshop brushes handle all surfaces, height limits, props and six ordered markers per side',()=>{
 const def=template(-1)
 const put=(i,tool)=>brush(def,i,tool)
 assert.equal(put(-1,'blue'),undefined)
 assert.equal(put(88,'red'),undefined)
 assert.equal(put(0,'unknown'),false)
 for(const kind of kinds)for(const prop of props){
  put(0,'clear')
  for(let i=0;i<7;i++)put(0,'raise')
  assert.equal(def.map.tiles[0].h,6,'upper bound')
  assert.equal(put(0,'raise'),false)
  put(0,kind)
  const d=def.map.tiles[0]
  const h=['void','water','marsh','lava'].includes(kind)?0:['bridge','wood'].includes(kind)?1:6
  assert.deepEqual([d.kind,d.h,d.prop],[kind,h,''],kind+' entry')
  if(prop)put(0,prop)
  const grass=!!prop&&['void','water','lava','bridge','wood'].includes(kind)
  assert.deepEqual([d.kind,d.h,d.prop],[grass?'grass':kind,grass?1:h,prop],kind+' '+prop)
  for(const tool of ['red','blue','goal']){
   const result=put(0,tool)
   if(!prop&&kind!=='void'&&kind!=='lava'){
    assert.equal(result,true,tool+' on '+kind)
    assert.equal(put(0,tool),true,'remove '+tool)
   }else assert.match(result,/safe tile/,tool+' on '+kind+' '+prop)
  }
  for(let i=0;i<7;i++)put(0,'lower')
  assert.equal(d.h,0,'bottom bound')
  assert.equal(put(0,'lower'),false)
  if(kind==='void')assert.equal(d.kind,'grass')
 }
 for(const [side,label] of ['blue','red'].entries()){
  const positions=side?red:blue
  for(const i of positions)assert.equal(put(i,label),true)
  assert.match(put(78,label),/Six positions/)
  assert.deepEqual(def.map.starts[side],positions)
 }
 put(blue[0],'goal')
 assert.deepEqual(def.map.starts[0],blue.slice(1))
 assert.equal(def.map.goal,blue[0])
 put(red[0],'blue')
 assert.deepEqual(def.map.starts,[blue.slice(1).concat(red[0]),red.slice(1)])
 for(const tool of ['rock','wall','tree','vines','void','lava','clear']){
  put(5,'clear')
  put(5,'goal')
  put(5,tool)
  assert.equal(def.map.goal,undefined,'marker under '+tool)
 }
 for(const i of [...red,...blue])put(i,'wall')
 assert.deepEqual(def.map.starts,[[],[]])
})

test('Imported fields reject impossible placements and malformed terrain, and rebuild coordinates from cell order',()=>{
 const base=editor([1],[7],[[0],[87]])
 brush(base,49,'goal')
 const invalid=(what,change)=>{
  const def=structuredClone(base)
  change(def,def.map)
  assert.throws(()=>validateMap(def),/battlefield file/,what)
 }
 for(const [key,values] of Object.entries({format:['field',null],version:[0,2,'1'],objective:['constructor','none'],weather:['Wind',3],
  teams:[[],[[1],[]],[[1],[0]],[[1],[152]],[[1],[1,2,3,4,5,6,7]],[[1],['1']]]})){
  for(const value of values)invalid(key,d=>d[key]=value)
 }
 for(const [key,values] of Object.entries({region:[-1,8,1.5],w:[10,12],h:[7,9],tiles:[[],null],
  starts:[null,[],[[0]],[[0],[0]],[[0,0],[1]],[[49],[1]],[[0,1,2,3,4,5,6],[8]],[[88],[1]],[[0],[-1]]],
  goal:[0,87,88,-1,1.1,'7']})){
  for(const value of values)invalid(key,(_,m)=>m[key]=value)
 }
 for(const i of [0,49,87]){
  for(const [key,values] of Object.entries({h:[7,-1,.1,'1'],prop:['tree','wall','rock','vines','other',null],kind:['lava','void','constructor','sky']})){
   for(const value of values)invalid(key+' at '+i,(_,m)=>m.tiles[i][key]=value)
  }
 }
 const data=structuredClone(base)
 for(const t of data.map.tiles)Object.assign(t,{x:8,z:9,i:91,cloud:7,burn:5})
 Object.assign(data.map,{feature:'nothing',id:9999,name:' <name> '})
 const clean=validateMap(data)
 assert.deepEqual(clean.map.tiles,base.map.tiles,'trusts imported indexes or active hazards')
 assert.deepEqual([clean.map.feature,clean.map.id,clean.map.name],['ruins',0,'name'])
 data.map.starts[0][0]=5
 data.teams[0][0]=6
 assert.deepEqual([clean.map.starts,clean.teams],[[[0],[87]],[[1],[7]]])
})

test('Wet-only deployment, missing goals and escort spaces are checked before starting a custom battle',()=>{
 const def=editor([25],[7],[[],[]])
 for(const i of slots)brush(def,i,i%2?'water':'marsh')
 assert.match(readyForTest(def),/dry tile/)
 brush(def,0,'stone')
 for(const k of goals){
  def.objective=k
  assert.equal(needsMark(k),marked.has(k),k)
  if(marked.has(k))assert.match(readyForTest(def),/Goal brush/,k)
  else assert.equal(readyForTest(def),undefined,k)
 }
 def.objective='escort'
 for(const i of slots.slice(3))brush(def,i,'void')
 brush(def,2,'goal')
 assert.match(readyForTest(def),/open tiles/)
 brush(def,3,'stone')
 const b=editorBattle(roundtrip(def))
 assert.deepEqual(b.units.map(u=>u.i).sort(),[0,1,3])
 assert.equal(b.units.filter(v=>v.escort).length,1)
 assert.equal(b.goal,2)
})
function rulesFor(def){
 return {...setup('skirmish','Standard',def.map),edit:true,teams:def.teams,objective:def.objective,
  weather:def.weather,night:def.night,wild:['capture','defeat'].includes(def.objective)}
}
function reload(c,b,rules,label){
 const d=restoreSave(JSON.parse(JSON.stringify(save(c,b,{kind:'skirmish',edit:true,rules}))))
 assert.ok(d,label+' cannot resume')
 assert.deepEqual(d.ctx.rules,rules,label+' changed rules')
 return d.b
}
function state(b){
 return [b.id,b.goal,b.goalSide,b.goalHP,b.mark,b.cur,b.round,b.time,b.nextRound,b.weather,b.night,b.lightning,b.seed,
  b.units.map(u=>[u.id,u.uid,u.i,u.hp,u.side,u.at,u.turns,u.energy,!!u.wild,!!u.boss,!!u.escort]),b.tiles]
}
test('All 48 built-in templates start and resume every Workshop objective under each of six weather conditions',()=>{
 assert.deepEqual(Object.keys(objectives).sort(),goals.toSorted())
 const c=fresh()
 let entries=0
 for(let id=0;id<48;id++)for(const [index,objective] of goals.entries())for(const [s,sky] of skies.entries()){
  const d=template(id)
  d.weather=sky
  d.objective=objective
  d.night=!!((id+index+s)%2)
  const cells=d.map.tiles.filter(safe)
  const goal=marked.has(objective)?cells.at(-1).i:undefined
  if(goal!=null)assert.equal(brush(d,goal,'goal'),true)
  const starts=[cells.slice(0,3),cells.slice(3,6)].map(row=>row.map(t=>t.i))
  for(const [side,row] of starts.entries())for(const i of row)assert.equal(brush(d,i,side?'red':'blue'),true)
  const def=roundtrip(d),rules=rulesFor(def),b=customBattle(rules)
  const key=id+' '+objective+' '+sky
  assert.deepEqual([b.id,b.objective,b.goal,b.weather,b.night],[id,objective,goal,sky,def.night],key)
  assert.deepEqual(b.tiles,initial(def.map.tiles,sky),key+' starting terrain')
  assert.equal(b.goalHP,['guard','siege'].includes(objective)?145:0,key+' beacon HP')
  if(b.goalHP)assert.equal(b.goalSide,Number(objective==='siege'),key+' beacon owner')
  assert.deepEqual(b.units.filter(v=>!v.npc).map(v=>v.i),starts.flat(),key+' assigned tiles')
  assert.deepEqual(b.units.filter(v=>!v.npc).map(v=>v.id),def.teams.flat(),key+' roster')
  assert.equal(new Set(b.units.map(v=>v.i)).size,6+Number(objective==='escort'),key+' actual positions')
  assert.ok(b.units.every(u=>safe(b.tiles[u.i])&&u.i!==goal&&u.hp>0&&!u.reserve),key+' unsafe spawn')
  assert.equal(b.units.filter(u=>u.escort).length,Number(objective==='escort'),key+' traveler')
  assert.equal(b.units.filter(u=>u.wild).length,['defeat','capture'].includes(objective)?3:0,key+' wild lineup')
  assert.equal(b.units.filter(u=>u.boss).length,Number(objective==='boss'),key+' boss')
  assert.equal(b.mark,b.units[3].uid,key+' marked opponent')
  assert.ok(active(b)?.hp&&!b.end,key+' first turn')
  const restored=reload(c,b,rules,key)
  assert.deepEqual(state(restored),state(b),key+' suspended field')
  assert.equal(wait(b,false),true,key+' first wait')
  assert.equal(wait(restored,false),true,key+' resumed wait')
  assert.deepEqual(state(restored),state(b),key+' next turn')
  entries++
 }
 assert.equal(entries,3744)
})

test('A real Surf on a painted field keeps its flood timers, movement and original dry ground through resume',()=>{
 const def=editor([9],[143],[[48],[53]])
 paint(def,49,'water',0)
 paint(def,50,'sand',0)
 paint(def,51,'wood',1)
 const rules=rulesFor(roundtrip(def))
 const mon=createMon(9,50,0)
 assert.ok(mon.moves.includes('Surf'))
 rules.custom['0-0']=mon
 rules.level=50
 const b=customBattle(rules),u=active(b),c=fresh()
 assert.equal(u.id,9)
 assert.ok(act(b,actions(u,b).find(m=>m.name==='Surf'),49))
 const affected=[38,48,50,60]
 assert.deepEqual(b.tiles.filter(t=>t.flood).map(t=>t.i),affected)
 const loaded=reload(c,b,rules,'Surf')
 for(let n=4;n>=0;n--){
  const target=5-n
  for(let step=0;step<15&&b.round<target;step++){
   for(const copy of [b,loaded])assert.ok(wait(copy,false))
   assert.deepEqual(state(loaded),state(b),'timer after wait')
  }
  assert.equal(loaded.round,target)
  for(const i of affected){
   const t=loaded.tiles[i]
   assert.equal(t.flood,n||undefined,'flood duration at '+i)
   assert.equal(t.kind,n?'water':def.map.tiles[i].kind,'bed at '+i)
  }
  assert.equal(loaded.tiles[49].kind,'water')
  assert.equal(loaded.tiles[51].kind,'wood')
  for(const actor of loaded.units){
   const reach=walking(loaded.tiles,'Clear',loaded.units,actor).best
   assert.deepEqual(new Set(movement(loaded,actor).keys()),new Set(reach.keys()),'path after resume')
  }
 }
 assert.deepEqual(rules.map,def.map,'battle changed the saved design')
})
function crossing(kind='bridge',height=1,prop=''){
 const def=editor([25,9,6],[3,94,143],[[45,46,47],[52,53,54]])
 for(let i=5;i<88;i+=11)paint(def,i,'void',0)
 paint(def,49,kind,height,prop)
 return def
}
function challenge(def){
 const c=challengeTemplate()
 applyMap(c,roundtrip(def),true)
 return c
}
test('Community cards preserve a hand-built crossing and both ordered teams for every objective, sky and active team size',()=>{
 let checks=0
 for(const objective of goals)for(const sky of skies)for(const count of [2,3]){
  const def=crossing()
  paint(def,13,'water',0)
  paint(def,31,'marsh',0)
  paint(def,59,'stone',2,'vines')
  Object.assign(def,{objective,weather:sky,night:count===3})
  if(marked.has(objective))brush(def,20,'goal')
  const card=challenge(def)
  card.active=count
  const link=encodeCard(card),loaded=decodeCard(link).card
  const label=objective+' '+sky+' '+count
  assert.deepEqual(loaded,card,label+' card')
  assert.deepEqual(loaded.map,def.map,label+' geometry')
  assert.equal(encodeCard(loaded),link,'unstable encoding')
  const b=buildMatch(loaded,loaners())
  assert.deepEqual([b.mode,b.community.stock,b.objective,b.weather,b.night,b.goal],['Community',false,objective,sky,def.night,def.map.goal],label+' setup')
  assert.deepEqual(b.tiles,initial(def.map.tiles,sky),label+' terrain')
  for(const s of [0,1]){
   const row=b.units.filter(v=>!v.npc&&v.side===s)
   assert.deepEqual(row.map(v=>v.id),def.teams[s],label+' team')
   assert.deepEqual(row.filter(v=>!v.reserve).map(v=>v.i),def.map.starts[s].slice(0,count),label+' deployment')
  }
  if(objective==='capture'){
   assert.deepEqual(b.units.filter(v=>v.wild).map(v=>v.uid),[b.mark])
   assert.equal(b.bag['Ultra Ball'],8)
  }
  checks++
 }
 assert.equal(checks,156)
})
test('Community routes require a safe crossing, a reachable goal, and a way past a solid beacon',()=>{
 for(const [kind,h,prop] of [
  ...kinds.map(k=>[k,k==='void'?0:1,'']),...props.map(p=>['stone',1,p]),
  ...[0,1,2,3,4,5,6].map(n=>['grass',n,''])
 ]){
  const def=crossing(kind,h,prop),card=challenge(def),key=kind+' '+h+' '+prop
  const allowed=!['lava','void'].includes(kind)&&!prop&&h<=2
  const area=network(card.map,45)
  assert.equal(area.has(54),allowed,key+' connection')
  if(allowed)assert.deepEqual(deployment(card,loaners()).starts,def.map.starts,key)
  else assert.throws(()=>deployment(card,loaners()),/teams cannot meet/,key)
 }
 for(const objective of ['guard','siege','control','escape']){
  const def=crossing()
  def.objective=objective
  brush(def,49,'goal')
  const card=challenge(def)
  if(['guard','siege'].includes(objective))assert.throws(()=>buildMatch(card),/teams cannot meet/,'beacon occupies the only crossing')
  else assert.equal(buildMatch(card).goal,49,'walkable goal')
  brush(def,0,'goal')
  for(const i of around[0])brush(def,i,'void')
  assert.throws(()=>deployment(challenge(def)),/objective is unreachable/,objective+' isolated objective')
 }
})
