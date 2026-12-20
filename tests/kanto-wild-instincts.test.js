import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {alive,where,active,wait,movement,exposure,gap,validTarget,flank} from '../src/combat.js'
import {moves} from '../src/rules.js'
import {species} from '../src/roster.js'
import {plan} from '../src/ai.js'
import {wildIntent} from '../src/strategy.js'
import {wildUtility,openAfterWall} from '../src/kanto/wild-tactics.js'
import {strictAction} from './battle-runner.mjs'
function habitat(id,positions=[45,49],options={}){
 const {marks=[25],pack=[id],difficulty='Standard',level=5,weather='Clear'}=options
 const f=field({team:marks,enemy:pack,difficulty,wild:true,level,weather,mode:'Expedition'})
 const {b,v}=f
 b.cur=v.uid;b.mode='Expedition'
 for(const [i,u] of b.units.entries()){
  u.i=positions[i]??u.i;u.den=u.i;u.at=u===v?0:72+u.uid;u.turns=u===v?1:0
  if(u.side)u.wild=true
 }
 return f
}
const intentOf=(b,u)=>wildIntent(b,u,alive(b).filter(v=>v.side),alive(b).filter(v=>!v.side))

const weakened=v=>v.hp=Math.ceil(v.max*.27)
const bands=['Relaxed','Standard','Expert']
const turnsFor=(b,v,n)=>{
 const turns=[]
 for(let i=0;i<80&&v.hp&&!b.end&&turns.length<n;i++){
  const x=active(b)
  if(!x.side){wait(b);continue}
  const a=plan(b)
  if(x===v)turns.push(a)
  strictAction(b,a)
 }
 return turns
}
test('Across all 151 species, solo and paired, both opening and follow-up decisions are legal at all difficulties',()=>{
 const styles=new Set()
 let repeated=0
 for(const difficulty of bands)for(const pack of [[],[19]])for(let id=1;id<=151;id++){
  const {b,v}=habitat(id,[46,49,48],{difficulty,pack:[id,...pack]})
  const turns=turnsFor(b,v,2)
  assert.ok(turns.length,difficulty+' #'+id)
  if(turns.length>1){
   styles.add(species[id].style)
   repeated++
  }
 }
 assert.ok(repeated>700)
 assert.deepEqual([...styles].sort(),['ambush','hunter','keeper','pack','parent','timid'])
})
test('A pack focuses pressure, a Hunter singles out a weak partner, and only a Protector covers a ward',()=>{
 for(const id of [21,83]){
  const {b,v,g,w}=habitat(id,[46,26,49,38],{marks:[25,25],pack:[id,19]})
  g.hp=Math.ceil(g.max*.40)
  assert.equal(intentOf(b,v).focus,g)
  if(id===21)assert.equal(intentOf(b,w).focus,g)
  assert.equal(intentOf(b,v).ward,undefined)
  const a=plan(b)
  assert.equal(a.target,26)
  strictAction(b,a)
  assert.ok(g.hp<Math.ceil(g.max*.40))
 }
 const {b,v,w}=habitat(113,[12,49,48],{pack:[113,19]})
 assert.equal(intentOf(b,v).ward,undefined)
 w.hp=6
 assert.equal(intentOf(b,v).ward,w)
 const a=plan(b)
 assert.equal(a.target,w.i)
 strictAction(b,a)
 assert.ok(w.hp>6)
})
test('A captured companion leaves the group. The survivor reacts once and then re-evaluates',()=>{
 for(const id of [74,13,113]){
  const {b,v,w}=habitat(id,[45,49,48],{pack:[id,19]})
  const was=intentOf(b,v)
  assert.equal(was.missing,false)
  w.left=true;w.captured=true;w.hp=0;b.captured.push(w.uid)
  const now=intentOf(b,v)
  assert.ok(now.missing)
  assert.equal(now.companions.length,0)
  assert.equal(now.ward,undefined)
  if(id===13)assert.equal(now.retreat,true)
  strictAction(b,plan(b))
  assert.equal(intentOf(b,v).missing,false)
 }
})
test('A provoked keeper leaves home. A wounded ranged attacker gains distance while firing',()=>{
 const {b,v}=habitat(68,[0,49])
 assert.equal(intentOf(b,v).provoked,false)
 v.hp-=15
 assert.equal(intentOf(b,v).provoked,true)
 const chase=turnsFor(b,v,4)
 assert.ok(chase[0].i!==49)
 assert.ok(chase.some(a=>a.m?.p>0))
 const f=habitat(54,[46,49])
 weakened(f.v)
 const shot=plan(f.b)
 assert.ok(shot.m.p>0)
 assert.ok(gap(f.b,f.v,f.u,f.b.tiles[shot.i])>gap(f.b,f.v,f.u))
 strictAction(f.b,shot)
})
test('A shared sleep buys a real missed turn. The pack avoids redundant status and can still take a decisive knockout',()=>{
 for(const difficulty of bands){
  const {b,u,v,w}=habitat(60,[45,49,48],{difficulty,pack:[60,129]})
  v.moves=['Hypnosis'];w.at=2
  const first=plan(b)
  assert.equal(first.m.name,'Hypnosis')
  strictAction(b,first)
  assert.ok(u.status.sleep)
  assert.equal(active(b),w)
  const before=u.hp
  const win=structuredClone(b);win.units[0].hp=1
  const finish=plan(win)
  assert.ok(finish.m?.p>0)
  strictAction(win,finish)
  assert.equal(win.end,'loss')
  const asleep=structuredClone(b);active(asleep).moves=['Hypnosis']
  assert.equal(plan(asleep).m,undefined)
  strictAction(b,plan(b))
  assert.equal(before,u.hp)
  assert.ok(b.log.some(line=>line.includes('is asleep')))
  assert.ok(u.status.alert)
  assert.notEqual(plan(b).m?.name,'Hypnosis')
 }
})
test('Warping to safety is temporary. A retreat avoids occupied, hazardous and isolated squares',()=>{
 for(const [id,name] of [[63,'Teleport'],[129,'Splash']]){
  const {b,u,v}=habitat(id,[48,49])
  weakened(v)
  const a=plan(b)
  assert.equal(a.m.name,name)
  const hazards=new Set([a.target])
  const different=wildUtility(b,v,a.m,intentOf(b,v),[u],hazards)
  assert.notEqual(different?.target,a.target)
  const all=new Set(b.tiles.map(t=>t.i))
  assert.equal(wildUtility(b,v,a.m,intentOf(b,v),[u],all),undefined)
  const prev=gap(b,u,v)
  strictAction(b,a)
  assert.equal(v.i,a.target)
  assert.ok(gap(b,u,v)>prev)
  assert.equal(intentOf(b,v).retreat,false)
  assert.ok(!exposure(b,v).scorch)
 }
})
test('A cornered Kadabra uses Teleport to flank beyond walking distance, then re-engages',()=>{
 const {b,u,v}=habitat(64,[45,49])
 v.status.snare=1;u.dir=1
 b.tiles[36].prop='tree';b.tiles[24].prop='tree';b.tiles[48].prop='rock'
 const a=plan(b)
 assert.equal(a.m?.name,'Teleport')
 assert.equal(movement(b,v).has(a.target),false)
 assert.notEqual(flank(where(b,u),u.dir,b.tiles[a.target]),'Front')
 strictAction(b,a)
 assert.equal(v.i,a.target)
 assert.ok(turnsFor(b,v,2).some(t=>t.m?.p>0))
})
test('Ferry saves a vulnerable partner, leaving two safe reachable positions. No healthy passenger is dragged away',()=>{
 const {b,u,v,w}=habitat(131,[46,49,48],{pack:[131,19]})
 assert.equal(wildUtility(b,v,moves.Ferry,intentOf(b,v),[u],new Set()),undefined)
 w.hp=10
 const d=gap(b,u,w),a=plan(b)
 assert.equal(a.m.name,'Ferry')
 assert.equal(a.passenger,w.uid)
 const before=movement(b,w,true)
 strictAction(b,a)
 assert.ok(gap(b,u,w)>=d+2&&before.has(w.i))
 assert.equal(gap(b,v,w),1)
 assert.ok(!exposure(b,w).scorch)
})
test('Geodude and Tangela block incoming ranged fire without sealing the last passage or repeating the wall',()=>{
 for(const [id,name] of [[74,'Rock Wall'],[114,'Vine Wall']])for(const difficulty of bands){
  const {b,u,v}=habitat(id,[45,49],{difficulty,marks:[4]})
  weakened(v)
  const a=plan(b),hit=moves.Ember
  assert.equal(a.m?.name,name)
  assert.ok(validTarget(b,u,hit,where(b,v)))
  assert.ok(openAfterWall(b,b.tiles[a.target]))
  strictAction(b,a)
  assert.equal(validTarget(b,u,hit,where(b,v)),false)
  assert.equal(wildUtility(b,v,a.m,intentOf(b,v),[u],new Set()),undefined)
  const locked=habitat(id,[45,49],{difficulty,marks:[4]})
  for(const t of locked.b.tiles)if(t.i<44||t.i>54)t.kind='void'
  weakened(locked.v)
  assert.equal(openAfterWall(locked.b,locked.b.tiles[48]),false)
  assert.notEqual(plan(locked.b).m?.name,name)
 }
})
test('Beneficial weather is usable even on Relaxed. Current and unfavorable weather are left alone',()=>{
 for(const difficulty of bands)for(const [id,name,arg] of [[37,'Sunny Day','Sun'],[120,'Rain Dance','Rain']]){
  const {b}=habitat(id,[0,49],{difficulty})
  const a=plan(b)
  assert.equal(a.m?.name,name)
  strictAction(b,a)
  assert.equal(b.weather,arg)
  const same=habitat(id,[0,49],{difficulty,weather:arg})
  assert.notEqual(plan(same.b).m?.name,name)
  const tied=habitat(id,[0,49],{difficulty,marks:[id]})
  assert.notEqual(plan(tied.b).m?.name,name)
 }
})
test('A blocked Pokémon may guard, wait to regain EP or cover a partner, with a readable action in each case',()=>{
 for(const energy of [0,6]){
  const {b,v}=habitat(68,[0,49])
  v.energy=Math.min(v.cap,energy);v.moved=true
  const a=plan(b)
  assert.equal(a.intent,'defend')
  assert.equal(a.m,undefined)
  strictAction(b,a)
  const signal=b.events.find(e=>e.type==='instinct')
  assert.match(signal.text,/Defending home/)
  assert.match(signal.text,energy?/Guard/:/\+2 EP/)
 }
 const {b,v,w}=habitat(9,[0,49,48],{pack:[9,19]})
 v.moved=true;v.energy=0;w.hp=11
 const a=plan(b)
 assert.equal(a.intent,'protect')
 assert.equal(a.ward,w.uid)
 strictAction(b,a)
 assert.match(b.events.find(e=>e.type==='instinct').text,/Covering Rattata/)
})

test('An ineffective ranged attack is no reason to waste a wall',()=>{
 const {b,u,v}=habitat(74,[45,49])
 u.moves=['Thunderbolt']
 weakened(v)
 assert.equal(wildUtility(b,v,moves['Rock Wall'],intentOf(b,v),[u],new Set()),undefined)
 assert.notEqual(plan(b).m?.name,'Rock Wall')
})
test('A wild group’s second attacker can hit a different foe or wait for sleep to resolve',()=>{
 for(const difficulty of bands){
  const {b,u,v}=habitat(92,[45,47,80],{difficulty,pack:[92,39]})
  u.at=4
  v.moves=['Lick','Acid Spray']
  u.status.sleep=1
  const a=plan(b)
  assert.equal(a.m,undefined)
  strictAction(b,a)
  assert.ok(u.status.alert)
 }
})
