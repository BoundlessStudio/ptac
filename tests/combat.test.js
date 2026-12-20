import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../src/combat.js'
import {moves,types,affinity,skies,moveInfo} from '../src/rules.js'
import {at,wet,valid,battlefields,board,near,dist} from '../src/boards.js'
import {template,validateMap,brush,readyForTest} from '../src/workshop.js'
import {species,ids,passives,createMon,derive,getLearn} from '../src/roster.js'
import {auto,plan} from '../src/ai.js'
const blank=(starts)=>Object.assign(template(-1).map,{starts})
const fixture=(allies=[25],foes=[4],starts=[[46],[49]],options={})=>E.battle({map:blank(starts),team:allies,enemy:foes,wild:false,...options})
function use(b,u,key,target){
 b.cur=u.uid
 if(!u.moves.includes(key))u.moves=[key,...u.moves.slice(0,3)]
 const success=E.act(b,moves[key],target)
 assert.equal(success,true,key+' to '+target+' by '+u.name)
}
test('All 151 roster records reference usable types, abilities, rig IDs and learnsets',()=>{
 assert.deepEqual(ids,Array.from({length:151},(_,i)=>i+1))
 assert.equal(types.length,18)
 assert.ok(Object.keys(moves).length>=150)
 const covered=new Set()
 for(const id of ids){
  const s=species[id]
  assert.ok(passives[s.passive],s.name)
  assert.ok(s.types.every(t=>types.includes(t)))
  assert.equal(s.classes,undefined);assert.equal(s.base.length,6)
  assert.ok(s.evolutions.every(([k])=>species[k]))
  const m=createMon(id)
  assert.equal(m.moves.length,Math.min(4,getLearn(m).length),s.name)
  assert.ok(m.moves.every(k=>moves[k].c>0),s.name)
  assert.deepEqual(E.actions(m).map(k=>k.name),m.moves,s.name)
  if(id===132)assert.deepEqual(getLearn(m),['Transform'])
  else assert.ok(getLearn(m).length>=3&&m.moves.some(k=>moves[k].p>0&&moves[k].c===1&&k!=='False Swipe'),s.name)
  for(const k of s.learn){assert.ok(moves[k],s.name+' · '+k);covered.add(k)}
 }
 for(const m of Object.values(moves)){
  assert.ok(covered.has(m.name),m.name+' cannot be learned')
  assert.ok(types.includes(m.type))
  assert.ok([m.r,m.c,m.p,m.delay].every(Number.isFinite))
  assert.ok(!moveInfo(m).includes('undefined'))
 }
})
test('A hit from any former Silence move leaves all four replies usable at full energy',()=>{
 for(const name of ['Sludge Bomb','Psychic','Shadow Ball','Dark Pulse','Dazzling Gleam']){
  // Muk is immune to the poison cloud left on the field by Sludge Bomb.
  const b=fixture([94],[89],[[46],[48]],{level:20}),[u,v]=b.units
  v.at=b.time+1;v.held='Lum Berry'
  const hp=v.hp,deck=v.moves.slice(),m=moves[name]
  assert.doesNotMatch(moveInfo(m),/silence/i)
  use(b,u,name,v.i)
  assert.ok(v.hp<hp&&v.hp>0,name)
  assert.equal(E.active(b),v)
  assert.deepEqual(v.status,{},name)
  assert.equal(v.held,'Lum Berry')
  assert.deepEqual(E.actions(v,b).filter(a=>E.affordable(v,a)).map(a=>a.name),deck)
  v.energy=0
  assert.ok(!E.actions(v,b).some(a=>E.affordable(v,a)))
 }
})
test('Both Refrain waves change the light and summon help without disabling moves or flooding the ring',()=>{
 for(const phase of [1,2]){
  const b=fixture([9],[151],[[49-phase],[49]],{objective:'boss',edict:'echo',night:phase===2})
  const [u,v]=b.units
  u.held='Lum Berry'
  v.phase=phase;v.hp=Math.floor(v.max*(phase===1?.66:.33))+1
  const after=E.projectImpact(b,u,moves.Bubble,b.tiles[v.i])
  const player=E.unit(after,u.uid),mew=E.unit(after,v.uid)
  assert.equal(mew.phase,phase+1)
  assert.ok(mew.status.veil&&after.units.some(a=>a.id===65&&a.side))
  assert.equal(after.night,!b.night)
  assert.equal(after.weather,'Rain')
  assert.equal(after.tiles[u.i].kind,b.tiles[u.i].kind)
  assert.deepEqual(player.status,u.status)
  assert.equal(player.held,u.held)
  assert.equal(player.hp,u.hp)
 }
})
test('Dual-type multipliers, immunities and height interact with facing and guard',()=>{
 assert.equal(affinity('Water',['Rock','Ground']),4)
 assert.equal(affinity('Normal',['Ghost']),0)
 assert.equal(affinity('Fairy',['Dark','Dragon']),4)
 assert.equal(affinity('Poison',['Steel']),0)
 assert.equal(affinity('Fire',['Fire','Water']),.25)
 const b=fixture([25],[7]),[u,v]=b.units,m=moves.Thunderbolt
 const front=E.forecast(b,u,m,v)
 assert.equal(front.angle,'Front');assert.equal(front.mult,2)
 v.dir=0
 const rear=E.forecast(b,u,m,v)
 assert.equal(rear.angle,'Rear');assert.ok(rear.power>front.power)
 b.tiles[u.i].h=4
 const high=E.forecast(b,u,m,v)
 assert.ok(high.power>rear.power)
 v.status.guard=1
 assert.ok(E.forecast(b,u,m,v).power<front.power)
})
test('Move, preview, undo and restore do not alter a future result',()=>{
 const b=fixture()
 assert.equal(E.active(b).name,'Pikachu')
 const u=E.active(b),before=structuredClone(u)
 const log=[...b.log]
 b.tiles[47].burn=2
 assert.equal(E.move(b,47),true);assert.ok(u.hp<before.hp)
 assert.equal(E.move(b,48),false)
 const loaded=JSON.parse(JSON.stringify(b))
 assert.equal(E.undo(loaded),true)
 const after=E.active(loaded)
 assert.equal(after.i,before.i);assert.equal(after.hp,before.hp)
 assert.deepEqual(loaded.log,log)
 assert.equal(E.undo(loaded),false)
})
test('The river combination works through terrain state and does not mutate a different battle',()=>{
 const b=fixture([9,25,131,4,6],[3,7,58],[[46,35,68,69,12],[51,60,52]])
 const [blastoise,pika,lapras,passenger,dragon,plant,target]=b.units
 for(const id of [47,48,49,59])b.tiles[id].h=0
 b.tiles[60].kind='water';b.tiles[60].h=0
 b.tiles[48].burn=3;b.tiles[48].cloud=3
 use(b,blastoise,'Surf',48)
 for(const i of [47,48,49,59])assert.ok(wet(b.tiles[i]),'flood at '+i)
 assert.ok(!b.tiles[48].burn&&!b.tiles[48].cloud)
 const hp=target.hp
 const tiles=E.area(b,pika,moves['Thunder Shock'],b.tiles[47])
 assert.ok(tiles.some(t=>t.i===60))
 const pred=E.forecast(b,pika,moves['Thunder Shock'],target)
 use(b,pika,'Thunder Shock',47)
 assert.equal(target.hp,Math.max(0,hp-pred.power))
 assert.equal(E.ferryPlan(b,lapras,b.tiles[73]).ally.uid,passenger.uid)
 use(b,lapras,'Ferry',73)
 assert.equal(lapras.i,73);assert.equal(dist(E.where(b,lapras),E.where(b,passenger)),1)
 b.tiles[13].prop='tree';b.tiles[14].kind='void'
 assert.equal(E.skyborn(dragon),true)
 assert.ok(E.movement(b,dragon).has(15))
 use(b,plant,'Vine Wall',50)
 assert.equal(b.tiles[50].prop,'vines');assert.ok(!E.movement(b,plant).has(50))
 assert.ok(!valid(b.tiles[50]));assert.equal(blank().tiles[50].prop,'')
})
test('Ferry accepts a selected passenger and will not cast from an empty bank',()=>{
 const b=fixture([131,25,133],[6],[[46,45,35],[53]]),[u,a,v]=b.units
 b.cur=u.uid
 assert.ok(E.act(b,moves.Ferry,51,v.uid))
 assert.equal(a.i,45);assert.equal(dist(E.where(b,u),E.where(b,v)),1)
 const alone=fixture([131],[6]),[rider]=alone.units
 assert.ok(!E.validTarget(alone,rider,moves.Ferry,alone.tiles[48]))
})
test('Fire, ice, poison, trenches and barriers change the same tiles',()=>{
 const b=fixture([4,131,9,50],[88,1,68],[[46,35,36,57],[51,40,61]])
 const [fire,frost,tide,mole,toxic,plant,fighter]=b.units
 use(b,fire,'Ember',48);assert.ok(b.tiles[48].burn)
 b.tiles[48].h=0
 use(b,tide,'Water Gun',48);assert.ok(!b.tiles[48].burn);assert.ok(wet(b.tiles[48]))
 use(b,frost,'Ice Beam',48);assert.equal(b.tiles[48].kind,'ice')
 use(b,toxic,'Sludge Bomb',49);assert.ok(b.tiles[49].cloud)
 use(b,plant,'Vine Wall',50);assert.equal(b.tiles[50].prop,'vines')
 use(b,fighter,'Rock Smash',50);assert.equal(b.tiles[50].prop,'')
 use(b,mole,'Fault line',58);assert.equal(b.tiles[58].h,0)
})
test('Barriers, movement modes, elevation, LOS, radiant sneaking and immunity',()=>{
 const b=fixture([25],[19]),[u,v]=b.units
 const lane=[3,14,25,36,47,58,69,80]
 for(const id of lane)b.tiles[id].prop='wall'
 assert.ok(!E.los(b,b.tiles[46],b.tiles[49],u,moves.Thunderbolt))
 assert.ok(!E.movement(b,u).has(48))
 for(const mode of ['phase','fly','burrow']){
  u.mode=mode
  const path=E.movement(b,u)
  assert.ok(path.has(48));assert.ok(!path.has(47))
 }
 u.mode='walk'
 for(const id of lane){b.tiles[id].prop='';b.tiles[id].h=5}
 assert.ok(!E.movement(b,u).has(48))
 u.jump=6;assert.ok(E.movement(b,u).has(48))
 v.status.veil=1
 b.tiles[47].h=1
 assert.ok(!E.validTarget(b,u,moves.Thunderbolt,b.tiles[49]))
})
test('Speed sets initiative, disrupting a charge cancels it before impact',()=>{
 const b=fixture([9],[25],[[46],[48]]),[slow,fast]=b.units
 assert.equal(E.active(b),fast)
 fast.at=5;slow.at=0
 use(b,slow,'Skull Bash',fast.i)
 assert.equal(b.casts.length,1);assert.equal(E.active(b),fast)
 const hp=fast.hp
 use(b,fast,'Feint',slow.i)
 assert.equal(b.casts.length,0);assert.equal(fast.hp,hp)
 assert.ok(b.log.some(r=>r.includes('lost its charge')))
})
test('Forecast includes line hits, shove and friendly fire, never bends past the target',()=>{
 const b=fixture([9,25],[143,7],[[46,47],[49,50]]),[u,friend,foe]=b.units
 const line=E.affected(b,u,moves['Hydro Pump'],b.tiles[49])
 assert.deepEqual(line.map(v=>v.uid),[friend.uid,foe.uid])
 assert.ok(E.area(b,u,moves['Hydro Pump'],b.tiles[37]).every(t=>t.x<=4&&t.z>=3))
 const c=fixture([7],[25]),[attacker,target]=c.units
 use(c,attacker,'Water Gun',target.i)
 assert.ok(target.i>49)
})
test('Capture chances reflect rarity, health, status, weather and balls',()=>{
 const b=fixture([25],[133],[[46],[49]],{wild:true}),[u,v]=b.units
 const chance=(k='Poké Ball')=>E.captureOdds(b,u,v,E.itemMove(k))
 const raw=chance()
 assert.ok(chance('Great Ball')>raw)
 v.hp=20
 const wounded=chance()
 assert.ok(wounded>raw)
 v.status.sleep=1
 assert.ok(chance()>wounded)
 const asleep=chance()
 b.weather='Rain';assert.ok(chance()>asleep)
 v.wild=false;assert.equal(chance(),0)
})
test('Editor validates an exported field and preserves relative tiles and spawn order',()=>{
 const d=template(-1)
 brush(d,45,'blue');brush(d,51,'red');brush(d,48,'goal');brush(d,49,'tree')
 d.teams=[[7],[25]]
 assert.ok(!readyForTest(d))
 const copy=validateMap(JSON.parse(JSON.stringify(d)))
 assert.equal(copy.map.goal,48);assert.equal(copy.objective,'control');assert.equal(copy.map.tiles[49].prop,'tree')
 const b=E.battle({map:copy.map,team:[7],enemy:[25],goal:copy.map.goal,objective:copy.objective})
 assert.deepEqual(b.units.map(u=>u.i),[45,51])
 assert.throws(()=>validateMap({...copy,teams:[[0],[-1]]}))
 copy.map.tiles[49].h=-9;assert.throws(()=>validateMap(copy))
})
test('Every authored map has legal deployment, a valid turn and a deterministic first decision',()=>{
 assert.equal(battlefields.length,48)
 for(const map of battlefields){
  const b=E.battle({map,team:[25,6,9],enemy:[94,95,143],weather:skies[map.id%skies.length]})
  assert.equal(b.units.length,6,map.name)
  assert.ok(E.active(b).hp)
  const copy=JSON.parse(JSON.stringify(b))
  const a=plan(b)
  assert.deepEqual(a,plan(copy),map.name)
  auto(b,a);auto(copy,a)
  assert.equal(JSON.stringify(b),JSON.stringify(copy))
 }
})

test('Recovery items only spend on eligible allies, including the anchor tile of a fallen Onix',()=>{
 const b=fixture([25,95],[4],[[46,48],[53]])
 const [pika,onix,foe]=b.units
 const item=k=>E.itemMove(k)
 b.cur=pika.uid
 const t=E.where(b,onix)
 assert.equal(E.act(b,item('Potion'),t.i),false)
 assert.equal(E.act(b,item('Full Restore'),t.i),false)
 assert.equal(E.act(b,item('Ether'),pika.i),false)
 onix.hp=0
 foe.i=t.i
 assert.equal(E.validTarget(b,pika,item('Revive'),t),false)
 assert.equal(E.act(b,item('Revive'),t.i),false)
 foe.i=53
 b.tiles[t.i].prop='vines'
 assert.equal(E.validTarget(b,pika,item('Revive'),t),false)
 b.tiles[t.i].prop=''
 b.tiles[t.i+1].prop='vines'
 assert.equal(E.validTarget(b,pika,item('Revive'),t),true)
 assert.equal(E.reviveTarget(b,pika,t),onix)
 assert.equal(E.act(b,item('Revive'),t.i),true)
 assert.equal(b.bag.Revive,0)
 assert.equal(onix.hp,Math.ceil(onix.max/2))
 assert.equal(new Set(E.alive(b).flatMap(v=>E.footprint(b,v))).size,3)
})

