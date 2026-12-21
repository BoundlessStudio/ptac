// node --test tests/terrain-boards.test.js
// node tests/terrain-boards.test.js --full    (every move in every custom sky)
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {battlefields,board} from '../src/boards.js'
import {gyms} from '../src/kanto/leaders.js'
import {rematchCourt,rematches} from '../src/kanto/arenas.js'
import {riverMap} from '../src/lesson.js'
import {moves,moveInWeather,terrainRules,skies as liveSkies} from '../src/rules.js'
import {active,move,undo,movement,terrainCost,exposure,validTarget,area,act} from '../src/combat.js'
import {preview,routeInfo} from '../src/planning.js'
import {template} from '../src/workshop.js'
import {ids,rules,skies} from './contract/reference.mjs'
import {slots,kinds,around,open,initial,hazards,walking,aim} from './terrain-reference.mjs'
import {teams,roundtrip,generated,editorBattle,paintable,imported} from './terrain-fields.mjs'
import {createMon,derive,species} from '../src/roster.js'

const full=process.argv.includes('--full')
const catalogue=Object.values(rules)
const maps=[
 ...battlefields.map(({id})=>board(id)),
 ...gyms.map(g=>rematchCourt(board(g.map),g.id)),
 riverMap()
]
test('2.1 terrain catalogue covers 48 fields, eight altered Gym courts and the river lesson',()=>{
 assert.deepEqual([battlefields.length,gyms.length,rematches.length,maps.length],[48,8,8,57])
 assert.deepEqual(liveSkies,skies)
 assert.deepEqual(Object.keys(terrainRules).sort(),kinds.toSorted())
 assert.equal(catalogue.length,192)
 assert.deepEqual(Object.keys(moves).sort(),catalogue.map(m=>m.name).sort())
 // Pin the released geometry (20590e2), including the two tidal routes,
 // altered Gym cells, exact indices and the lesson's ordered starting slots.
 const shapes=maps.map(({id,name,w,h,tiles,starts})=>[id,name,w,h,starts,tiles.map(t=>[t.i,t.x,t.z,t.h,t.kind,t.prop])])
 assert.equal(new Set(shapes.map(m=>JSON.stringify(m))).size,57)
 assert.equal(createHash('sha256').update(JSON.stringify(shapes)).digest('hex'),
  '93a5421c74938968071a50de43bd3f1abc5d64a563cad6b66e081c5816399d8c')
})

function checkWalk(b,tiles,u,context,detailed){
 const {best,rates,price,p}=walking(tiles,b.weather,b.units,u)
 const paths=movement(b,u)
 const label=context+' #'+u.id+' at '+u.i
 assert.equal(u.jump,p.jump,label+' jump')
 assert.equal(u.steps,p.steps,label+' steps')
 assert.equal(paths.size,best.size,label+' reachable count')
 for(const [i,n] of best){
  const path=paths.get(i)
  if(!path||path.at(-1)!==i||price(path)!==n)assert.fail(label+' invalid or nonminimal path to '+i+' '+JSON.stringify({path,n}))
  if(detailed){
   const result=routeInfo(b,u,b.tiles[i],path,[])
   const e=hazards(p,tiles[i],u.max,u.held)
   if(result.cost!==n||result.budget!==p.budget||result.hp!==Math.max(0,u.hp-e.scorch)||result.poison!==e.poison||result.wet!==e.wet)
    assert.fail(label+' route forecast to '+i+' '+JSON.stringify({n,e,result}))
  }
 }
 if(detailed)for(const i of slots){
  const actual=terrainCost(b,u,b.tiles[i])
  if(rates[i]!==actual)assert.equal(actual,rates[i],label+' cost at '+i)
  const e=hazards(p,tiles[i],u.max,u.held),got=exposure(b,u,b.tiles[i])
  if(got.scorch!==e.scorch||got.poison!==e.poison||got.wet!==e.wet||got.heal!==0)assert.deepEqual(got,e,label+' exposure at '+i)
 }
 return best
}
function checkCommit(b,tiles,u,best,label){
 const snapshot=()=>JSON.stringify([u.i,u.hp,u.energy,u.status,u.dir,u.held,b.time,b.seed,b.tiles])
 const initialState=snapshot()
 const rejected=slots.find(i=>!best.has(i)&&i!==u.i)
 assert.equal(move(b,rejected),false,label+' illegal move')
 assert.equal(snapshot(),initialState,label+' rejected movement spent resources')
 if(!best.size)return
 const i=[...best.keys()].find(k=>tiles[k].kind==='lava')??[...best.keys()].at(-1)
 const max=u.max,hp=u.hp
 const {p}=walking(tiles,b.weather,b.units,u)
 assert.equal(move(b,i),true,label+' legal move')
 assert.equal(u.i,i)
 assert.equal(u.hp,hp-hazards(p,tiles[i],max,u.held).scorch,label+' landing HP')
 assert.equal(undo(b),true)
 assert.equal(snapshot(),initialState,label+' undo did not restore movement')
}
function compareCells(actual,want,label){
 if(actual.length!==want.length||want.some(i=>!actual.includes(i)))assert.deepEqual(actual.toSorted((a,b)=>a-b),want.toSorted((a,b)=>a-b),label)
}
function checkAim(b,tiles,u,list,label){
 const ref=aim(tiles,b.weather,b.units,u)
 let probes=0
 for(const m of list){
  const skill=moveInWeather(moves[m.name],b.weather)
  for(const j of slots){
   const expect=ref.canAim(m,j),t=b.tiles[j]
   const got=validTarget(b,u,skill,t)
   if(got!==expect)assert.equal(got,expect,label+' aim '+u.i+' to '+j+' '+m.name)
   probes++
   if(!expect)continue
   const actual=area(b,u,skill,t).map(c=>c.i)
   compareCells(actual,ref.cells(m,j),label+' area '+u.i+' to '+j+' '+m.name)
  }
 }
 return probes
}
// Use an equipped attack against independently selected legal and forbidden
// cells. Check both the public preview and the actual cast against the model.
function tryAttack(b,tiles,u,label){
 const ref=aim(tiles,b.weather,b.units,u)
 for(const name of u.moves){
  const m=rules[name]
  if(m.target!=='tile'||!m.r||m.delay||m.c>u.energy||m.p<=0)continue
  const legal=slots.filter(i=>ref.canAim(m,i))
  if(!legal.length)continue
  const bad=slots.find(i=>i!==u.i&&!ref.canAim(m,i))
  const state=JSON.stringify(b),skill=moves[name]
  assert.equal(preview(b,u,skill,b.tiles[bad]),undefined,label+' invalid preview')
  assert.equal(act(b,skill,bad),false,label+' invalid cast')
  const j=legal.find(k=>b.units.some(v=>v.side!==u.side&&v.i===k))??legal.at(-1)
  const want=ref.cells(m,j),p=preview(b,u,skill,b.tiles[j])
  assert.equal(JSON.stringify(b),state,label+' preview or refusal altered the battle')
  compareCells(p.cells,want,label+' preview '+name)
  assert.equal(act(b,skill,j),true,label+' committed '+name)
  const cast=b.events.find(e=>e.type==='cast'&&e.uid===u.uid&&e.name===name)
  assert.ok(cast,label+' missing cast '+name)
  compareCells(cast.cells,want,label+' committed '+name)
  return 1
 }
 return 0
}
const partners=ids.map(id=>{
 const m=createMon(id,25,0)
 const {mode,passive,types}=species[id]
 return {...m,...derive(m),mode,passive,types}
})
function allOrigins(b,tiles,label){
 // Exercise every usable square as an origin and every species as a mover.
 // Use an empty roster apart from the mover here. Occupied transit and
 // landing restrictions are exercised with both full teams in the same sky.
 const choices=slots.filter(i=>open(tiles[i]))
 assert.ok(choices.length>0&&choices.length<=partners.length)
 for(const [n,member] of partners.entries()){
  const u={...b.units[0],...member,hp:member.max,i:choices[n%choices.length],status:{}}
  checkWalk({...b,units:[u]},tiles,u,label,false)
 }
}
function run(def,sky,index,stock){
 const key=def.map.name+' ('+index+') '+sky
 const b=editorBattle(def,sky),u=active(b)
 const tiles=initial(def.map.tiles,sky)
 assert.equal(b.weather,sky)
 assert.equal(b.night,def.night)
 assert.deepEqual(b.tiles,tiles,key+' terrain on entry')
 assert.deepEqual(b.units.map(v=>v.id),def.teams.flat(),key+' teams')
 assert.equal(new Set(b.units.map(v=>v.i)).size,12,key+' deployment')
 for(const [side,starts] of def.map.starts.entries()){
  const placed=b.units.filter(v=>v.side===side)
  assert.deepEqual(placed.slice(0,starts.length).map(v=>v.i),starts,key+' ordered spawns')
 }
 const k=skies.indexOf(sky)
 let selected
 for(const v of b.units){
  const best=checkWalk(b,tiles,v,key,true)
  if(v===u)selected=best
 }
 checkCommit(b,tiles,u,selected,key)
 if(stock||full)allOrigins(b,tiles,key)
 // All stock layouts use all moves under each sky. Rotate move ownership
 // of the geometry probes on generated fields in normal unit runs. The
 // release sweep expands these into every move in every sky on every field.
 const list=stock||full?catalogue:catalogue.filter((m,n)=>(n+index)%6===k)
 const probes=checkAim(b,tiles,b.units[(index+k)%12],list,key)
 return {probes,casts:tryAttack(b,tiles,u,key)}
}

for(const [n,map] of maps.entries())test('Built-in terrain '+n+' · '+map.name+' · six skies and 151 movers',t=>{
 const def=template(-1)
 def.map={starts:[[],[]],...map}
 def.teams=teams
 roundtrip(def)
 let probes=0,casts=0
 for(const sky of skies){
  const r=run(def,sky,n,true)
  probes+=r.probes
  casts+=r.casts
 }
 assert.equal(probes,192*88*6)
 assert.ok(casts>0,'no live cast on '+map.name)
 t.diagnostic('terrain '+n+' '+probes+' probes')
})
for(const file of [false,true])test(file?'Imported terrain · 420 combinations on all 88 cells':'Workshop terrain · 274 brush combinations on all 88 cells',t=>{
 const variants=file?imported:paintable
 const footprints=slots.map(()=>new Set()),seams=new Set(),heights=new Set(),cover=new Set()
 let probes=0,casts=0
 for(let index=0;index<variants.length;index++){
  const def=generated(index,file),tiles=def.map.tiles
  for(const t of tiles){
   footprints[t.i].add(t.kind+'/'+t.h+'/'+t.prop)
   for(const i of around[t.i]){
    seams.add(t.kind+'/'+tiles[i].kind)
    heights.add(t.h+'/'+tiles[i].h)
    cover.add(t.prop+'/'+tiles[i].prop)
   }
  }
  for(const sky of skies){
   const r=run(def,sky,index,false)
   probes+=r.probes
   casts+=r.casts
  }
 }
 const expected=file?420:274
 assert.equal(variants.length,expected)
 for(const seen of footprints)assert.equal(seen.size,expected)
 // Only one void exists in each painted board. Consecutive gaps have a
 // separate crossing fixture. Imported files can store more than one.
 assert.deepEqual([seams.size,heights.size,cover.size],[file?144:143,49,25])
 assert.equal(probes,expected*192*88*(full?6:1))
 assert.ok(casts>=expected,'insufficient successful live casts '+casts)
 t.diagnostic('terrain '+(file?'imported':'painted')+' '+probes+' probes')
})
