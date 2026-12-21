// Live field actions on edited and reloaded boards, with fixed inputs either
// side of the relevant threshold. Only the clock, health and setup hazards
// are arranged for a boundary. The real game spends the move and runs turns.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moves} from '../src/rules.js'
import {setup,customBattle} from '../src/challenges.js'
import {createMon,getLearn} from '../src/roster.js'
import {active,actions,act,wait,undo,move,movement,exposure,terrainCost,changeWeather,lightningArea,
 area,validTarget,timeline,los,projectLanding,projectedTurn} from '../src/combat.js'
import {preview,routeInfo,targetPoints,incoming,orderImpact} from '../src/planning.js'
import {aimHUD} from '../src/tactical-ui.js'
import {dex,ids,skies,rules} from './contract/reference.mjs'
import {damage} from './pair-arithmetic.mjs'
import {initial,walking,profile,hazards,conducted} from './terrain-reference.mjs'
import {editor,paint,roundtrip} from './terrain-fields.mjs'

function match(id,name,{sky='Clear',enemy=143,from=48,to=86,board=[],observer=19}={}){
 const d=editor([id,observer],[enemy],[[from,0],[to]])
 d.weather=sky
 for(const args of board)paint(d,...args)
 const def=roundtrip(d)
 const mon=createMon(id,50,0)
 if(name){
  assert.ok(getLearn(mon).includes(name),id+' cannot learn '+name)
  mon.moves=[name,...mon.moves.filter(k=>k!==name).slice(0,3)]
 }
 const opts={...setup('skirmish','Standard',def.map),level:50,edit:true,teams:d.teams,
  weather:sky,custom:{'0-0':mon}}
 const b=customBattle(opts),[u,g,v]=b.units
 assert.deepEqual(b.units.map(x=>x.i),[from,0,to])
 Object.assign(b,{cur:u.uid,time:0,round:1,nextRound:105,events:[],log:[],casts:[]})
 for(const a of b.units)Object.assign(a,{at:a===u?0:a===g?10:80,turns:Number(a===u),hp:a.max,status:{}})
 const m=name&&actions(u,b).find(k=>k.name===name)
 if(name)assert.ok(m,'equipped '+name)
 return {b,u,g,v,m}
}
function cast({b,u,m},i){
 const before=JSON.stringify(b)
 const p=preview(b,u,m,b.tiles[i])
 assert.ok(p,m.name+' preview')
 assert.equal(JSON.stringify(b),before,m.name+' preview spent resources')
 assert.equal(act(b,m,i),true,m.name+' to '+i)
 return p
}
function advance(b){
 const next=b.round+1
 for(let turns=0;b.round<next&&turns<36;turns++)assert.ok(wait(b,false),'pass to round '+next)
 assert.equal(b.round,next)
}

test('Vines exactly on a sight line allow Hyper Beam. One level higher blocks preview and cast',()=>{
 // Six tiles downhill, the beam from a height-5 shelf to a height-2
 // target is 3.6 levels high one tile short of Snorlax. In floating
 // point this used to become 3.5999999999999996 and reject the shot.
 for(const left of [true,false])for(const h of [0,1,2]){
  const [from,to,wall]=left?[21,15,16]:[15,21,20]
  const {b,u,v,m}=match(101,'Hyper Beam',{from,to,board:[[from,'grass',5],[to,'grass',2],[wall,'grass',h,'vines']]})
  const hit=h<=1,t=b.tiles[to],before=JSON.stringify(b)
  const loss=damage(rules['Hyper Beam'],u,v,'Clear',{angle:left?'Rear':'Front',high:3}).power
  assert.equal(los(b,b.tiles[from],t,u,m),hit,'sight at '+h)
  assert.equal(validTarget(b,u,m,t),hit)
  assert.equal(!!preview(b,u,m,t),hit)
  assert.equal(JSON.stringify(b),before)
  assert.equal(act(b,m,to),hit,'cast at '+h)
  if(hit)assert.equal(v.hp,v.max-loss,'Hyper Beam damage')
  else assert.equal(JSON.stringify(b),before,'blocked shot spent resources')
 }
})

test('Every species takes exact Sandstorm and marked lightning damage, healing or ability changes',()=>{
 const counts={sand:0,bolt:0,heal:0,rod:0}
 for(const id of ids)for(const sky of ['Sandstorm','Thunder']){
  const {b,u}=match(id,null,{sky})
  b.nextRound=1
  u.hp=u.max-60
  const hp=u.hp,{passive,types}=dex[id]
  const sand=sky==='Sandstorm',rod=!sand&&passive==='Lightning Rod',heal=!sand&&passive==='Volt Absorb'
  if(!sand)b.lightning=u.i
  const immune=passive==='Magic Guard'||(sand?passive==='Sand Veil'||types.some(k=>['Ground','Rock','Steel'].includes(k)):types.includes('Ground'))
  const loss=heal?-Math.min(60,Math.floor(u.max/4)):immune||rod?0:sand?4:12
  if(loss>0)counts[sand?'sand':'bolt']++
  if(heal)counts.heal++
  if(rod)counts.rod++
  if(!sand){
   const order=incoming(b).find(e=>e.name==='Lightning')
   const predicted=orderImpact(b,order).hits.find(r=>r.uid===u.uid)
   assert.equal(predicted.damage,loss,'lightning order '+id)
  }
  advance(b)
  assert.equal(u.hp,hp-loss,sky+' HP '+id)
  assert.equal(u.stages?.spAttack||0,Number(rod),sky+' stage '+id)
 }
 assert.ok(counts.sand>100&&counts.bolt>100&&counts.rod===4&&counts.heal===1)
 // All native Sand Veil users already have Ground immunity. Isolate the
 // ability so removing its own protection cannot hide behind typing.
 const {b,u}=match(27,null,{sky:'Sandstorm'})
 u.types=['Normal']
 b.nextRound=1
 advance(b)
 assert.equal(u.hp,u.max,'Sand Veil without Ground immunity')
})

test('Weather moves apply all 30 transitions, including immediate thaw state and extinguishing',()=>{
 const spells=[[4,'Sunny Day','Sun'],[7,'Rain Dance','Rain'],[87,'Hail','Snow'],
  [25,'Storm Call','Thunder'],[27,'Sandstorm','Sandstorm']]
 for(const sky of skies)for(const [id,name,end] of spells){
  const f=match(id,name,{sky,board:[[21,'water',0],[22,'marsh',2],[23,'wood',1],[24,'ice',3]]})
  const {b,u}=f
  if(sky!=='Rain')b.tiles[23].burn=2
  const want=initial(b.tiles,end)
  if(end==='Rain')delete want[23].burn
  const p=cast(f,u.i)
  assert.equal(b.weather,end,name+' in '+sky)
  if(end!==sky)assert.equal(p.weather,end)
  assert.deepEqual(b.tiles,want,name+' initial terrain in '+sky)
  if(end==='Thunder')assert.ok(Number.isInteger(b.lightning)&&!['wood','bridge','void'].includes(b.tiles[b.lightning].kind))
  else assert.equal(b.lightning,null)
 }
})

test('Snow freezes both kinds of water for three rounds, refreezes, then restores their original beds',()=>{
 const {b}=match(25,null,{sky:'Snow',board:[[22,'water',1],[23,'marsh',0],[24,'ice',1]]})
 const stages=()=>b.tiles.slice(22,25).map(t=>[t.kind,t.ice||0,t.thaw||''])
 for(const n of [3,2,1,2]){
  assert.deepEqual(stages(),[['ice',n,'water'],['ice',n,'marsh'],['ice',0,'']],'ice timer '+n)
  if(b.round===4)break
  advance(b)
 }
 changeWeather(b,'Clear')
 advance(b)
 assert.equal(b.tiles[22].ice,1)
 advance(b)
 assert.deepEqual(stages(),[['water',0,''],['marsh',0,''],['ice',0,'']])
})

test('Surf floods low ground, never bridges or covered squares, and the sun drains two rounds at a time',()=>{
 for(const sky of ['Clear','Sun','Rain','Snow']){
  const f=match(7,'Surf',{sky,board:[[50,'sand',1],[39,'wood',1],[51,'bridge',1],[61,'grass',0,'rock'],[49,'road',1],[38,'stone',0]]})
  const {b}=f
  b.tiles[50].cloud=2
  if(sky!=='Rain')b.tiles[50].burn=2
  const p=cast(f,50)
  assert.deepEqual(p.changes.flood.toSorted((a,b)=>a-b),[38,49,50])
  assert.deepEqual(p.changes.wash,[50])
  if(sky!=='Rain')assert.deepEqual(p.changes.douse,[50])
  const t=b.tiles[50]
  assert.deepEqual([t.kind,t.dry,t.flood,t.cloud,t.burn],['water','sand',4,undefined,undefined])
  assert.deepEqual([b.tiles[39].kind,b.tiles[51].kind,b.tiles[61].kind,b.tiles[61].prop],['wood','bridge','grass','rock'])
  if(sky==='Snow'){
   advance(b)
   assert.deepEqual([t.kind,t.flood,t.ice],['ice',3,2])
   changeWeather(b,'Clear')
   advance(b)
   assert.deepEqual([t.kind,t.flood,t.ice],['ice',3,1])
  }
  for(const n of sky==='Sun'?[2,0]:sky==='Snow'?[2,1,0]:[3,2,1,0]){
   advance(b)
   assert.equal(t.flood,n||undefined,sky+' flood timer')
   assert.equal(t.kind,n?'water':'sand')
   assert.equal(t.dry,n?'sand':undefined)
  }
  assert.equal(b.tiles[49].kind,'road')
  assert.equal(b.tiles[38].kind,'stone')
 }
})

test('Sun spreads fire only once per round. Rain prevents ignition and can save a burning wooden bridge',()=>{
 for(const sky of skies){
  const f=match(4,'Ember',{sky,board:[[48,'grass',6],[50,'wood',1],[39,'stone',1],[51,'stone',1],[61,'stone',1],[49,'grass',1,'tree']]})
  const {b}=f
  // Approach from above the tree. The branch below checks a single
  // eligible neighbor, so the spread destination does not depend on RNG.
  const t=b.tiles[50],p=cast(f,50)
  const fire=sky==='Rain'?0:sky==='Sun'?4:3
  assert.equal(t.burn||0,fire,sky+' ignition')
  assert.deepEqual(p.changes.ignite??[],fire?[50]:[])
  if(sky==='Sun'){
   const seed=b.seed
   advance(b)
   assert.equal(t.burn,3)
   assert.equal(b.tiles[49].burn,2,'sun spread')
   assert.equal(b.tiles[49].prop,'','tree consumed')
   assert.equal(b.tiles[48].burn,undefined,'no chain spread in one round')
   assert.notEqual(b.seed,seed)
   changeWeather(b,'Rain')
   for(let n=0;n<4;n++)advance(b)
   assert.equal(t.kind,'wood')
   assert.ok(!b.tiles.some(t=>t.burn))
  }
  if(sky==='Clear'){
   for(let n=0;n<3;n++)advance(b)
   assert.deepEqual([t.kind,t.h,t.burn],['water',0,undefined])
  }
 }
})

test('All movement modes price stacking terrain, binding and snare and avoid illegal stops',()=>{
 const board=[[49,'sand',1],[50,'marsh',1],[51,'snow',1],[37,'lava',1],[59,'water',1],
  [47,'void',0],[46,'void',0],[36,'grass',5],[38,'stone',1,'wall'],[60,'grass',6,'vines']]
 for(const id of [1,4,7,16,19,27,35,94,109,124,137])for(const sky of skies){
  const {b,u}=match(id,null,{sky,board})
  u.hp=Math.floor((u.max-1)/2)
  for(const status of [{},{bind:1},{snare:1},{ingrain:1},{grounded:1}]){
   u.status=status
   const key=id+' '+sky+' '+JSON.stringify(status)
   const {best,rates,price}=walking(b.tiles,sky,b.units,u)
   const paths=movement(b,u)
   for(const [i] of board)assert.equal(terrainCost(b,u,b.tiles[i]),rates[i],key+' step '+i)
   assert.deepEqual([...paths.keys()].sort((a,b)=>a-b),[...best.keys()].sort((a,b)=>a-b),key+' movement')
   for(const [i,path] of paths)assert.equal(price(path),best.get(i),key+' path to '+i)
  }
 }
})

test('Landing on simultaneous hazards checks immunity, Boots, water cures, KO thresholds and Undo',()=>{
 for(const id of [4,7,16,19,27,35,81,94,109,124,137])for(const kind of ['grass','water','marsh','lava']){
  const {b,u}=match(id,null,{board:[[49,kind,1]]})
  const t=b.tiles[49]
  t.cloud=2
  if(kind==='grass')t.burn=1
  for(const grounded of [false,true])for(const item of ['','Heavy-Duty Boots']){
   u.held=item
   u.status={...(grounded?{grounded:2}:{}),...(['marsh','water'].includes(kind)?{burn:2}:{})}
   const key=id+' '+kind+' '+grounded+' '+item
   const want=hazards(profile(u),t,u.max,item)
   assert.deepEqual(exposure(b,u,t),want,key+' exposure')
   const oldHP=u.hp,oldStatus={...u.status},before=JSON.stringify(b)
   const route=routeInfo(b,u,t,[49],[]),plan=projectLanding(b,u,t)
   assert.equal(route.hp,oldHP-want.scorch,key+' projected HP')
   assert.equal(route.poison,want.poison,key+' projected poison')
   assert.equal(JSON.stringify(b),before)
   assert.equal(move(b,49),true)
   assert.equal(u.hp,oldHP-want.scorch,key+' landing HP')
   assert.equal(u.status.poison,want.poison?2:undefined,key+' cloud')
   assert.equal(u.status.burn,want.wet?undefined:oldStatus.burn,key+' water cure')
   assert.deepEqual(plan.arriving.status,u.status)
   assert.equal(plan.arriving.hp,u.hp)
   assert.ok(undo(b))
   assert.deepEqual([u.hp,u.i,u.status,u.held],[oldHP,48,oldStatus,item])
  }
 }
 for(const extra of [0,1]){
  const {b,u}=match(137,null,{board:[[49,'lava',1]]})
  u.hp=Math.ceil(u.max*3/25)+extra
  const r=routeInfo(b,u,b.tiles[49],[49],[])
  assert.deepEqual([r.hp,r.fatal],[extra,!extra])
  assert.ok(move(b,49))
  assert.equal(u.hp,extra)
  assert.equal(undo(b),!!extra)
 }
})

test('Fault line cuts a trench only on exposed ground and floods it from a high enough wet neighbor',()=>{
 for(const kind of ['stone','sand','bridge','wood'])for(const wet of ['water','marsh'])for(const level of [0,1,2]){
  const f=match(27,'Fault line',{board:[[49,kind,2],[38,wet,level]]})
  const {b}=f
  const p=cast(f,49)
  const protectedTile=kind==='bridge'||kind==='wood',flood=!protectedTile&&level>=1
  const t=b.tiles[49],key=kind+' next to '+wet+' '+level
  assert.equal(t.h,protectedTile?2:1,key+' trench')
  assert.equal(t.kind,flood?'water':kind,key+' flooding')
  assert.equal(t.flood,flood?4:undefined)
  assert.deepEqual(p.changes.trench||[],protectedTile?[]:[49])
  assert.deepEqual(p.changes.flood||[],flood?[49]:[])
 }
})

test('A push climbs one level, stops at two, and charges five HP per level for a drop of at least two',()=>{
 for(const delta of [-3,-2,-1,0,1,2])for(const enemy of [143,16,109]){
  const f=match(4,'Tackle',{enemy,to:49,board:[[48,'grass',3],[49,'grass',3],[50,'grass',3+delta]]})
  const {u,v}=f,canFly=enemy!==143
  const fall=!canFly&&delta<=-2?-5*delta:0
  const loss=damage(rules.Tackle,u,v,'Clear',{adjacent:true}).power
  const hp=v.max-loss-fall
  assert.ok(hp>0)
  const r=cast(f,49).rows.find(r=>r.uid===v.uid)
  const dest=delta>1?49:50
  assert.equal(v.i,dest,'uphill push '+delta)
  assert.equal(v.hp,hp,'fall damage '+enemy+' '+delta)
  assert.equal(r.hp,hp)
  assert.equal(r.landing,dest===49?null:dest)
 }
})

test('Walls, vines and poison clouds expire on their exact round. Permanent cover stays put',()=>{
 for(const [id,name,prop,n] of [[74,'Rock Wall','wall',4],[1,'Vine Wall','vines',4],[1,'Sludge Bomb','',3]]){
  const f=match(id,name,{board:[[52,'stone',1,'wall']]})
  const t=f.b.tiles[50],p=cast(f,50)
  assert.ok(p.changes[prop||'poison'].includes(50))
  for(let rounds=n;rounds>=0;rounds--){
   assert.equal(t.prop,rounds?prop:'',name+' cover')
   assert.equal(prop?t.duration:t.cloud,rounds||undefined,name+' lifetime')
   assert.equal(f.b.tiles[52].prop,'wall')
   if(rounds)advance(f.b)
  }
 }
})

test('Line, cone, lightning and chain use independent footprints across cover and broken water',()=>{
 const f=match(25,'Swift',{board:[[49,'water',0],[50,'marsh',0],[51,'grass',1],[52,'water',0],[60,'marsh',0],[61,'ice',0]]})
 const {b,u}=f
 assert.deepEqual(area(b,u,moves.Swift,b.tiles[51]).map(t=>t.i).sort((a,b)=>a-b),[39,40,49,50,51,61,62])
 const expect=conducted(b.tiles,[49])
 assert.deepEqual(expect.toSorted((a,b)=>a-b),[49,50,60])
 assert.deepEqual(area(b,u,moves['Thunder Shock'],b.tiles[49]).map(t=>t.i).sort((a,b)=>a-b),[49,50,60])
 changeWeather(b,'Thunder')
 b.lightning=49
 assert.deepEqual(lightningArea(b,true).map(t=>t.i).sort((a,b)=>a-b),[49,50,60])
 changeWeather(b,'Snow')
 assert.deepEqual(area(b,u,moves['Thunder Shock'],b.tiles[49]).map(t=>t.i),[49])
 assert.deepEqual(area(b,u,moves['Ice Beam'],b.tiles[51]).map(t=>t.i).sort((a,b)=>a-b),[49,50,51])
 const chain=match(25,'Thunderbolt',{to:52})
 assert.deepEqual(area(chain.b,chain.u,chain.m,chain.b.tiles[49]).map(t=>t.i),[49])
 assert.deepEqual(area(chain.b,chain.u,chain.m,chain.b.tiles[50]).map(t=>t.i),[50,52])
})

test('Weather limits range before the downhill bonus. Keen Eye bypasses both caps',()=>{
 for(const sky of skies)for(const id of [101,18])for(const ledge of [1,2]){
  const {b,u,m}=match(id,'Hyper Beam',{sky,from:45,board:[[45,'grass',1+ledge]]})
  const reach=(id===18?5:({Snow:4,Sandstorm:3})[sky]??5)+Number(ledge===2)
  for(let d=1;d<=7;d++){
   assert.equal(validTarget(b,u,m,b.tiles[45+d]),d<=reach,sky+' reach '+id+' +'+ledge+' at '+d)
  }
 }
})

test('A wooden crossing conducts only if it burns through before the marked strike',()=>{
 for(const fire of [1,2]){
  const {b,u}=match(25,null,{sky:'Thunder',board:[[48,'water',0],[49,'wood',1],[50,'marsh',0]]})
  b.tiles[49].burn=fire
  b.lightning=50
  b.nextRound=1
  const state=JSON.stringify(b),hit=fire===1
  assert.deepEqual(lightningArea(b).map(t=>t.i),[50])
  assert.deepEqual(lightningArea(b,true).map(t=>t.i),hit?[50,49,48]:[50],'bridge conduction')
  assert.equal(JSON.stringify(b),state)
  advance(b)
  assert.equal(u.hp,u.max-(hit?12:0))
 }
})

// Six ticks to the boundary, before either remaining opponent can act.
// Keep a second ally alive so the order can be inspected after a knockout.
function boundary(f,hp){
 const {b,u,g,v}=f
 b.time=u.at=99
 g.at=126
 v.at=128
 u.hp=hp
 if(b.weather==='Thunder')b.lightning=u.i
}
function readTurn({b,u,m},i){
 const t=b.tiles[i],before=JSON.stringify(b),p=preview(b,u,m,t)
 const points=targetPoints(b,u,m)
 const optionsInRange=[...points.keys()].map(uid=>b.units.find(v=>v.uid===uid))
 const html=aimHUD({b,skill:m,target:i,points,optionsInRange},t,p)
 const panel=html.match(/<div class="turn-cost">([\s\S]*?)<\/div>/)?.[1]
 assert.ok(panel,'turn forecast')
 assert.equal(JSON.stringify(b),before,'forecast consumed a turn, weather roll or healing')
 return panel
}
test('Known weather KOs warn at the impact tick. Wishes heal before a tied strike but not after it',()=>{
 for(const [sky,source,loss] of [['Sandstorm','Sandstorm',4],['Thunder','Lightning',12]]){
  for(const [hp,wish] of [[1,0],[loss,0],[loss+1,0],[1,104],[1,105],[1,106]]){
   const f=match(25,'Swift',{sky})
   const {b,u,g}=f
   boundary(f,hp)
   if(wish)b.wishes=[{uid:g.uid,at:wish,i:u.i,hp:loss}]
   const survives=hp>loss||!!wish&&wish<=105
   const key=sky+' HP '+hp+' Wish '+wish
   const panel=readTurn(f,49)
   if(survives)assert.doesNotMatch(panel,/knock you out|will faint/,key)
   else{
    assert.ok(panel.includes(source+' could knock you out'),key+' missing weather warning')
    assert.ok(panel.includes('will faint in 6 ticks'),key+' wrong impact time')
    assert.doesNotMatch(panel,/Ready in|Go again|before you/,key)
   }
   const faints=[]
   const field=projectedTurn(b,f.m,b.tiles[49])
   const order=timeline(field,24,u.uid,{faints})
   assert.equal(order.filter(q=>q.uid===u.uid&&q.tick>0).length,Number(survives),key)
   assert.deepEqual(faints.filter(q=>q.uid===u.uid),survives?[]:[{uid:u.uid,tick:6,source}],key)
   assert.ok(act(b,f.m,49))
   assert.equal(u.hp,survives?1:0,key+' live impact')
   for(let k=0;k<10&&u.hp&&active(b)!==u;k++)assert.ok(wait(b,false))
   assert.equal(active(b)===u,survives,key+' next activation')
  }
 }
})

test('A safe partner, a weather change and an unannounced lightning roll do not show false KO warnings',()=>{
 for(const [id,sky,name] of [[35,'Sandstorm','Swift'],[81,'Sandstorm','Swift'],[7,'Thunder','Rain Dance'],[25,'Clear','Storm Call']]){
  const f=match(id,name,{sky})
  const {b,u,m}=f
  boundary(f,1)
  // This seed chooses the occupied tile 48 on a fresh Storm Call. Its
  // identity must stay private until the player has committed the action.
  if(name==='Storm Call')b.seed=799
  const target=m.r?49:u.i
  const panel=readTurn(f,target)
  assert.doesNotMatch(panel,/knock you out|will faint/,id+' '+name)
  assert.ok(act(b,m,target))
  assert.equal(u.hp,name==='Storm Call'?0:1,name+' committed HP')
 }
})
