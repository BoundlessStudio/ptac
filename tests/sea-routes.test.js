import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {ids} from '../src/roster.js'
import {board,wet,valid,near} from '../src/boards.js'
import {act,alive,area,battle,changeWeather,connected,movement,switchPlan,switchPokemon,terrainCost,validTarget} from '../src/combat.js'
import {moves} from '../src/rules.js'
import {climate,prepareExpedition,encounter} from '../src/campaign.js'
import {charmParty,fieldSave} from './kanto-fixtures.mjs'
import {visit,verify} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'

const fight=(map,team=[25,7,19,1,4,7],fieldLimit=3)=>battle({map,team,enemy:[7,19,4],fieldLimit,level:25,manual:true,wild:false})
const coasts=[
 [25,'r19',39,'bc277bf24f025469d4c6933f5123f3c5f99ec29c16e24aa050085aed3bd4a6d6'],
 // North rock at tile 2 now rests one step below the exit on tile 13.
 [26,'r20',31,'1cc4a1a821a05299080dd9f242240ff28b0c765736ebce9e46b57da93761f6d9']
]
for(const [map,place,count,footprint] of coasts){
 test(place+' keeps its relief, cover, two crossings and a separate channel for each exposed starter',()=>{
  const b=board(map)
  assert.deepEqual([b.w,b.h,b.region],[11,8,1])
  assert.equal(createHash('sha256').update(JSON.stringify(b.tiles.map(t=>[t.h,t.prop,t.kind==='void']))).digest('hex'),footprint)
  assert.equal(b.tiles.filter(wet).length,count)
  assert.ok(!b.tiles.some(t=>['snow','ice','marsh'].includes(t.kind)))
  const dry=new Set([b.tiles[47]])
  for(const t of dry){
   assert.ok(valid(t)&&!wet(t))
   for(const next of near(b,t))if(valid(next)&&!wet(next)&&Math.abs(next.h-t.h)<=1)dry.add(next)
  }
  assert.ok([...dry].some(t=>t.x>=7))
  assert.ok(dry.has(b.tiles[51]))
  const s=fight(map)
  for(const u of alive(s)){
   const t=s.tiles[u.i]
   if(wet(t))assert.equal(alive(s).filter(v=>v.side===u.side&&connected(s,t).has(s.tiles[v.i])).length,1)
  }
  assert.ok(restoreSave(fieldSave(s)))
  const [u,,,r]=s.units
  s.cur=u.uid
  const prev=u.i
  assert.ok(switchPlan(s,u,r))
  assert.ok(switchPokemon(s,r.uid))
  assert.ok(u.reserve&&!r.reserve&&r.i===prev)
  assert.ok(restoreSave(fieldSave(s)))
 })
 test(place+' lets every species deploy and take a legal step in either formation',()=>{
  for(const id of ids)for(const limit of [2,3]){
   const b=fight(map,[id,id,id,1,4,7],limit),units=alive(b)
   assert.equal(units.filter(u=>!u.side).length,limit)
   assert.equal(new Set(units.map(u=>u.i)).size,units.length)
   for(const u of units){
    assert.ok(valid(b.tiles[u.i]))
    assert.ok(movement(b,u).size>0,u.name+' at '+u.i)
   }
  }
 })
 test(place+' uses the same water for swimming, conduction, ice and weather as in an attack preview',()=>{
  for(const key of ['Thunder Shock','Ice Beam']){
   const b=fight(map,[key==='Ice Beam'?131:25,7,19]),[u,s,v,a,y]=b.units
   u.i=41;y.i=43;b.cur=u.uid
   u.moves=[key,...u.moves.filter(k=>k!==key).slice(0,3)]
   const t=b.tiles[a.i],m=moves[key],ah=a.hp,yh=y.hp
   assert.equal(t.i,42)
   assert.equal(terrainCost(b,v,t),2)
   assert.equal(terrainCost(b,s,t),1)
   assert.ok(validTarget(b,u,m,t))
   const spread=key==='Thunder Shock'
   assert.equal(area(b,u,m,t).includes(b.tiles[y.i]),spread)
   assert.ok(act(b,m,t.i))
   assert.ok(a.hp<ah)
   assert.equal(y.hp<yh,spread)
   assert.equal(t.kind,spread?'water':'ice')
   if(!spread)assert.equal(t.thaw,'water')
   changeWeather(b,'Snow')
   assert.equal(b.tiles.filter(wet).length,0)
   assert.equal(b.tiles.filter(q=>q.kind==='ice'&&q.thaw==='water').length,count)
  }
 })
 test(place+' forecasts match saved ocean expeditions, including weather from the islands',()=>{
  const c=charmParty(411)
  visit(c,place)
  const forecasts=new Set()
  for(let day=c.day,end=day+60;day<=end;day++)for(let hour=0;hour<24;hour+=4){
   Object.assign(c,{day,hour})
   const weather=climate(c)
   if(forecasts.has(weather))continue
   forecasts.add(weather)
   const q=prepareExpedition(c),ctx={expedition:q},b=encounter(c,ctx)
   assert.deepEqual([b.id,b.region,b.place,b.weather],[map,1,place,weather])
   assert.equal(b.tiles.filter(wet).length,count)
   verify(c,b,ctx)
  }
  assert.deepEqual(forecasts,new Set(['Clear','Sun','Rain','Thunder']))
 })
}
test('Seafoam keeps snow beyond the two ocean routes',()=>{
 const c=charmParty(411)
 visit(c,'seafoam')
 const q=prepareExpedition(c),ctx={expedition:q},b=encounter(c,ctx)
 assert.deepEqual([b.id,b.region],[27,5])
 assert.ok(b.tiles.some(t=>t.kind==='snow'))
 verify(c,b,ctx)
})
